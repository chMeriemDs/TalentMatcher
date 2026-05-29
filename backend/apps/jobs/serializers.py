# ══════════════════════════════════════════════
# apps/jobs/serializers.py
# ══════════════════════════════════════════════
 
def job_to_dict(job) -> dict:
    return {
        'id':              str(job.id),
        'titre':           job.titre,
        'departement':     job.departement,
        'description':     job.description,
        'competences':     job.competences or [],
        'niveau':          job.niveau,
        'experience_min':  job.experience_min,
        'statut':          job.statut,
        'created_at':      job.created_at.isoformat() if job.created_at else '',
        'poids_ecole':       job.poids_ecole,
        'poids_competences': job.poids_competences,
        'poids_langues':     job.poids_langues,
        'poids_soft_skills': job.poids_soft_skills,
        'poids_experience':  job.poids_experience,
    }
 