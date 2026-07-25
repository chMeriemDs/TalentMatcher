# Phase 5 – Tests, Validation et Déploiement 🧪

## 📋 Vue d'ensemble

Cette phase couvre les **tests unitaires**, **tests d'intégration**, **validation des performances** et **déploiement**.

---

## 🎯 Objectifs Phase 5

| Objectif | Responsabilité | Timeline |
|----------|----------------|----------|
| Tests unitaires de tous les modules | Dev Team | Semaine 15 |
| Tests d'intégration (API + Frontend) | Dev + QA Team | Semaine 15 |
| Validation des performances | Performance Team | Semaine 15 |
| Ajustement scoring avec RH | Data + RH Team | Semaine 15 |
| Déploiement sur serveur de test | DevOps | Semaine 16 |
| Recette utilisateur (UAT) | RH Team + QA | Semaine 16 |

---

## 🧪 1. Tests Unitaires

### Backend (Django + Python)

#### 1.1 Configuration du framework de test

```bash
# Installation des dépendances
pip install pytest pytest-django pytest-cov pytest-xdist
pip install factory-boy faker  # Pour les fixtures
pip install pytest-mock  # Pour les mocks
```

#### 1.2 Structure des tests

```
backend/
├── apps/
│   ├── accounts/
│   │   ├── tests/
│   │   │   ├── __init__.py
│   │   │   ├── test_models.py
│   │   │   ├── test_views.py
│   │   │   ├── test_serializers.py
│   │   │   └── test_auth.py
│   ├── candidates/
│   │   ├── tests/
│   │   │   ├── test_models.py
│   │   │   ├── test_views.py
│   │   │   ├── test_scoring.py
│   │   │   └── test_crud.py
│   ├── ingestion/
│   │   ├── tests/
│   │   │   ├── test_pdf_parser.py
│   │   │   ├── test_ocr.py
│   │   │   └── test_github_import.py
│   ├── scoring/
│   │   ├── tests/
│   │   │   ├── test_scoring_engine.py
│   │   │   ├── test_rag_pipeline.py
│   │   │   └── test_metrics.py
│   └── jobs/
│       ├── tests/
│       │   ├── test_models.py
│       │   └── test_matching.py
```

#### 1.3 Commandes de test

```bash
# Tous les tests
pytest

# Avec couverture de code
pytest --cov=apps --cov-report=html

# Tests spécifiques
pytest backend/apps/scoring/tests/test_scoring_engine.py

# Tests en parallèle (plus rapide)
pytest -n auto

# Tests avec output détaillé
pytest -v --tb=short
```

### Frontend (React + Vite)

#### 1.4 Configuration

```bash
# Installation
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
npm install --save-dev @testing-library/user-event jsdom
```

#### 1.5 Structure des tests

```
src/
├── components/
│   └── CandidateCard/
│       ├── CandidateCard.tsx
│       └── CandidateCard.test.tsx
├── hooks/
│   └── useCandidate.ts
│   └── useCandidate.test.ts
├── api/
│   └── candidateApi.ts
│   └── candidateApi.test.ts
└── __tests__/
    ├── integration/
    └── utils/
```

#### 1.6 Commandes de test

```bash
# Lancer les tests
npm run test

# Mode watch
npm run test -- --watch

# Avec couverture
npm run test -- --coverage

# Spécifique
npm run test -- CandidateCard.test.tsx
```

---

## 🔗 2. Tests d'Intégration

### 2.1 Tests API Backend

**Fichier: `backend/apps/candidates/tests/test_api_integration.py`**

```python
import pytest
from django.test import Client
from rest_framework.test import APIClient
from accounts.models import User
from candidates.models import Candidate
from django.contrib.auth.models import User

@pytest.mark.django_db
class TestCandidateAPIIntegration:
    """Tests d'intégration pour l'API candidats"""
    
    @pytest.fixture
    def client(self):
        return APIClient()
    
    @pytest.fixture
    def auth_user(self):
        return User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
    
    def test_candidate_import_and_scoring(self, client, auth_user):
        """Test l'importation et le scoring d'un candidat"""
        client.force_authenticate(user=auth_user)
        
        # Importer un candidat
        response = client.post('/api/candidates/import/', {
            'name': 'John Doe',
            'email': 'john@example.com',
            'cv_url': 'https://example.com/cv.pdf'
        })
        
        assert response.status_code == 201
        assert 'score' in response.data
        assert response.data['score'] > 0
    
    def test_candidate_matching_to_job(self, client, auth_user):
        """Test le matching entre candidat et offre d'emploi"""
        client.force_authenticate(user=auth_user)
        
        # Créer une offre
        job_response = client.post('/api/jobs/', {
            'title': 'Python Developer',
            'skills': ['Python', 'Django', 'REST API']
        })
        
        # Créer un candidat
        candidate_response = client.post('/api/candidates/', {
            'name': 'Jane Dev',
            'skills': ['Python', 'Django']
        })
        
        candidate_id = candidate_response.data['id']
        job_id = job_response.data['id']
        
        # Tester le matching
        match_response = client.post(
            f'/api/candidates/{candidate_id}/match/',
            {'job_id': job_id}
        )
        
        assert match_response.status_code == 200
        assert 'match_score' in match_response.data
```

