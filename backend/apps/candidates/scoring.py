"""
apps/candidates/scoring.py
Formule de scoring unique et transparente pour TalentMatcher.
Utilisée partout : import PDF/OCR, GitHub scraper, recalcul.
"""


def compute_score(data: dict) -> dict:
    """
    Calcule le score global et la décomposition détaillée.
    
    Barème total : 100 points
    ┌─────────────────────┬──────┬──────────────────────────────────┐
    │ Critère             │ Max  │ Calcul                           │
    ├─────────────────────┼──────┼──────────────────────────────────┤
    │ Compétences tech    │  40  │ nb_competences × 4 (max 10)      │
    │ Expérience          │  25  │ experience_annees × 5 (max 5 ans)│
    │ École/Établissement │  15  │ 15 si connu, 0 si Inconnu        │
    │ Langues             │  10  │ (lf+la+lr) / 9 × 10             │
    │ Soft Skills         │  10  │ nb_soft_skills × 2 (max 5)       │
    └─────────────────────┴──────┴──────────────────────────────────┘
    """
    competences = data.get('competences', []) or []
    experience  = data.get('experience_annees', 0) or 0
    etab        = data.get('etablissement', 'Inconnu') or 'Inconnu'
    soft_skills = data.get('soft_skills', []) or []
    lf = int(data.get('langue_francais', 0) or 0)
    la = int(data.get('langue_anglais', 0) or 0)
    lr = int(data.get('langue_arabe', 0) or 0)

    # ── Compétences : 4 pts par compétence, max 40 ───────
    score_comp = min(40, len(competences) * 4)

    # ── Expérience : 5 pts par an, max 25 (5 ans) ────────
    score_exp = min(25, int(experience) * 5)

    # ── École : 15 pts si établissement connu ────────────
    score_ecole = 15 if etab not in ['Inconnu', '', None, 'inconnu'] else 0

    # ── Langues : (somme 0-9) / 9 × 10, max 10 ──────────
    total_langue = lf + la + lr  # max = 9
    score_lang = round((total_langue / 9) * 10, 1) if total_langue > 0 else 0
    score_lang = min(10, score_lang)

    # ── Soft Skills : 2 pts par skill, max 10 (5 skills) ─
    score_soft = min(10, len(soft_skills) * 2)

    # ── Total ─────────────────────────────────────────────
    score_total = score_comp + score_exp + score_ecole + score_lang + score_soft
    score_global = min(100, round(score_total))

    return {
        'score_global':      score_global,
        'score_competences': score_comp,
        'score_experience':  score_exp,
        'score_ecole':       score_ecole,
        'score_langues':     score_lang,
        'score_soft_skills': score_soft,
    }


def langue_level_label(level: int) -> str:
    """Retourne le label lisible pour un niveau de langue 0-3."""
    return {0: "—", 1: "Débutant", 2: "Professionnel", 3: "Natif/Courant"}.get(level, "—")


def langue_level_pct(level: int) -> int:
    """Convertit un niveau 0-3 en pourcentage 0-100."""
    return {0: 0, 1: 33, 2: 67, 3: 100}.get(level, 0)