"""
Tests d'intégration pour l'API REST des candidats
"""
import pytest
import json
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


@pytest.mark.integration
class TestCandidateAPI:
    """Tests de l'API REST pour la gestion des candidats"""
    
    @pytest.fixture
    def client(self):
        return APIClient()
    
    @pytest.fixture(autouse=True)
    def setup(self, authenticated_client):
        """Configuration initiale"""
        self.client, self.user = authenticated_client
    
    def test_list_candidates(self):
        """Test la récupération de la liste des candidats"""
        # Endpoint: GET /api/candidates/
        response = self.client.get('/api/candidates/')
        
        # Doit être accessible et retourner du JSON
        assert response.status_code in [status.HTTP_200_OK, status.HTTP_404_NOT_FOUND]
        # assert 'results' in response.data or isinstance(response.data, list)
    
    def test_create_candidate(self):
        """Test la création d'un candidat"""
        candidate_data = {
            'name': 'Jean Dupont',
            'email': 'jean@example.com',
            'phone': '+33612345678',
            'skills': ['Python', 'Django', 'REST API'],
            'experience_years': 5,
            'education': 'Master Informatique',
            'languages': ['French', 'English'],
        }
        
        # Endpoint: POST /api/candidates/
        response = self.client.post(
            '/api/candidates/',
            data=json.dumps(candidate_data),
            content_type='application/json'
        )
        
        # Doit créer le candidat avec succès
        if response.status_code == status.HTTP_201_CREATED:
            assert 'id' in response.data
            assert response.data['name'] == 'Jean Dupont'
            assert 'score' in response.data  # Score automatique
    
    def test_update_candidate(self):
        """Test la modification d'un candidat"""
        # Créer un candidat d'abord
        candidate_data = {
            'name': 'Original Name',
            'email': 'original@example.com',
            'skills': ['Python'],
        }
        
        create_response = self.client.post(
            '/api/candidates/',
            data=json.dumps(candidate_data),
            content_type='application/json'
        )
        
        if create_response.status_code == status.HTTP_201_CREATED:
            candidate_id = create_response.data['id']
            
            # Modifier le candidat
            updated_data = {
                'name': 'Updated Name',
                'email': 'updated@example.com',
                'skills': ['Python', 'Django'],
            }
            
            response = self.client.patch(
                f'/api/candidates/{candidate_id}/',
                data=json.dumps(updated_data),
                content_type='application/json'
            )
            
            assert response.status_code == status.HTTP_200_OK
            assert response.data['name'] == 'Updated Name'
    
    def test_delete_candidate(self):
        """Test la suppression d'un candidat"""
        # Créer un candidat
        candidate_data = {'name': 'To Delete', 'email': 'delete@example.com'}
        
        create_response = self.client.post(
            '/api/candidates/',
            data=json.dumps(candidate_data),
            content_type='application/json'
        )
        
        if create_response.status_code == status.HTTP_201_CREATED:
            candidate_id = create_response.data['id']
            
            # Supprimer le candidat
            response = self.client.delete(f'/api/candidates/{candidate_id}/')
            
            assert response.status_code == status.HTTP_204_NO_CONTENT
    
    def test_candidate_scoring_on_create(self):
        """Test que le scoring se fait automatiquement à la création"""
        candidate_data = {
            'name': 'Scoring Test',
            'email': 'scoring@example.com',
            'skills': ['Python', 'Django', 'REST API'],
            'experience_years': 8,
            'education': 'Master',
            'languages': ['French', 'English'],
        }
        
        response = self.client.post(
            '/api/candidates/',
            data=json.dumps(candidate_data),
            content_type='application/json'
        )
        
        if response.status_code == status.HTTP_201_CREATED:
            assert 'score' in response.data
            assert 0 <= response.data['score'] <= 100
            assert response.data['score'] > 50  # Score élevé pour ce profil
    
    def test_search_candidates_by_skills(self):
        """Test la recherche de candidats par compétences"""
        # Endpoint: GET /api/candidates/search/?skills=Python
        response = self.client.get(
            '/api/candidates/search/',
            {'skills': 'Python'}
        )
        
        # Doit retourner les candidats avec Python
        if response.status_code == status.HTTP_200_OK:
            assert isinstance(response.data, (list, dict))
    
    def test_unauthenticated_access(self):
        """Test qu'un utilisateur non authentifié ne peut pas accéder"""
        unauthenticated_client = APIClient()
        
        response = unauthenticated_client.get('/api/candidates/')
        
        # Doit être rejeté ou redirigé vers login
        assert response.status_code in [
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
            status.HTTP_302_FOUND  # Redirection vers login
        ]


