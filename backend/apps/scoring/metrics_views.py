"""
apps/scoring/metrics_views.py
GET /api/search/metrics/ — Lance l'évaluation MRR/NDCG du RAG
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.candidates.models import Candidate
from apps.candidates.serializers import candidate_to_dict
from .metrics_engine import evaluate_rag


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def rag_metrics(request):
    """
    GET /api/search/metrics/
    Lance l'évaluation complète du RAG et retourne MRR, NDCG, P@5, R@5.
    """
    try:
        all_candidates = [candidate_to_dict(c) for c in Candidate.objects.all()]
        if len(all_candidates) < 5:
            return Response({'error': 'Pas assez de candidats (minimum 5)'}, status=400)

        print(f"[METRICS] Démarrage évaluation sur {len(all_candidates)} candidats...")
        result = evaluate_rag(all_candidates, k=10)
        return Response(result)

    except Exception as e:
        import traceback
        print(f"[METRICS] ERREUR:\n{traceback.format_exc()}")
        return Response({'error': str(e)}, status=500)