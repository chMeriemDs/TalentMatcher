"""
rag_engine.py — Système RAG complet pour TalentMatcher
Pipeline : Sentence-BERT embeddings → FAISS → LLM Groq scoring
Conforme cahier des charges 5.3 et 5.4
"""

import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from groq import Groq
from django.conf import settings

# ══════════════════════════════════════════════
# 1. MODÈLE SENTENCE-BERT
# ══════════════════════════════════════════════

_model = None

def get_embedding_model():
    global _model
    if _model is None:
        print("[RAG] Chargement Sentence-BERT...")
        _model = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
        print("[RAG] Sentence-BERT chargé ✅")
    return _model


def build_candidate_text(candidate_dict: dict) -> str:
    """Construit un texte riche pour l'embedding d'un candidat."""
    parts = []
    nom = f"{candidate_dict.get('prenom', '')} {candidate_dict.get('nom', '')}".strip()
    if nom:
        parts.append(f"Candidat: {nom}")
    niveau = candidate_dict.get('niveau', '')
    etab = candidate_dict.get('etablissement', '')
    if niveau or etab:
        parts.append(f"Formation: {niveau} {etab}".strip())
    competences = candidate_dict.get('competences', [])
    if competences:
        parts.append(f"Compétences techniques: {', '.join(competences)}")
    soft_skills = candidate_dict.get('soft_skills', [])
    if soft_skills:
        parts.append(f"Soft skills: {', '.join(soft_skills)}")
    exp = candidate_dict.get('experience_annees', 0)
    if exp:
        parts.append(f"Expérience: {exp} ans")
    langues = []
    if candidate_dict.get('langue_francais', 0) >= 2:
        langues.append('Français')
    if candidate_dict.get('langue_anglais', 0) >= 2:
        langues.append('Anglais')
    if candidate_dict.get('langue_arabe', 0) >= 2:
        langues.append('Arabe')
    if langues:
        parts.append(f"Langues: {', '.join(langues)}")
    return ". ".join(parts)


# ══════════════════════════════════════════════
# 2. PONDÉRATIONS RH — fichier de configuration
# Conforme cahier des charges 5.4
# ══════════════════════════════════════════════

DEFAULT_WEIGHTS = {
    "stagiaire_pfe": {
        "etablissement": 5,
        "competences":   3,
        "langues":       2,
        "soft_skills":   2,
        "experience":    1,
    },
    "developpeur_senior": {
        "competences":   5,
        "experience":    4,
        "langues":       2,
        "etablissement": 2,
        "soft_skills":   2,
    },
    "data_scientist": {
        "competences":   5,
        "experience":    3,
        "etablissement": 3,
        "langues":       2,
        "soft_skills":   2,
    },
    "chef_projet": {
        "soft_skills":   5,
        "experience":    4,
        "competences":   3,
        "langues":       3,
        "etablissement": 2,
    },
    "default": {
        "competences":   4,
        "experience":    3,
        "etablissement": 3,
        "langues":       2,
        "soft_skills":   2,
    }
}

CRITERE_DESCRIPTIONS = {
    "etablissement": "École / Établissement de formation",
    "competences":   "Compétences techniques (langages, frameworks, outils)",
    "langues":       "Langues parlées (Français, Anglais, Arabe)",
    "soft_skills":   "Soft Skills / Qualités personnelles",
    "experience":    "Expérience professionnelle en années",
}


def detect_poste_type(query: str) -> str:
    """Détecte le type de poste depuis la requête."""
    q = query.lower()
    if any(k in q for k in ['stagiaire', 'pfe', 'stage', 'intern']):
        return 'stagiaire_pfe'
    if any(k in q for k in ['data', 'machine learning', 'ml', 'ia', 'ai', 'analyst']):
        return 'data_scientist'
    if any(k in q for k in ['chef', 'manager', 'lead', 'responsable', 'directeur']):
        return 'chef_projet'
    if any(k in q for k in ['senior', 'expert', 'confirmé', '5 ans', '7 ans']):
        return 'developpeur_senior'
    return 'default'


