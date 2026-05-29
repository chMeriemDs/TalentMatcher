"""
ocr_extractor.py — Vision-based CV extraction
Utilise Groq Vision (llama-4-scout) pour extraire les données directement depuis l'image
"""

import base64
import json
import re

try:
    from bson import ObjectId
    def new_id(): return str(ObjectId())
except ImportError:
    import uuid
    def new_id(): return str(uuid.uuid4()).replace("-", "")[:24]


VISION_SYSTEM_PROMPT = """Tu es un expert en analyse de CV. Tu reçois une image d'un CV.

MISSION : Extraire les données EXACTEMENT comme elles apparaissent dans le CV, sans inventer, sans déduire, sans corriger.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ni après, sans backticks, sans markdown.

=== SCHÉMA JSON ATTENDU ===
{
  "nom": "string — nom de famille EXACT tel qu'écrit dans le CV",
  "prenom": "string — prénom EXACT tel qu'écrit dans le CV",
  "email": "string — adresse email exacte ou chaine vide si absente",
  "phone": "string — numéro de téléphone exact ou chaine vide si absent",
  "etablissement": "string — nom de la dernière école/université mentionnée, ou Inconnu si aucune formation n'est visible",
  "niveau": "string — EXACTEMENT un parmi : Doctorat, Master, Ingénieur, Licence, Baccalauréat, Inconnu",
  "competences": ["liste des technologies et outils TECHNIQUES uniquement"],
  "nb_competences": 0,
  "soft_skills": ["liste des qualités personnelles uniquement"],
  "nb_soft_skills": 0,
  "experience_annees": 0,
  "langue_francais": 0,
  "langue_anglais": 0,
  "langue_arabe": 0,
  "statut": "En attente"
}

=== RÈGLES STRICTES ===

**NOM ET PRÉNOM :**
- Copie EXACTEMENT le nom affiché en grand dans le CV, respecte la casse et l'orthographe
- Ne jamais inventer ni modifier les accents ou lettres

**COMPÉTENCES TECHNIQUES :**
- Inclure UNIQUEMENT : langages (Python, Java, C++), frameworks (React, Spring Boot, Angular), outils (Docker, Git, MongoDB), technologies (SQL, REST API, AWS, Linux)
- EXCLURE absolument : titres de postes (Mobile Developer, Software Engineer, Technical Lead, Database Administrator), noms d'entreprises, noms de villes
- Les items dans la section EXPERTISE ou COMPÉTENCES avec des barres de progression → extraire le NOM de la compétence UNIQUEMENT
- Orthographe exacte : Docker, MongoDB, Angular, Spring Boot, React (respecte les majuscules)

**SOFT SKILLS :**
- Qualités personnelles uniquement : Adaptabilité, Public Speaking, Leadership, Communication, Travail en équipe
- Ne jamais mettre des titres de postes ou compétences techniques ici

**EXPÉRIENCE EN ANNÉES :**
- Calcule la durée totale en additionnant chaque poste
- Format des dates dans le CV : AAAA-MM (ex: 2022-12 signifie décembre 2022)
- Si les postes se chevauchent, ne compte pas en double
- Exemple : poste de 2014-09 à 2015-12 = ~1.3 ans, poste de 2020-10 à 2025-05 = ~4.6 ans → additionne tout
- Retourne un entier arrondi

**LANGUES — valeurs strictes 0, 1, 2 ou 3 :**
- 3 = Natif, Langue maternelle, Courant, Bilingue, C1, C2
- 2 = Professionnel, B2
- 1 = Intermédiaire, B1, Débutant, A1, A2
- 0 = Non mentionné dans le CV

**FORMATION :**
- Cherche les mots : Université, École, Institut, Master, Licence, Ingénieur, Bachelor, BTS
- Si rien de visible → "Inconnu"
- niveau : si diplôme d'ingénieur → "Ingénieur", si Master → "Master", etc.

**RÈGLES ABSOLUES :**
- Ne JAMAIS mettre null (utilise 0 ou chaine vide selon le type)
- Ne JAMAIS inventer des informations absentes du CV
- Ne JAMAIS mettre de titres de postes dans les compétences
- nb_competences = exactement len(competences)
- nb_soft_skills = exactement len(soft_skills)
"""


def extract_cv_from_image_file(file, groq_api_key: str) -> dict:
    """
    Prend un fichier image Django (InMemoryUploadedFile),
    envoie à Groq Vision, retourne le dict structuré.
    """
    from groq import Groq

    if hasattr(file, 'seek'):
        file.seek(0)
    image_bytes = file.read()
    image_b64 = base64.b64encode(image_bytes).decode('utf-8')

    content_type = getattr(file, 'content_type', 'image/png')
    if content_type not in ('image/png', 'image/jpeg', 'image/jpg', 'image/webp'):
        content_type = 'image/png'

    print(f"[OCR] Image encodée: {len(image_b64)} chars, type: {content_type}")

    client = Groq(api_key=groq_api_key)

    response = client.chat.completions.create(
        model="meta-llama/llama-4-scout-17b-16e-instruct",
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": VISION_SYSTEM_PROMPT + "\n\nAnalyse ce CV et retourne le JSON."
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:{content_type};base64,{image_b64}"
                        }
                    }
                ]
            }
        ],
        temperature=0,
        max_tokens=1500,
        response_format={"type": "json_object"},
    )

    raw = response.choices[0].message.content
    print(f"[OCR] Réponse brute Groq:\n{raw}")

    if not raw or not raw.strip():
        raise ValueError("Groq Vision a retourné une réponse vide")

    raw = raw.strip()
    raw = re.sub(r'```json|```', '', raw).strip()

    data = json.loads(raw)
    return _sanitize(data)


def _sanitize(data: dict) -> dict:
    competences = [c for c in data.get('competences', []) if isinstance(c, str) and len(c.strip()) > 1]
    soft_skills = [s for s in data.get('soft_skills', []) if isinstance(s, str) and len(s.strip()) > 1]

    # Filtrer les titres de postes qui se glissent parfois dans les compétences
    TITRES_POSTES = {
        'mobile developer', 'software engineer', 'technical lead',
        'database administrator', 'developer', 'engineer', 'manager',
        'consultant', 'analyst', 'architect', 'devops engineer'
    }
    competences = [c for c in competences if c.lower() not in TITRES_POSTES]

    NIVEAUX_VALIDES = {'Doctorat', 'Master', 'Ingénieur', 'Licence', 'Baccalauréat', 'Inconnu'}
    niveau = str(data.get('niveau', 'Inconnu'))
    if niveau not in NIVEAUX_VALIDES:
        niveau = 'Inconnu'

    def safe_int(v, default=0, max_val=50):
        try:
            return max(0, min(max_val, int(v)))
        except:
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
        'experience_annees': safe_int(data.get('experience_annees', 0)),
        'langue_francais':   safe_int(data.get('langue_francais', 0), max_val=3),
        'langue_anglais':    safe_int(data.get('langue_anglais',  0), max_val=3),
        'langue_arabe':      safe_int(data.get('langue_arabe',    0), max_val=3),
        'source': 'OCR', 
        'statut':            'En attente',
    }


# Compatibilité ancien code
def extract_text_from_image(file) -> str:
    return "[USE extract_cv_from_image_file() instead]"