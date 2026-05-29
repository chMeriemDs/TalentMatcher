"""
nlp_pipeline.py
Parse le texte brut d'un CV via l'API Groq et retourne un dict structuré.
"""

import json
from groq import Groq
from django.conf import settings


SYSTEM_PROMPT = """
Tu es un expert en analyse de CV.

Tu reçois le texte brut d'un CV (extrait par OCR ou PDF parser).
Ce texte peut contenir du bruit, des caractères mal reconnus,
ou des éléments dans le désordre. Fais de ton mieux pour reconstituer
les informations malgré les imperfections du texte.

Réponds UNIQUEMENT avec un objet JSON valide,
sans texte avant ni après, sans backticks, sans markdown.

Voici le schéma JSON attendu :

{
  "nom": "string (nom de famille)",
  "prenom": "string (prénom)",
  "email": "string (adresse email ou chaîne vide)",
  "phone": "string (numéro de téléphone ou chaîne vide)",
  "etablissement": "string (dernière école/université fréquentée, ou 'Inconnu')",
  "niveau": "string parmi exactement : Doctorat, Master, Ingénieur, Licence, Baccalauréat, Inconnu",
  "competences": ["liste", "des", "compétences", "TECHNIQUES"],
  "nb_competences": number,
  "soft_skills": ["liste", "des", "soft skills"],
  "nb_soft_skills": number,
  "experience_annees": number,
  "langue_francais": number,
  "langue_anglais": number,
  "langue_arabe": number,
  "statut": "En attente"
}

=== RÈGLES CRITIQUES ===

**Compétences techniques (champ "competences") :**
- Inclure UNIQUEMENT les technologies, outils, langages et frameworks.
  Exemples valides : Python, Docker, React, MongoDB, Spring Boot, Angular,
  TensorFlow, SQL, Git, Kubernetes, REST API, AWS, Linux, Java, C++.
- EXCLURE absolument les titres de postes (ex: "Mobile Developer",
  "Software Engineer", "Technical Lead", "Database Administrator").
  Ces mots apparaissent dans la section EXPÉRIENCE, pas dans les compétences.
- EXCLURE les noms d'entreprises et les noms de villes.
- Si la section EXPERTISE ou COMPÉTENCES liste des items avec des barres de
  progression (ex: "Docker ████████"), extraire le nom de la compétence.

**Soft skills (champ "soft_skills") :**
- Inclure les qualités personnelles et interpersonnelles.
  Exemples : Adaptabilité, Public Speaking, Travail en équipe, Leadership,
  Communication, Résolution de problèmes, Autonomie.
- Ne pas dupliquer avec les compétences techniques.

**Formation (champ "etablissement" et "niveau") :**
- Chercher les mots-clés : Université, École, Institut, Bachelor, Master,
  Licence, Ingénieur, Doctorat, BTS, IUT, CPGE, Grande École.
- Si le niveau est "Ingénieur" (diplôme d'ingénieur), utiliser "Ingénieur".
- Si aucune formation n'est mentionnée explicitement, utiliser "Inconnu".

**Langues :**
  Natif / Langue maternelle → 3
  Courant / C1 / C2 / Bilingue → 3
  Professionnel / B2 → 2
  Intermédiaire / B1 → 2
  Débutant / A1 / A2 → 1
  Non mentionné → 0

**Expérience (champ "experience_annees") :**
- Calculer la somme des durées de chaque poste.
- Si les dates se chevauchent, compter la durée totale sans doublon.
- Si aucune date n'est trouvée → 0.

**Valeurs interdites :**
- Ne jamais mettre null (utiliser 0 ou chaîne vide selon le type).
- Ne jamais inventer des informations absentes du texte.
- nb_competences doit toujours être égal à len(competences).
- nb_soft_skills doit toujours être égal à len(soft_skills).
"""


def _get_client() -> Groq:
    """Initialise le client Groq."""
    api_key = getattr(settings, 'GROQ_API_KEY', None)
    if not api_key:
        raise ValueError("GROQ_API_KEY manquant dans les settings Django.")
    return Groq(api_key=api_key)


def _extract_with_llm(raw_text: str) -> dict:
    """
    Envoie le texte brut du CV à Groq et retourne le dict JSON parsé.
    Lève json.JSONDecodeError si la réponse n'est pas du JSON valide.
    """
    client = _get_client()

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",   # modèle Groq rapide et précis
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": f"Voici le texte du CV :\n\n{raw_text}"},
        ],
        temperature=0,        # déterministe pour l'extraction structurée
        max_tokens=1500,
        response_format={"type": "json_object"},  # force le JSON natif Groq
    )

    raw_json = response.choices[0].message.content.strip()

    # Nettoyage défensif : supprime d'éventuels blocs ```json ... ```
    if raw_json.startswith("```"):
        lines = raw_json.splitlines()
        raw_json = "\n".join(
            line for line in lines
            if not line.strip().startswith("```")
        ).strip()

    return json.loads(raw_json)


def _sanitize(data: dict) -> dict:
    """Validation et nettoyage des données retournées par le LLM."""

    competences = [
        c for c in list(data.get('competences', []))
        if isinstance(c, str) and len(c.strip()) > 1
    ]
    soft_skills = [
        s for s in list(data.get('soft_skills', []))
        if isinstance(s, str) and len(s.strip()) > 1
    ]

    NIVEAUX_VALIDES = {
        'Doctorat', 'Master', 'Ingénieur',
        'Licence', 'Baccalauréat', 'Inconnu'
    }
    niveau = str(data.get('niveau', 'Inconnu'))
    if niveau not in NIVEAUX_VALIDES:
        niveau = 'Inconnu'

    def safe_int(v, default=0, min_val=0, max_val=50):
        try:
            return max(min_val, min(max_val, int(v)))
        except Exception:
            return default

    return {
        'nom':               str(data.get('nom', '')).strip(),
        'prenom':            str(data.get('prenom', '')).strip(),
        'email':             str(data.get('email', '')).strip(),
        'phone':             str(data.get('phone', '')).strip(),
        'etablissement':     str(data.get('etablissement', 'Inconnu')).strip(),
        'niveau':            niveau,
        'competences':       competences,
        'nb_competences':    len(competences),
        'soft_skills':       soft_skills,
        'nb_soft_skills':    len(soft_skills),
        'experience_annees': safe_int(data.get('experience_annees', 0), max_val=50),
        'langue_francais':   safe_int(data.get('langue_francais', 0), max_val=3),
        'langue_anglais':    safe_int(data.get('langue_anglais',  0), max_val=3),
        'langue_arabe':      safe_int(data.get('langue_arabe',    0), max_val=3),
        'source': 'PDF', 
        'statut':            'En attente',
    }


def parse_cv_text(raw_text: str) -> dict:
    """
    Point d'entrée principal.
    Prend le texte brut d'un CV, appelle Groq, retourne un dict sanitisé.

    Lève :
        ValueError         — si GROQ_API_KEY est absent
        json.JSONDecodeError — si Groq ne retourne pas du JSON valide
        groq.APIError      — en cas d'erreur réseau / quota Groq
    """
    raw_data = _extract_with_llm(raw_text)
    return _sanitize(raw_data)