def build_weights_description(weights: dict) -> str:
    """
    Construit une description lisible des pondérations RH
    à injecter dans le prompt LLM. — Conforme cahier des charges 5.4 RAG
    """
    total = sum(weights.values())
    lines = ["=== PONDÉRATIONS RH OBLIGATOIRES ==="]
    lines.append("Tu DOIS respecter ces pondérations lors du scoring :\n")

    sorted_w = sorted(weights.items(), key=lambda x: x[1], reverse=True)
    for critere, poids in sorted_w:
        pct = round((poids / total) * 100)
        desc = CRITERE_DESCRIPTIONS.get(critere, critere)
        importance = (
            "ESSENTIEL" if poids >= 5 else
            "TRÈS IMPORTANT" if poids >= 4 else
            "IMPORTANT" if poids >= 3 else
            "SECONDAIRE" if poids >= 2 else
            "PEU IMPORTANT"
        )
        lines.append(f"  • {desc}: poids={poids}/5 ({pct}% du score) → {importance}")

    lines.append(
        "\nPour calculer le score de chaque candidat, "
        "multiplie la correspondance de chaque critère par son poids, "
        "puis divise par le poids total."
    )
    return "\n".join(lines)


def compute_weighted_score(candidate: dict, weights: dict) -> float:
    """Calcule un score pondéré selon les pondérations RH."""
    total_weight = sum(weights.values())
    score = 0.0

    nb_comp = len(candidate.get('competences', []))
    score += weights.get('competences', 3) * min(1.0, nb_comp / 10)

    exp = candidate.get('experience_annees', 0)
    score += weights.get('experience', 3) * min(1.0, exp / 5)

    etab = candidate.get('etablissement', 'Inconnu')
    etab_score = 0 if etab in ['Inconnu', '', None] else 1.0
    score += weights.get('etablissement', 3) * etab_score

    langues = (
        candidate.get('langue_francais', 0) +
        candidate.get('langue_anglais', 0) +
        candidate.get('langue_arabe', 0)
    )
    score += weights.get('langues', 2) * min(1.0, langues / 9)

    nb_soft = len(candidate.get('soft_skills', []))
    score += weights.get('soft_skills', 2) * min(1.0, nb_soft / 5)

    return (score / total_weight) * 100


# ══════════════════════════════════════════════
# 3. INDEX FAISS
# ══════════════════════════════════════════════

def build_faiss_index(candidates: list) -> tuple:
    model = get_embedding_model()
    texts = [build_candidate_text(c) for c in candidates]
    print(f"[RAG] Génération embeddings pour {len(texts)} candidats...")
    embeddings = model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
    embeddings = embeddings.astype(np.float32)
    faiss.normalize_L2(embeddings)
    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(embeddings)
    print(f"[RAG] Index FAISS construit ✅ ({dim} dimensions)")
    return index, embeddings, texts


def semantic_search(query: str, index, candidates: list, top_k: int = 15) -> list:
    model = get_embedding_model()
    query_embedding = model.encode([query], convert_to_numpy=True).astype(np.float32)
    faiss.normalize_L2(query_embedding)
    scores, indices = index.search(query_embedding, min(top_k, len(candidates)))
    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < len(candidates):
            results.append({
                'candidate': candidates[idx],
                'semantic_score': float(score),
            })
    return results


# ══════════════════════════════════════════════
# 4. LLM — GÉNÉRATION QUERY MONGODB
# Conforme cahier des charges 5.3 étape 8
# ══════════════════════════════════════════════

MONGO_QUERY_PROMPT = """Tu es un expert MongoDB.
Tu reçois une description de poste et tu dois générer une query MongoDB JSON pour filtrer les candidats.

Champs disponibles :
- competences: liste de strings (ex: ["Python", "Django", "React"])
- niveau: "Master", "Ingénieur", "Licence", "Doctorat", "Baccalauréat", "Inconnu"
- etablissement: string (nom école/université)
- experience_annees: integer
- langue_francais: integer 0-3 (0=aucun, 1=Débutant, 2=Professionnel, 3=Natif/Courant)
- langue_anglais: integer 0-3
- langue_arabe: integer 0-3
- soft_skills: liste de strings
- score_global: integer 0-100

RÈGLES IMPORTANTES :
- Utilise $all quand PLUSIEURS compétences sont TOUTES requises (ex: "Web Scraping et GenAI" → les deux obligatoires).
- Utilise $in seulement quand UNE SEULE compétence parmi plusieurs est acceptable.
- Pour les langues, la valeur maximale est 3 (jamais 4 ou plus) : $gte: 3 = natif/courant exigé, $gte: 2 = professionnel ou plus.
- Combine TOUS les critères mentionnés dans la phrase (école + compétences + langue + soft skills), pas seulement le premier.
- Utilise $regex avec $options: "i" pour etablissement (recherche insensible à la casse).

Réponds UNIQUEMENT avec un JSON valide représentant la query MongoDB.
Si aucun filtre précis n'est mentionné, retourne {}.

Exemples :
- "Développeur Python senior" → {"competences": {"$in": ["Python"]}, "experience_annees": {"$gte": 3}}
- "Stagiaire ENSI anglophone" → {"etablissement": {"$regex": "ENSI", "$options": "i"}, "langue_anglais": {"$gte": 2}}
- "Stagiaire PFE ESSAI Web Scraping et GenAI, créatif, français courant" → {"etablissement": {"$regex": "ESSAI", "$options": "i"}, "competences": {"$all": ["Web Scraping", "GenAI"]}, "langue_francais": {"$gte": 3}, "soft_skills": {"$in": ["Créativité"]}}
"""