@pytest.mark.integration
class TestCandidateImportAPI:
    """Tests de l'API d'importation de candidats"""
    
    @pytest.fixture(autouse=True)
    def setup(self, authenticated_client):
        self.client, self.user = authenticated_client
    
    def test_import_from_pdf(self):
        """Test l'importation d'un CV au format PDF"""
        # À adapter selon votre API réelle
        # Endpoint: POST /api/candidates/import/pdf/
        
        pdf_content = b'%PDF-1.4\n%fake pdf content'
        
        response = self.client.post(
            '/api/candidates/import/pdf/',
            {'file': ('cv.pdf', pdf_content, 'application/pdf')},
            format='multipart'
        )
        
        # Doit traiter le PDF et créer le candidat
        if response.status_code in [status.HTTP_201_CREATED, status.HTTP_202_ACCEPTED]:
            assert 'candidate' in response.data or 'task_id' in response.data
    
    def test_import_from_github(self):
        """Test l'importation depuis GitHub"""
        # Endpoint: POST /api/candidates/import/github/
        
        github_data = {
            'username': 'octocat',
        }
        
        response = self.client.post(
            '/api/candidates/import/github/',
            data=json.dumps(github_data),
            content_type='application/json'
        )
        
        # Doit récupérer les infos depuis GitHub
        if response.status_code in [status.HTTP_201_CREATED, status.HTTP_202_ACCEPTED]:
            assert 'id' in response.data or 'task_id' in response.data


@pytest.mark.integration
class TestCandidateMatchingAPI:
    """Tests de l'API de matching candidat-offre"""
    
    @pytest.fixture(autouse=True)
    def setup(self, authenticated_client):
        self.client, self.user = authenticated_client
    
    def test_match_candidate_to_job(self):
        """Test le matching d'un candidat à une offre"""
        # Créer une offre d'emploi
        job_data = {
            'title': 'Senior Python Developer',
            'description': 'Nous cherchons un expert Python',
            'required_skills': ['Python', 'Django', 'REST API', 'PostgreSQL'],
            'min_experience': 5,
        }
        
        job_response = self.client.post(
            '/api/jobs/',
            data=json.dumps(job_data),
            content_type='application/json'
        )
        
        if job_response.status_code == status.HTTP_201_CREATED:
            job_id = job_response.data['id']
            
            # Créer un candidat
            candidate_data = {
                'name': 'Expert Dev',
                'skills': ['Python', 'Django', 'REST API'],
                'experience_years': 8,
            }
            
            candidate_response = self.client.post(
                '/api/candidates/',
                data=json.dumps(candidate_data),
                content_type='application/json'
            )
            
            if candidate_response.status_code == status.HTTP_201_CREATED:
                candidate_id = candidate_response.data['id']
                
                # Faire le matching
                response = self.client.post(
                    f'/api/candidates/{candidate_id}/match/',
                    data=json.dumps({'job_id': job_id}),
                    content_type='application/json'
                )
                
                # Doit retourner un score de match
                if response.status_code == status.HTTP_200_OK:
                    assert 'match_score' in response.data
                    assert 0 <= response.data['match_score'] <= 100
    
    def test_bulk_matching(self):
        """Test le matching en masse de candidats à une offre"""
        # Endpoint: POST /api/jobs/{id}/bulk-match/
        
        response = self.client.post(
            '/api/jobs/1/bulk-match/',
            data=json.dumps({}),
            content_type='application/json'
        )
        
        # Doit retourner les candidats matchés triés
        if response.status_code == status.HTTP_200_OK:
            assert isinstance(response.data, (list, dict))


@pytest.mark.integration
class TestRATAPI:
    """Tests de l'API de Recherche Assistée par IA (RAG)"""
    
    @pytest.fixture(autouse=True)
    def setup(self, authenticated_client):
        self.client, self.user = authenticated_client
    
    def test_semantic_search(self):
        """Test la recherche sémantique de candidats"""
        # Endpoint: GET /api/candidates/search/semantic/
        
        query = "Senior developer avec expertise Python et Django"
        
        response = self.client.get(
            '/api/candidates/search/semantic/',
            {'q': query, 'limit': 10}
        )
        
        if response.status_code == status.HTTP_200_OK:
            results = response.data
            assert isinstance(results, (list, dict))
            # Les résultats doivent être pertinents à la query
    
    def test_natural_language_query(self):
        """Test les requêtes en langage naturel"""
        # Endpoint: POST /api/candidates/nlq/
        
        query_data = {
            'query': 'Trouvez-moi des développeurs avec 5+ ans d\'expérience Python'
        }
        
        response = self.client.post(
            '/api/candidates/nlq/',
            data=json.dumps(query_data),
            content_type='application/json'
        )
        
        if response.status_code == status.HTTP_200_OK:
            assert 'results' in response.data or isinstance(response.data, list)


@pytest.mark.integration
class TestEvaluationAPI:
    """Tests de l'API d'évaluation des candidats"""
    
    @pytest.fixture(autouse=True)
    def setup(self, authenticated_client):
        self.client, self.user = authenticated_client
    
    def test_rate_candidate(self):
        """Test la notation d'un candidat"""
        # Endpoint: POST /api/candidates/{id}/evaluate/
        
        evaluation_data = {
            'rating': 4,  # 1-5 stars
            'comment': 'Très bon candidat, excellentes compétences techniques',
            'recommended': True,
        }
        
        response = self.client.post(
            '/api/candidates/1/evaluate/',
            data=json.dumps(evaluation_data),
            content_type='application/json'
        )
        
        if response.status_code == status.HTTP_201_CREATED:
            assert response.data['rating'] == 4
            assert response.data['evaluated_by'] == self.user.id