### 2.2 Tests Frontend-Backend

**Fichier: `src/__tests__/integration/candidateFlow.test.tsx`**

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '@apollo/client/testing';
import CandidateImportPage from '../../pages/CandidateImport';
import axios from 'axios';

jest.mock('axios');

describe('Candidate Import Flow Integration', () => {
  it('should import candidate and display score', async () => {
    const mockResponse = {
      data: {
        id: '123',
        name: 'John Doe',
        score: 85,
        status: 'scored'
      }
    };
    
    (axios.post as jest.Mock).mockResolvedValue(mockResponse);
    
    render(<CandidateImportPage />);
    
    const fileInput = screen.getByLabelText(/upload cv/i);
    await userEvent.upload(fileInput, new File(['content'], 'cv.pdf'));
    
    const submitButton = screen.getByRole('button', { name: /import/i });
    await userEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText(/score: 85/i)).toBeInTheDocument();
    });
  });
});
```

---

## 📊 3. Validation des Performances

### 3.1 Tests de performance Backend

**Fichier: `backend/apps/scoring/tests/test_performance.py`**

```python
import pytest
import time
from django.test import TransactionTestCase
from candidates.models import Candidate
from scoring.engine import ScoringEngine

class TestScoringPerformance(TransactionTestCase):
    """Tests de performance du moteur de scoring"""
    
    def test_scoring_engine_latency(self):
        """Le moteur doit scorer un candidat en < 500ms"""
        candidate = Candidate.objects.create(
            name='Test Candidate',
            skills=['Python', 'Django'],
            experience_years=5
        )
        
        engine = ScoringEngine()
        
        start_time = time.time()
        score = engine.score_candidate(candidate)
        end_time = time.time()
        
        execution_time = (end_time - start_time) * 1000  # en ms
        
        assert execution_time < 500, f"Scoring took {execution_time}ms (max 500ms)"
        assert score > 0
    
    def test_batch_scoring_performance(self):
        """Scorer 100 candidats doit prendre < 30s"""
        candidates = [
            Candidate(name=f'Candidate {i}', skills=['Python'])
            for i in range(100)
        ]
        Candidate.objects.bulk_create(candidates)
        
        engine = ScoringEngine()
        
        start_time = time.time()
        for candidate in Candidate.objects.all():
            engine.score_candidate(candidate)
        end_time = time.time()
        
        total_time = end_time - start_time
        assert total_time < 30, f"Batch scoring took {total_time}s (max 30s)"
```

### 3.2 Tests de performance RAG

**Fichier: `backend/apps/scoring/tests/test_rag_metrics.py`**

```python
import pytest
from scoring.rag_pipeline import RAGPipeline
from scoring.metrics import compute_mrr, compute_ndcg, compute_precision_recall

class TestRAGPerformance:
    """Validation des métriques du pipeline RAG"""
    
    @pytest.fixture
    def rag_pipeline(self):
        return RAGPipeline()
    
    def test_mrr_metric(self, rag_pipeline):
        """Mean Reciprocal Rank doit être > 0.7"""
        query = "Python developer with 5 years experience"
        results = rag_pipeline.search(query, top_k=10)
        
        # Vous devez labéliser les résultats pertinents
        relevant_indices = [0, 2]  # Les résultats pertinents
        
        mrr = compute_mrr(results, relevant_indices)
        
        assert mrr > 0.7, f"MRR={mrr:.2f}, expected > 0.7"
    
    def test_ndcg_metric(self, rag_pipeline):
        """Normalized Discounted Cumulative Gain doit être > 0.65"""
        query = "Frontend React specialist"
        results = rag_pipeline.search(query)
        
        relevance_scores = [1, 0.8, 0.6, 0.4, 0]
        
        ndcg = compute_ndcg(results, relevance_scores)
        
        assert ndcg > 0.65, f"NDCG={ndcg:.2f}, expected > 0.65"
    
    def test_precision_recall(self, rag_pipeline):
        """Précision et Rappel doivent être équilibrés"""
        results = rag_pipeline.search("Full Stack Developer", top_k=10)
        relevant_items = 7
        retrieved_items = 10
        true_positives = 6
        
        precision, recall = compute_precision_recall(
            true_positives, retrieved_items, relevant_items
        )
        
        # Précision: vrais positifs / retournés
        # Rappel: vrais positifs / pertinents
        assert precision > 0.5
        assert recall > 0.5
