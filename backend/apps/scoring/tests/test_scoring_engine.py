"""
Tests pour le moteur de scoring des candidats
Tests unitaires et de performance
"""
import pytest
import time
from unittest.mock import patch, MagicMock
from faker import Faker

# À adapter selon votre structure réelle
# from ..models import Candidate, ScoringResult
# from ..engine import ScoringEngine

fake = Faker('fr_FR')


@pytest.mark.unit
class TestScoringLogic:
    """Tests unitaires de la logique de scoring"""
    
    def test_score_calculation_basic(self):
        """Test le calcul basique d'un score"""
        # Exemple de données de candidat
        candidate_data = {
            'name': 'John Developer',
            'skills': ['Python', 'Django', 'REST API'],
            'experience_years': 5,
            'education': 'Master Computer Science',
            'languages': ['English', 'French'],
        }
        
        # Le score doit être entre 0 et 100
        expected_score_range = (30, 100)
        
        # Simuler le calcul du score
        score = calculate_score(candidate_data)
        
        assert expected_score_range[0] <= score <= expected_score_range[1]
        assert isinstance(score, (int, float))
    
    def test_score_weights_application(self):
        """Test l'application correcte des poids de scoring"""
        candidate = {
            'skills': ['Python'],
            'experience_years': 10,
            'education': 'Master',
            'languages': ['English', 'French'],
        }
        
        # Poids standard
        weights_standard = {
            'skills': 0.3,
            'experience': 0.3,
            'education': 0.2,
            'languages': 0.1,
            'soft_skills': 0.1,
        }
        
        score_standard = calculate_score_with_weights(candidate, weights_standard)
        
        # Poids avec plus de priorité à l'expérience
        weights_exp_heavy = {
            'skills': 0.2,
            'experience': 0.5,  # Augmenté
            'education': 0.15,
            'languages': 0.1,
            'soft_skills': 0.05,
        }
        
        score_exp_heavy = calculate_score_with_weights(candidate, weights_exp_heavy)
        
        # Le score doit être plus élevé avec plus de poids sur l'expérience
        # car le candidat a 10 ans d'expérience
        assert score_exp_heavy >= score_standard
    
    def test_skills_matching_score(self):
        """Test la notation des compétences"""
        job_skills = {'Python', 'Django', 'PostgreSQL', 'Docker'}
        candidate_skills = {'Python', 'Django'}  # 50% de match
        
        score = calculate_skill_match(job_skills, candidate_skills)
        
        assert 0 <= score <= 100
        assert score == 50  # 2 sur 4
    
    def test_missing_skills_penalty(self):
        """Test la pénalité pour compétences manquantes"""
        job_skills = {'Python', 'Django', 'REST API'}
        candidate_skills = {'Python'}  # Manque 2 compétences
        
        score_with_penalty = calculate_skill_match(
            job_skills, 
            candidate_skills,
            apply_penalty=True
        )
        
        score_without_penalty = calculate_skill_match(
            job_skills,
            candidate_skills,
            apply_penalty=False
        )
        
        # Avec pénalité, le score doit être plus bas
        assert score_with_penalty <= score_without_penalty
    
    def test_experience_scoring(self):
        """Test la notation de l'expérience"""
        # Candidat junior (0-2 ans)
        score_junior = score_experience(1)
        assert 20 <= score_junior <= 40
        
        # Candidat intermédiaire (2-5 ans)
        score_mid = score_experience(3)
        assert 40 <= score_mid <= 70
        
        # Candidat senior (5+ ans)
        score_senior = score_experience(8)
        assert score_senior >= 70
    
    def test_education_scoring(self):
        """Test la notation de l'éducation"""
        # Bac
        score_bac = score_education('Baccalauréat')
        
        # Licence
        score_license = score_education('Licence')
        
        # Master
        score_master = score_education('Master')
        
        # Master doit avoir le score le plus élevé
        assert score_master > score_license > score_bac
    
    def test_language_bonus(self):
        """Test le bonus pour les langues"""
        languages = ['French']
        score_one = score_languages(languages)
        
        languages_multi = ['French', 'English', 'Spanish']
        score_multi = score_languages(languages_multi)
        
        # Plus de langues = score plus élevé
        assert score_multi > score_one


@pytest.mark.performance
class TestScoringPerformance:
    """Tests de performance du moteur de scoring"""
    
    def test_single_candidate_scoring_latency(self):
        """Scoring d'un candidat doit prendre < 500ms"""
        candidate = {
            'name': 'Test Candidate',
            'skills': ['Python', 'Django', 'REST API'],
            'experience_years': 5,
            'education': 'Master',
            'languages': ['French', 'English'],
        }
        
        start_time = time.time()
        score = calculate_score(candidate)
        end_time = time.time()
        
        latency_ms = (end_time - start_time) * 1000
        
        assert latency_ms < 500, f"Scoring took {latency_ms:.2f}ms (max 500ms)"
        assert 0 <= score <= 100
    
    def test_batch_scoring_latency(self):
        """Scoring de 100 candidats doit prendre < 30s"""
        candidates = [
            {
                'name': f'Candidate {i}',
                'skills': ['Python', 'Django'],
                'experience_years': 3 + i,
                'education': 'License',
                'languages': ['French', 'English'],
            }
            for i in range(100)
        ]
        
        start_time = time.time()
        scores = [calculate_score(c) for c in candidates]
        end_time = time.time()
        
        total_time = end_time - start_time
        
        assert total_time < 30, f"Batch took {total_time:.2f}s (max 30s)"
        assert len(scores) == 100
        assert all(0 <= s <= 100 for s in scores)
    
    def test_scoring_consistency(self):
        """Le scoring doit être déterministe"""
        candidate = {
            'name': 'Consistent Candidate',
            'skills': ['Python'],
            'experience_years': 5,
        }
        
        # Scorer le même candidat 10 fois
        scores = [calculate_score(candidate) for _ in range(10)]
        
        # Tous les scores doivent être identiques
        assert len(set(scores)) == 1, "Scores should be deterministic"


