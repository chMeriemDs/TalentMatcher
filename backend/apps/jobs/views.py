# ══════════════════════════════════════════════
# apps/jobs/views.py
# ══════════════════════════════════════════════
 
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status as drf_status
 
 
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def jobs_list(request):
    """GET /api/jobs/ — Liste toutes les offres"""
    from .models import JobOffer
    jobs = JobOffer.objects.all()
    from .serializers import job_to_dict
    return Response([job_to_dict(j) for j in jobs])
 
 
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def jobs_create(request):
    """POST /api/jobs/ — Crée une offre"""
    from .models import JobOffer
    from .serializers import job_to_dict
    data = request.data
    try:
        job = JobOffer(
            titre         = data.get('titre', '').strip(),
            departement   = data.get('departement', '').strip(),
            description   = data.get('description', '').strip(),
            competences   = data.get('competences', []),
            niveau        = data.get('niveau', 'Inconnu'),
            experience_min = int(data.get('experience_min', 0)),
            statut        = 'Active',
            poids_ecole       = int(data.get('poids_ecole', 3)),
            poids_competences = int(data.get('poids_competences', 4)),
            poids_langues     = int(data.get('poids_langues', 2)),
            poids_soft_skills = int(data.get('poids_soft_skills', 2)),
            poids_experience  = int(data.get('poids_experience', 2)),
        )
        if not job.titre:
            return Response({'error': 'Le titre est obligatoire'}, status=400)
        job.save()
        return Response(job_to_dict(job), status=201)
    except Exception as e:
        return Response({'error': str(e)}, status=500)
 
 
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def job_detail(request, job_id):
    """GET /api/jobs/<id>/ — Détail d'une offre"""
    from .models import JobOffer
    from .serializers import job_to_dict
    try:
        job = JobOffer.objects.get(id=job_id)
        return Response(job_to_dict(job))
    except Exception:
        return Response({'error': 'Offre introuvable'}, status=404)
 
 
@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def job_update(request, job_id):
    """PUT /api/jobs/<id>/ — Met à jour une offre"""
    from .models import JobOffer
    from .serializers import job_to_dict
    try:
        job = JobOffer.objects.get(id=job_id)
        data = request.data
        if 'titre'         in data: job.titre         = data['titre'].strip()
        if 'departement'   in data: job.departement   = data['departement'].strip()
        if 'description'   in data: job.description   = data['description'].strip()
        if 'competences'   in data: job.competences   = data['competences']
        if 'niveau'        in data: job.niveau        = data['niveau']
        if 'experience_min' in data: job.experience_min = int(data['experience_min'])
        if 'statut'        in data: job.statut        = data['statut']
        if 'poids_ecole'       in data: job.poids_ecole       = int(data['poids_ecole'])
        if 'poids_competences' in data: job.poids_competences = int(data['poids_competences'])
        if 'poids_langues'     in data: job.poids_langues     = int(data['poids_langues'])
        if 'poids_soft_skills' in data: job.poids_soft_skills = int(data['poids_soft_skills'])
        if 'poids_experience'  in data: job.poids_experience  = int(data['poids_experience'])
        job.save()
        return Response(job_to_dict(job))
    except Exception as e:
        return Response({'error': str(e)}, status=500)
 
 
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def job_delete(request, job_id):
    """DELETE /api/jobs/<id>/ — Supprime une offre"""
    from .models import JobOffer
    try:
        job = JobOffer.objects.get(id=job_id)
        job.delete()
        return Response({'message': 'Offre supprimée'})
    except Exception:
        return Response({'error': 'Offre introuvable'}, status=404)
 
 
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def job_match_candidates(request, job_id):
    """
    POST /api/jobs/<id>/match/
    Lance la recherche RAG avec les pondérations de l'offre.
    """
    from .models import JobOffer
    from .serializers import job_to_dict
    from apps.candidates.models import Candidate
    from apps.candidates.serializers import candidate_to_dict
    from apps.scoring.rag_engine import rag_search
 
    try:
        job = JobOffer.objects.get(id=job_id)
    except Exception:
        return Response({'error': 'Offre introuvable'}, status=404)
 
    # Construire la requête depuis l'offre
    query_parts = [job.titre]
    if job.competences:
        query_parts.append(f"compétences : {', '.join(job.competences)}")
    if job.niveau != 'Inconnu':
        query_parts.append(f"niveau {job.niveau}")
    if job.experience_min > 0:
        query_parts.append(f"{job.experience_min} ans d'expérience minimum")
    query = " ".join(query_parts)
 
    # Pondérations de l'offre
    weights = {
        'etablissement': job.poids_ecole,
        'competences':   job.poids_competences,
        'langues':       job.poids_langues,
        'soft_skills':   job.poids_soft_skills,
        'experience':    job.poids_experience,
    }
 
    all_candidates = [candidate_to_dict(c) for c in Candidate.objects.all()]
 
    try:
        result = rag_search(query, all_candidates, custom_weights=weights)
        return Response({
            'offre':    job_to_dict(job),
            'query':    query,
            'weights':  weights,
            **result,
        })
    except Exception as e:
        import traceback
        print(f"[JOBS MATCH] ERREUR:\n{traceback.format_exc()}")
        return Response({'error': str(e)}, status=500)
 
 