```

### 3.3 Benchmark pour ajustement des pondérations

**Fichier: `backend/apps/scoring/tests/test_scoring_weights.py`**

```python
import pytest
from scoring.engine import ScoringEngine
from candidates.models import Candidate
from jobs.models import Job

class TestScoringWeights:
    """Tests pour l'ajustement des pondérations"""
    
    def test_scoring_weights_impact(self):
        """Valider l'impact des pondérations sur les scores"""
        
        # Candidat idéal
        ideal_candidate = Candidate(
            name='Ideal Dev',
            skills=['Python', 'Django', 'REST API'],
            experience_years=8,
            education='Master Computer Science',
            languages=['French', 'English']
        )
        
        engine = ScoringEngine()
        
        # Test avec poids standard
        weights_v1 = {
            'skills': 0.3,
            'experience': 0.3,
            'education': 0.2,
            'languages': 0.1,
            'soft_skills': 0.1
        }
        
        score_v1 = engine.score_candidate(ideal_candidate, weights=weights_v1)
        
        # Test avec poids ajustés (plus de poids sur l'expérience)
        weights_v2 = {
            'skills': 0.25,
            'experience': 0.4,      # Augmenté
            'education': 0.15,
            'languages': 0.1,
            'soft_skills': 0.1
        }
        
        score_v2 = engine.score_candidate(ideal_candidate, weights=weights_v2)
        
        # Le score devrait augmenter car le candidat a 8 ans d'exp
        assert score_v2 > score_v1
        
        print(f"V1 Score: {score_v1:.2f}")
        print(f"V2 Score: {score_v2:.2f}")
        print(f"Impact: +{(score_v2 - score_v1):.2f}")
```

---

## 🗂️ 4. Configuration pytest et couverture

### 4.1 Configuration pytest

**Fichier: `backend/pytest.ini`**

```ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings
python_files = tests.py test_*.py *_tests.py
python_classes = Test*
python_functions = test_*
addopts = 
    --verbose
    --strict-markers
    --tb=short
    --cov=apps
    --cov-report=html
    --cov-report=term-missing
    --cov-fail-under=80
markers =
    slow: marks tests as slow (deselect with '-m "not slow"')
    integration: marks tests as integration tests
    performance: marks tests as performance tests
testpaths = apps
```

### 4.2 Configuration Vitest

**Fichier: `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/__tests__/setup.ts',
      ],
      lines: 80,
      functions: 80,
      branches: 75,
      statements: 80,
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

---

## 📈 5. Rapport de couverture

### 5.1 Générer les rapports

```bash
# Backend (Python)
pytest --cov=apps --cov-report=html --cov-report=term-missing

# Frontend (React)
npm run test -- --coverage

# Combiner les résultats
cat backend/htmlcov/index.html  # Ouvrir dans le navigateur
```

### 5.2 Critères d'acceptation

| Métrique | Target | Critique |
|----------|--------|----------|
| Couverture globale | 80% | > 70% |
| Fonctions testées | 85% | > 75% |
| Branches couverts | 75% | > 60% |
| Lignes de code | 80% | > 70% |

---

## 🚀 6. Déploiement sur serveur de test

### 6.1 Checklist pré-déploiement

```bash
# 1. Tous les tests doivent passer
pytest --cov=apps
npm run test

# 2. Linter et formatter
black backend/
npm run lint
npm run format

# 3. Build production
npm run build

# 4. Vérifications de sécurité
pip audit
npm audit
```

### 6.2 Déploiement backend

```bash
# Installation des dépendances
pip install -r backend/requirements.txt

# Migrations
python backend/manage.py migrate

# Collecte des statics
python backend/manage.py collectstatic --noinput

# Démarrage du serveur
gunicorn config.wsgi:application --bind 0.0.0.0:8000
```