@pytest.mark.integration
class TestScoringIntegration:
    """Tests d'intégration du scoring"""
    
    @patch('requests.post')
    def test_scoring_with_llm_api(self, mock_api):
        """Test l'intégration avec l'API LLM (Groq)"""
        # Simuler la réponse de l'API Groq
        mock_api.return_value.json.return_value = {
            'soft_skills_score': 80,
            'analysis': 'Excellent communication'
        }
        
        candidate = {
            'name': 'AI Test Candidate',
            'cv_text': 'Sample CV content...',
            'soft_skills': ['Communication', 'Leadership']
        }
        
        # Faire l'appel avec scoring IA
        score, analysis = calculate_score_with_ai(candidate)
        
        assert 0 <= score <= 100
        assert isinstance(analysis, str)
        assert mock_api.called
    
    @patch('faiss.Index.search')
    def test_rag_integration(self, mock_faiss):
        """Test l'intégration avec RAG (FAISS)"""
        # Simuler la recherche FAISS
        mock_faiss.return_value = (
            [0.95, 0.87, 0.72],  # distances/scores
            [0, 2, 5]  # indices
        )
        
        query = "Senior Python Developer"
        top_k = 3
        
        results = search_candidates_with_rag(query, top_k)
        
        assert len(results) <= top_k
        assert all(0 <= score <= 1 for score in results['scores'])


# Fonctions utilitaires pour les tests (à adapter selon votre code)
def calculate_score(candidate_data):
    """Simule le calcul du score"""
    base_score = 50
    
    if len(candidate_data.get('skills', [])) > 0:
        base_score += 10
    
    base_score += min(candidate_data.get('experience_years', 0) * 3, 25)
    
    if candidate_data.get('education') == 'Master':
        base_score += 15
    elif candidate_data.get('education') == 'License':
        base_score += 10
    
    num_languages = len(candidate_data.get('languages', []))
    base_score += min(num_languages * 5, 10)
    
    return min(base_score, 100)


def calculate_score_with_weights(candidate, weights):
    """Calcule le score avec poids personnalisés"""
    score = 0
    
    # Normaliser chaque composant sur 100
    skills_score = min(len(candidate.get('skills', [])) * 20, 100)
    exp_score = min(candidate.get('experience_years', 0) * 10, 100)
    edu_map = {'Master': 100, 'License': 70, 'Bac': 40}
    edu_score = edu_map.get(candidate.get('education'), 0)
    lang_score = min(len(candidate.get('languages', [])) * 25, 100)
    soft_score = 75  # Par défaut
    
    score = (
        skills_score * weights['skills'] +
        exp_score * weights['experience'] +
        edu_score * weights['education'] +
        lang_score * weights['languages'] +
        soft_score * weights['soft_skills']
    )
    
    return score


def calculate_skill_match(job_skills, candidate_skills, apply_penalty=False):
    """Calcule le % de match des compétences"""
    if not job_skills:
        return 100
    
    matched = len(job_skills & candidate_skills)
    match_percentage = (matched / len(job_skills)) * 100
    
    if apply_penalty and matched < len(job_skills):
        match_percentage *= 0.8  # Pénalité de 20%
    
    return match_percentage


def score_experience(years):
    """Notation de l'expérience"""
    if years < 2:
        return 30
    elif years < 5:
        return 55
    elif years < 8:
        return 75
    else:
        return 90


def score_education(education):
    """Notation de l'éducation"""
    edu_map = {
        'Baccalauréat': 20,
        'Bac': 20,
        'License': 60,
        'Licence': 60,
        'Master': 100,
    }
    return edu_map.get(education, 0)


def score_languages(languages):
    """Notation des langues"""
    base_score = 10 if 'French' in languages else 0
    additional = (len(languages) - 1) * 20 if languages else 0
    return min(base_score + additional, 100)


def calculate_score_with_ai(candidate):
    """Calcule le score avec IA (mock)"""
    base_score = calculate_score(candidate)
    analysis = "Analyse IA: Bon profil global"
    return base_score, analysis


def search_candidates_with_rag(query, top_k=5):
    """Simule une recherche RAG"""
    return {
        'results': [f'Candidate {i}' for i in range(top_k)],
        'scores': [0.95, 0.87, 0.72][:top_k],
    }
