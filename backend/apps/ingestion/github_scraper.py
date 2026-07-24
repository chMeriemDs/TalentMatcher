"""
GitHub Scraper pour Import individuel
Extrait les données d'un profil GitHub depuis son URL
"""
import requests
import re
from datetime import datetime
from collections import Counter
from django.conf import settings

TECH_CATEGORIES = {
    "Backend":   ["Python", "Django", "Flask", "FastAPI", "Java", "Spring",
                  "Node.js", "PHP", "Laravel", "Ruby", "Go", "Rust", "C#"],
    "Frontend":  ["JavaScript", "TypeScript", "React", "Vue", "Angular",
                  "HTML", "CSS", "Next.js", "Nuxt", "Svelte"],
    "Data/AI":   ["Jupyter Notebook", "R", "Scala", "MATLAB",
                  "TensorFlow", "PyTorch", "scikit-learn"],
    "DevOps":    ["Dockerfile", "Shell", "HCL", "Makefile"],
    "Mobile":    ["Swift", "Kotlin", "Dart", "Objective-C"],
    "Systèmes":  ["C", "C++", "Assembly"],
    "Données":   ["SQL", "PLpgSQL", "PLSQL"],
}

SOFT_SKILL_KEYWORDS = {
    "Créativité":              ["creative", "design", "ui", "ux", "art", "innovati"],
    "Travail en équipe":       ["team", "collaborate", "open-source", "contributor"],
    "Leadership":              ["lead", "mentor", "managed", "founded", "organiz"],
    "Communication":           ["blog", "speaker", "write", "article", "tutorial"],
    "Autonomie":               ["freelance", "self-taught", "autodidact"],
    "Résolution de problèmes": ["algorithm", "competitive", "hackathon", "leetcode"],
    "Apprentissage continu":   ["learning", "certification", "course", "mooc"],
}

NIVEAU_KEYWORDS = {
    "Doctorat":  ["phd", "doctorat", "doctorate", "dr."],
    "Master":    ["master", "mastère", "m2", "m1", "msc"],
    "Licence":   ["licence", "bachelor", "bsc", "license"],
    "Ingénieur": ["ingénieur", "engineer", "engineering", "esprit", "enit",
                  "insat", "supcom", "ensi", "iset", "polytechnique", "essai"],
}

ETABLISSEMENTS_TN = [
    "ESPRIT", "ENIT", "INSAT", "SUPCOM", "ENSI", "ISET", "FST", "FSS",
    "ESSAI", "IHEC", "ISG", "Polytechnique", "Université de Tunis",
    "Université Carthage", "Université Sfax", "Université Sousse",
]


def _get_headers():
    token = getattr(settings, 'GITHUB_TOKEN', '')
    headers = {"Accept": "application/vnd.github.v3+json"}
    if token:
        headers["Authorization"] = f"token {token}"
    return headers


def _api_get(url: str) -> dict | None:
    """
    Appelle l'API GitHub et retourne le JSON, ou None si la ressource
    n'existe vraiment pas (404).
    Lève une RuntimeError explicite pour toute autre erreur
    (rate limit 403, erreur réseau, timeout, etc.) afin de ne jamais
    confondre "introuvable" avec "erreur d'accès".
    """
    try:
        resp = requests.get(url, headers=_get_headers(), timeout=10)
    except requests.exceptions.Timeout:
        raise RuntimeError("Délai d'attente dépassé lors de l'appel à l'API GitHub.")
    except requests.exceptions.ConnectionError:
        raise RuntimeError("Impossible de contacter l'API GitHub (problème réseau).")
    except requests.exceptions.RequestException as e:
        raise RuntimeError(f"Erreur lors de l'appel à l'API GitHub : {e}")

    if resp.status_code == 404:
        return None

    if resp.status_code == 403:
        remaining = resp.headers.get("X-RateLimit-Remaining")
        reset_ts = resp.headers.get("X-RateLimit-Reset")
        if remaining == "0":
            reset_str = ""
            if reset_ts:
                try:
                    reset_time = datetime.fromtimestamp(int(reset_ts))
                    reset_str = f" (réinitialisation à {reset_time.strftime('%H:%M:%S')})"
                except (ValueError, OSError):
                    pass
            raise RuntimeError(
                "Limite de requêtes GitHub atteinte (rate limit)."
                f"{reset_str} Configurez un GITHUB_TOKEN valide dans settings.py "
                "pour passer de 60 à 5000 requêtes/heure."
            )
        raise RuntimeError(
            "Accès refusé par l'API GitHub (403). Vérifiez la validité "
            "de votre GITHUB_TOKEN."
        )

    if resp.status_code == 401:
        raise RuntimeError(
            "Authentification refusée par GitHub (401). "
            "Votre GITHUB_TOKEN est invalide ou expiré."
        )

    try:
        resp.raise_for_status()
    except requests.exceptions.HTTPError as e:
        raise RuntimeError(f"Erreur API GitHub ({resp.status_code}) : {e}")

    try:
        return resp.json()
    except ValueError:
        raise RuntimeError("Réponse invalide (JSON illisible) reçue de l'API GitHub.")