def generate_mongo_query(query: str) -> dict:
    """LLM génère une query MongoDB — cahier des charges 5.3 étape 8."""
    try:
        client = Groq(api_key=settings.GROQ_API_KEY)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": MONGO_QUERY_PROMPT},
                {"role": "user", "content": f"Description du poste : {query}"},
            ],
            temperature=0,
            max_tokens=500,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content.strip()
        mongo_query = json.loads(raw)
        print(f"[RAG] Query MongoDB générée : {mongo_query}")
        return mongo_query
    except Exception as e:
        print(f"[RAG] Erreur génération query: {e} — fallback query vide")
        return {}


# ══════════════════════════════════════════════
# 5. LLM — SCORING AVEC PONDÉRATIONS RH
# Conforme cahier des charges 5.3 étapes 9-10
# et 5.4 approche RAG
# ══════════════════════════════════════════════

def build_scoring_prompt(weights: dict) -> str:
    """
    Construit le prompt de scoring en injectant les pondérations RH.
    Conforme 5.4 : "Le LLM consulte le fichier de pondérations à chaque scoring"
    """
    weights_desc = build_weights_description(weights)

    return f"""Tu es un expert RH senior. Tu reçois une description de poste et une liste de candidats.

{weights_desc}

INSTRUCTIONS DE SCORING :
1. Évalue chaque candidat sur chaque critère (0 à 1)
2. Multiplie par le poids correspondant
3. Divise par le poids total pour obtenir un score 0-100
4. Ajoute une justification courte et précise

Réponds UNIQUEMENT avec un JSON valide :
{{
  "analyse": "résumé en 1 phrase du profil idéal selon les pondérations",
  "scores": [
    {{
      "id": "string — id exact du candidat",
      "score_llm": number (0-100 selon les pondérations RH),
      "detail": {{
        "etablissement": number (0-100),
        "competences": number (0-100),
        "experience": number (0-100),
        "langues": number (0-100),
        "soft_skills": number (0-100)
      }},
      "raison": "justification courte max 15 mots"
    }}
  ]
}}

Trie par score_llm décroissant. Inclus TOUS les candidats."""


def llm_score_candidates(query: str, candidates: list, weights: dict) -> dict:
    """
    LLM score les candidats EN RESPECTANT les pondérations RH.
    Conforme cahier des charges 5.3 étape 10 et 5.4 approche RAG.
    """
    try:
        candidates_summary = []
        for c in candidates:
            candidates_summary.append({
                "id":                c.get('id', ''),
                "nom":               f"{c.get('prenom', '')} {c.get('nom', '')}".strip(),
                "niveau":            c.get('niveau', ''),
                "etablissement":     c.get('etablissement', ''),
                "competences":       c.get('competences', []),
                "soft_skills":       c.get('soft_skills', []),
                "experience_annees": c.get('experience_annees', 0),
                "langue_francais":   c.get('langue_francais', 0),
                "langue_anglais":    c.get('langue_anglais', 0),
                "langue_arabe":      c.get('langue_arabe', 0),
            })

        # ← Ici on injecte les pondérations dans le prompt
        scoring_prompt = build_scoring_prompt(weights)

        client = Groq(api_key=settings.GROQ_API_KEY)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": scoring_prompt},
                {
                    "role": "user",
                    "content": (
                        f"Poste recherché : {query}\n\n"
                        f"Candidats à scorer :\n"
                        f"{json.dumps(candidates_summary, ensure_ascii=False, indent=2)}"
                    )
                },
            ],
            temperature=0,
            max_tokens=4000,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content.strip()
        result = json.loads(raw)
        print(f"[RAG] LLM a scoré {len(result.get('scores', []))} candidats avec pondérations {weights}")
        return result

    except Exception as e:
        print(f"[RAG] Erreur scoring LLM: {e}")
        return {"analyse": "", "scores": []}