### 6.3 Déploiement frontend

```bash
# Build
npm run build

# Déployer sur serveur (exemple Vercel)
npm run deploy

# Ou copy dist/ vers un serveur statique
scp -r dist/ user@server:/var/www/talentmatcher/
```

---

## 🧑‍💼 7. Recette Utilisateur (UAT)

### 7.1 Scénarios de test UAT

**Fichier: `TESTING_SCENARIOS.md`**

```markdown
## Scénarios de recette avec les équipes RH

### Scénario 1: Import et Scoring
- [ ] Importer un CV au format PDF
- [ ] Vérifier que le score s'affiche (0-100)
- [ ] Valider que les compétences sont correctement extraites

### Scénario 2: Recherche sémantique
- [ ] Rechercher "Senior Python Developer"
- [ ] Vérifier les résultats sont pertinents
- [ ] Vérifier l'ordre des résultats

### Scénario 3: Matching candidat-offre
- [ ] Créer une offre "Full Stack Developer"
- [ ] Ajouter 10 candidats
- [ ] Lancer le matching automatique
- [ ] Vérifier les résultats du classement

### Scénario 4: Évaluation
- [ ] Noter un candidat 4/5 étoiles
- [ ] Ajouter un commentaire
- [ ] Vérifier la sauvegarde
```

### 7.2 Test de charge

**Fichier: `backend/scripts/load_test.py`**

```python
import concurrent.futures
import requests
import time
from faker import Faker

fake = Faker()

def generate_candidate_import():
    """Génère une requête d'import de candidat"""
    return {
        'name': fake.name(),
        'email': fake.email(),
        'skills': ['Python', 'Django', 'REST'],
        'experience_years': fake.random_int(1, 15)
    }

def test_candidate_import(session, url, token):
    """Teste l'import d'un candidat"""
    headers = {'Authorization': f'Bearer {token}'}
    data = generate_candidate_import()
    
    try:
        response = session.post(
            f'{url}/api/candidates/',
            json=data,
            headers=headers,
            timeout=5
        )
        return response.status_code == 201
    except:
        return False

def load_test(url, token, num_requests=100, num_threads=10):
    """Test de charge"""
    print(f"🚀 Démarrage du test de charge: {num_requests} requêtes, {num_threads} threads")
    
    with requests.Session() as session:
        start_time = time.time()
        
        with concurrent.futures.ThreadPoolExecutor(max_workers=num_threads) as executor:
            futures = [
                executor.submit(test_candidate_import, session, url, token)
                for _ in range(num_requests)
            ]
            
            results = [f.result() for f in concurrent.futures.as_completed(futures)]
        
        end_time = time.time()
        
        successful = sum(results)
        failed = num_requests - successful
        total_time = end_time - start_time
        rps = num_requests / total_time
        
        print(f"✅ Succès: {successful}/{num_requests}")
        print(f"❌ Échecs: {failed}/{num_requests}")
        print(f"⏱️ Temps total: {total_time:.2f}s")
        print(f"📊 Requêtes/sec: {rps:.2f}")

if __name__ == '__main__':
    URL = 'http://localhost:8000'
    TOKEN = 'your-auth-token'
    load_test(URL, TOKEN, num_requests=100, num_threads=10)
```

```bash
# Lancer le test de charge
python backend/scripts/load_test.py
```

---

## 📋 Checklist d'exécution Phase 5

### Semaine 15 - Tests
- [ ] Installation et configuration des frameworks de test
- [ ] Rédaction des tests unitaires (backend 80%+)
- [ ] Rédaction des tests unitaires (frontend 80%+)
- [ ] Tests d'intégration API (>50 scénarios)
- [ ] Validation performances (latence, throughput)
- [ ] Métriques RAG (MRR, NDCG, Precision/Recall)
- [ ] Couverture de code 80%+

### Semaine 16 - Déploiement & UAT
- [ ] Déploiement sur environnement de test
- [ ] Recette utilisateur (UAT) avec équipes RH
- [ ] Test de charge (100+ requêtes/sec)
- [ ] Ajustement des pondérations scoring (avec RH)
- [ ] Correction des bugs trouvés en UAT
- [ ] Préparation pour production

---

## 🔗 Ressources

- [Pytest Documentation](https://docs.pytest.org/)
- [Vitest Documentation](https://vitest.dev/)
- [Django Testing](https://docs.djangoproject.com/en/5.0/topics/testing/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
