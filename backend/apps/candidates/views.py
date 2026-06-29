from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import Candidate
from .serializers import candidate_to_dict


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def candidates_list(request):
    candidates = Candidate.objects.all()
    return Response([candidate_to_dict(c) for c in candidates])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def candidate_detail(request, candidate_id):
    try:
        candidate = Candidate.objects.get(id=candidate_id)
        return Response(candidate_to_dict(candidate))
    except Exception:
        return Response({'error': 'Candidat introuvable'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def candidate_delete(request, candidate_id):
    try:
        candidate = Candidate.objects.get(id=candidate_id)
        candidate.delete()
        return Response({'message': 'Candidat supprimé'})
    except Exception:
        return Response({'error': 'Candidat introuvable'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def candidate_update_statut(request, candidate_id):
    try:
        candidate = Candidate.objects.get(id=candidate_id)
        statut = request.data.get('statut')
        if statut not in ['En attente', 'Sélectionné', 'Rejeté']:
            return Response({'error': 'Statut invalide'}, status=400)
        candidate.statut = statut
        candidate.save()
        return Response({'message': f'Statut mis à jour : {statut}'})
    except Exception:
        return Response({'error': 'Candidat introuvable'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def candidate_update_note(request, candidate_id):
    """
    PUT /api/candidates/<id>/note/
    Body: { "note": 4, "commentaire": "Très bon profil" }
    """
    try:
        candidate = Candidate.objects.get(id=candidate_id)
        note = request.data.get('note')
        commentaire = request.data.get('commentaire', '')

        if note is not None:
            try:
                note = int(note)
                if not 0 <= note <= 5:
                    return Response({'error': 'Note doit être entre 1 et 5'}, status=400)
                candidate.note = note
            except ValueError:
                return Response({'error': 'Note invalide'}, status=400)

        if commentaire is not None:
            candidate.commentaire = str(commentaire).strip()

        candidate.save()
        return Response({
            'message': 'Évaluation sauvegardée',
            'note': candidate.note,
            'commentaire': candidate.commentaire,
        })
    except Exception:
        return Response({'error': 'Candidat introuvable'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    candidates = Candidate.objects.all()
    total = candidates.count()

    scores = [c.score_global for c in candidates if c.score_global]
    score_moyen = round(sum(scores) / len(scores)) if scores else 0

    sources = {}
    for c in candidates:
        src = c.source or 'Inconnu'
        sources[src] = sources.get(src, 0) + 1

    niveaux = {}
    for c in candidates:
        niv = c.niveau or 'Inconnu'
        niveaux[niv] = niveaux.get(niv, 0) + 1

    comp_counter = {}
    for c in candidates:
        for comp in (c.competences or []):
            comp_counter[comp] = comp_counter.get(comp, 0) + 1
    top_competences = sorted(comp_counter.items(), key=lambda x: x[1], reverse=True)[:5]

    derniers = candidates.order_by('-created_at')[:5]

    return Response({
        'total_candidats': total,
        'score_moyen':     score_moyen,
        'par_source':      sources,
        'par_niveau':      niveaux,
        'top_competences': [{'poste': k, 'candidatures': v} for k, v in top_competences],
        'derniers_candidats': [
            {
                'id':     str(c.id),
                'name':   f"{c.prenom} {c.nom}",
                'score':  c.score_global,
                'source': c.source,
                'niveau': c.niveau,
            }
            for c in derniers
        ]
    })