# ══════════════════════════════════════════════
# 6. PIPELINE RAG COMPLET
# Conforme cahier des charges 5.3 flux complet
# ══════════════════════════════════════════════

def rag_search(query: str, all_candidates: list, custom_weights: dict = None) -> dict:
    """
    Pipeline RAG complet conforme cahier des charges 5.3 :
    Étape 7  : Requête en langage naturel
    Étape 8  : LLM génère query MongoDB → exécution
    Étape 9  : Résultats transmis au LLM + FAISS sémantique
    Étape 10 : LLM score selon pondérations RH (5.4)
    Étape 11 : Candidats classés avec score et justification
    """
    print(f"\n[RAG] === Nouvelle recherche : '{query}' ===")

    # ── Étape 8 : LLM génère query MongoDB ───────────
    mongo_query = generate_mongo_query(query)

    # ── Étape 8 suite : Exécution query MongoDB ───────
    from apps.candidates.models import Candidate as CandidateModel
    from apps.candidates.serializers import candidate_to_dict

    try:
        if mongo_query:
            filtered_qs = CandidateModel.objects(__raw__=mongo_query)
            filtered = [candidate_to_dict(c) for c in filtered_qs]
            print(f"[RAG] MongoDB filtre : {len(filtered)} candidats")
        else:
            filtered = all_candidates
            print(f"[RAG] Pas de filtre MongoDB — {len(filtered)} candidats")
    except Exception as e:
        print(f"[RAG] Erreur query MongoDB: {e} — fallback tous candidats")
        filtered = all_candidates

    if len(filtered) < 5:
        print(f"[RAG] Trop peu ({len(filtered)}) — élargissement à tous")
        filtered = all_candidates

    # ── Étape 9a : Recherche sémantique FAISS ─────────
    index, embeddings, texts = build_faiss_index(filtered)
    semantic_results = semantic_search(query, index, filtered, top_k=min(20, len(filtered)))

    # ── Étape 9b + 10 : Pondérations RH + LLM scoring ─
    poste_type = detect_poste_type(query)

    # Utiliser les pondérations custom si fournies, sinon les defaults
    if custom_weights:
        weights = custom_weights
        print(f"[RAG] Pondérations custom reçues : {weights}")
    else:
        weights = DEFAULT_WEIGHTS.get(poste_type, DEFAULT_WEIGHTS['default'])
        print(f"[RAG] Type détecté : {poste_type} → pondérations : {weights}")

    # Score pondéré RH (calcul local)
    for sr in semantic_results:
        sr['weighted_score'] = compute_weighted_score(sr['candidate'], weights)

    # ── Étape 10 : LLM score AVEC pondérations injectées
    candidates_for_llm = [sr['candidate'] for sr in semantic_results]
    llm_result = llm_score_candidates(query, candidates_for_llm, weights)

    analyse   = llm_result.get('analyse', '')
    llm_scores = {s['id']: s for s in llm_result.get('scores', [])}

    # ── Étape 11 : Score hybride final + classement ───
    # Score final = 35% sémantique FAISS + 40% LLM (avec pondérations) + 25% calcul RH local
    final_results = []
    for sr in semantic_results:
        c      = sr['candidate']
        cid    = c.get('id', '')
        semantic = sr['semantic_score'] * 100
        weighted = sr['weighted_score']
        llm_data  = llm_scores.get(cid, {})
        llm_score = llm_data.get('score_llm', 50)
        raison    = llm_data.get('raison', '')
        detail    = llm_data.get('detail', {})

        score_final = round(
            0.35 * semantic +
            0.40 * llm_score +
            0.25 * weighted
        )
        score_final = min(100, max(0, score_final))

        final_results.append({
            **c,
            'score_match':      score_final,
            'score_semantique': round(semantic, 1),
            'score_llm':        round(llm_score, 1),
            'score_rh':         round(weighted, 1),
            'score_detail':     detail,
            'raison':           raison,
            'poste_type':       poste_type,
        })

    final_results.sort(key=lambda x: x['score_match'], reverse=True)

    print(f"[RAG] Pipeline terminé — {len(final_results)} candidats classés")
    print(f"[RAG] Top 3 : {[(r['prenom']+' '+r['nom'], r['score_match']) for r in final_results[:3]]}")

    return {
        'analyse':      analyse,
        'resultats':    final_results,
        'total':        len(final_results),
        'mongo_query':  mongo_query,
        'poste_type':   poste_type,
        'pondérations': weights,
    }