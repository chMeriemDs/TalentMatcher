"""
apps/scoring/views.py
POST /api/search/
Pipeline RAG conforme cahier des charges 5.3 et 5.4
"""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.candidates.models import Candidate
from apps.candidates.serializers import candidate_to_dict
from .rag_engine import rag_search, DEFAULT_WEIGHTS


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def ai_search(request):
    """
    POST /api/search/
    Body: {
        "query": "description du poste",
        "weights": { ... }   ← optionnel, depuis page Scoring
    }
    """
    query = request.data.get('query', '').strip()
    if not query:
        return Response({'error': 'Requête vide'}, status=400)

    # Pondérations custom depuis la page Scoring (optionnel)
    custom_weights = request.data.get('weights', None)
    if custom_weights and isinstance(custom_weights, dict):
        # Valider que les valeurs sont numériques
        try:
            custom_weights = {k: int(v) for k, v in custom_weights.items()}
            print(f"[SEARCH] Pondérations custom reçues : {custom_weights}")
        except (ValueError, TypeError):
            custom_weights = None

    try:
        all_candidates = [candidate_to_dict(c) for c in Candidate.objects.all()]
        if not all_candidates:
            return Response({'error': 'Aucun candidat en base'}, status=404)

        print(f"[SEARCH] {len(all_candidates)} candidats — query: '{query}'")

        result = rag_search(query, all_candidates, custom_weights=custom_weights)
        return Response(result)

    except Exception as e:
        import traceback
        print(f"[SEARCH] ERREUR:\n{traceback.format_exc()}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_weights(request):
    """GET /api/search/weights/ — Retourne les pondérations disponibles."""
    return Response(DEFAULT_WEIGHTS)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def health_check(request):
    """GET /api/search/health/ — Vérifie le système RAG."""
    try:
        from .rag_engine import get_embedding_model
        get_embedding_model()
        return Response({
            'status': 'ok',
            'pipeline': [
                '1. LLM génère query MongoDB (cahier 5.3 étape 8)',
                '2. Exécution MongoDB → filtrage candidats',
                '3. Sentence-BERT embeddings + FAISS sémantique',
                '4. Pondérations RH configurables (cahier 5.4)',
                '5. LLM score avec pondérations injectées (cahier 5.3 étape 10)',
                '6. Score hybride final + classement (cahier 5.3 étape 11)',
            ],
        })
    except Exception as e:
        return Response({'status': 'error', 'detail': str(e)}, status=500)