def _detect_niveau(text: str) -> str:
    text_low = text.lower()
    for niveau, kws in NIVEAU_KEYWORDS.items():
        if any(kw in text_low for kw in kws):
            return niveau
    return "Inconnu"


def _detect_etablissement(text: str) -> str:
    for etab in ETABLISSEMENTS_TN:
        if etab.lower() in text.lower():
            return etab
    return ""


def _detect_soft_skills(text: str, topics: list) -> list:
    combined = (text + " " + " ".join(topics)).lower()
    return [
        skill for skill, kws in SOFT_SKILL_KEYWORDS.items()
        if any(kw in combined for kw in kws)
    ]


def _score_langue(text: str, lang: str) -> int:
    hints = {
        "francais": ["français", "french", "fr", "francophone", "tunisie"],
        "anglais":  ["english", "en", "anglophone", "international"],
        "arabe":    ["عربي", "arabic", "ar"],
    }
    matches = sum(1 for h in hints.get(lang, []) if h in text.lower())
    return min(5, 1 + matches) if matches else 0


def _compute_score(stars: int, repos: int, experience: int,
                   competences: list, followers: int,
                   has_bio: bool, has_etab: bool) -> int:
    s = 0
    s += min(25, stars * 2)
    s += min(20, repos * 2)
    s += min(20, experience * 4)
    s += min(15, len(competences) * 2)
    s += min(10, followers // 2)
    if has_bio:  s += 5
    if has_etab: s += 5
    return min(100, s)


def extract_username_from_url(url: str) -> str:
    """Extrait le username depuis l'URL GitHub."""
    match = re.search(r'github\.com/([^/?#]+)', url)
    return match.group(1) if match else ""


def scrape_github_profile(url: str) -> dict:
    """
    Scrape un profil GitHub depuis son URL et retourne
    les données structurées pour MongoDB.
    """
    username = extract_username_from_url(url)
    if not username:
        raise ValueError("URL GitHub invalide. Format attendu : https://github.com/username")

    user = _api_get(f"https://api.github.com/users/{username}")
    if user is None:
        raise ValueError(f"Profil GitHub '{username}' introuvable")

    if user.get("type") == "Organization":
        raise ValueError("Ce profil est une organisation, pas un utilisateur")

    repos = _api_get(
        f"https://api.github.com/users/{username}/repos?per_page=100&sort=updated"
    ) or []

    lang_counter = Counter()
    all_topics   = []
    total_stars  = 0
    total_forks  = 0
    repo_descs   = []

    for repo in repos:
        if repo.get("fork"):
            continue
        if repo.get("language"):
            lang_counter[repo["language"]] += 1
        all_topics.extend(repo.get("topics", []))
        total_stars += repo.get("stargazers_count", 0)
        total_forks += repo.get("forks_count", 0)
        if repo.get("description"):
            repo_descs.append(repo["description"])

    competences = [lang for lang, _ in lang_counter.most_common(10)]

    bio      = user.get("bio") or ""
    location = user.get("location") or ""
    company  = user.get("company") or ""
    corpus   = f"{bio} {location} {company} {' '.join(repo_descs)} {' '.join(all_topics)}"

    created_at        = datetime.strptime(user["created_at"], "%Y-%m-%dT%H:%M:%SZ")
    experience_annees = (datetime.now() - created_at).days // 365

    etablissement = _detect_etablissement(corpus) or _detect_etablissement(company)
    niveau        = _detect_niveau(corpus)
    soft_skills   = _detect_soft_skills(corpus, all_topics)

    langue_francais = _score_langue(corpus, "francais")
    langue_anglais  = _score_langue(corpus, "anglais")
    langue_arabe    = _score_langue(corpus, "arabe")

    full_name = (user.get("name") or "").strip()
    parts     = full_name.split()
    prenom    = parts[0] if parts else username
    nom       = " ".join(parts[1:]) if len(parts) > 1 else ""

    score = _compute_score(
        stars       = total_stars,
        repos       = user.get("public_repos", 0),
        experience  = experience_annees,
        competences = competences,
        followers   = user.get("followers", 0),
        has_bio     = bool(bio),
        has_etab    = bool(etablissement),
    )

    return {
        "nom":               nom,
        "prenom":            prenom,
        "etablissement":     etablissement or "Inconnu",
        "niveau":            niveau,
        "competences":       competences,
        "nb_competences":    len(competences),
        "experience_annees": experience_annees,
        "langue_francais":   langue_francais,
        "langue_anglais":    langue_anglais,
        "langue_arabe":      langue_arabe,
        "soft_skills":       soft_skills,
        "nb_soft_skills":    len(soft_skills),
        "source":            "GitHub",
        "score_global":      score,
        "statut":            "En attente",
        "github_url":        user["html_url"],
        "github_username":   username,
        "email":             user.get("email") or "",
    }