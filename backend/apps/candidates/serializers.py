def candidate_to_dict(candidate):
    return {
        'id':                str(candidate.id),
        'nom':               candidate.nom,
        'prenom':            candidate.prenom,
        'etablissement':     candidate.etablissement,
        'niveau':            candidate.niveau,
        'competences':       candidate.competences,
        'nb_competences':    candidate.nb_competences,
        'experience_annees': candidate.experience_annees,
        'langue_francais':   candidate.langue_francais,
        'langue_anglais':    candidate.langue_anglais,
        'langue_arabe':      candidate.langue_arabe,
        'soft_skills':       candidate.soft_skills,
        'nb_soft_skills':    candidate.nb_soft_skills,
        'source':            candidate.source,

        # Score global
        'score_global':      candidate.score_global,

        # Décomposition détaillée
        'score_competences': candidate.score_competences or 0,
        'score_experience':  candidate.score_experience  or 0,
        'score_ecole':       candidate.score_ecole       or 0,
        'score_langues':     candidate.score_langues     or 0,
        'score_soft_skills': candidate.score_soft_skills or 0,

        'statut':            candidate.statut,
        'github_url':        candidate.github_url,
        'github_username':   candidate.github_username,
        'email':             candidate.email,
        'photo_base64':      candidate.photo_base64 or '',
        'note':              candidate.note or 0,
        'commentaire':       candidate.commentaire or '',
    }