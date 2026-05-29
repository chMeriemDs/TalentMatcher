"""
views.py — 3 endpoints API ingestion CV
  POST /api/import/pdf/
  POST /api/import/ocr/
  POST /api/import/github/
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings

from .pdf_extractor import extract_text_from_pdf
from .ocr_extractor import extract_cv_from_image_file
from .nlp_pipeline import parse_cv_text
from .github_scraper import scrape_github_profile
from apps.candidates.models import Candidate
from apps.candidates.serializers import candidate_to_dict
from apps.candidates.scoring import compute_score   # ← formule unifiée


def _save_candidate(data: dict) -> dict:
    """
    Calcule le score via la formule unifiée et sauvegarde en MongoDB.
    Barème : Compétences/40 + Expérience/25 + École/15 + Langues/10 + SoftSkills/10
    """
    scores = compute_score(data)

    data['score_global']      = scores['score_global']
    data['score_competences'] = scores['score_competences']
    data['score_experience']  = scores['score_experience']
    data['score_ecole']       = scores['score_ecole']
    data['score_langues']     = scores['score_langues']
    data['score_soft_skills'] = scores['score_soft_skills']

    # nb_competences et nb_soft_skills toujours cohérents
    data['nb_competences'] = len(data.get('competences', []) or [])
    data['nb_soft_skills'] = len(data.get('soft_skills', []) or [])

    candidate = Candidate(**data)
    candidate.save()
    return candidate_to_dict(candidate)


class ImportPDFView(APIView):
    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'Aucun fichier fourni'}, status=400)
        try:
            text = extract_text_from_pdf(file)
            print(f"[PDF] Texte extrait ({len(text)} chars)")

            if text == "__NEEDS_VISION__":
                file.seek(0)
                cv_data = extract_cv_from_image_file(file, settings.GROQ_API_KEY)
                cv_data['source'] = 'PDF'
            else:
                cv_data = parse_cv_text(text)
                cv_data['source'] = 'PDF'

            print(f"[PDF] cv_data reçu: {cv_data}")
            result = _save_candidate(cv_data)
            print(f"[PDF] Score calculé: {result.get('score_global')}/100")
            return Response({'message': 'CV PDF importé avec succès.', 'candidate': result}, status=201)

        except Exception as e:
            import traceback
            print(f"[PDF] ERREUR:\n{traceback.format_exc()}")
            return Response({'error': str(e)}, status=500)


class ImportOCRView(APIView):
    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'Aucun fichier fourni'}, status=400)

        print(f"[OCR] Fichier: {file.name}, taille: {file.size}, type: {file.content_type}")
        print(f"[OCR] GROQ_API_KEY present: {'OUI' if settings.GROQ_API_KEY else 'NON !'}")

        try:
            cv_data = extract_cv_from_image_file(file, settings.GROQ_API_KEY)
            cv_data['source'] = 'OCR'
            print(f"[OCR] cv_data reçu: {cv_data}")
            result = _save_candidate(cv_data)
            print(f"[OCR] Score calculé: {result.get('score_global')}/100")
            return Response({'message': 'CV image importé avec succès.', 'candidate': result}, status=201)

        except Exception as e:
            import traceback
            print(f"[OCR] ERREUR:\n{traceback.format_exc()}")
            return Response({'error': str(e)}, status=500)


class ImportGithubView(APIView):
    def post(self, request):
        url = request.data.get('url', '').strip()
        if not url or 'github.com/' not in url:
            return Response({'error': 'URL GitHub invalide'}, status=400)
        try:
            data = scrape_github_profile(url)
            result = _save_candidate(data)
            print(f"[GITHUB] Score calculé: {result.get('score_global')}/100")
            return Response({'message': 'Profil GitHub importé avec succès.', 'candidate': result}, status=201)

        except Exception as e:
            import traceback
            print(f"[GITHUB] ERREUR:\n{traceback.format_exc()}")
            return Response({'error': str(e)}, status=500)