# 🚀 Testing Quick Start - Phase 5

Ce guide rapide vous permet de démarrer les tests Phase 5 immédiatement.

---

## 📋 Checklist rapide

- [ ] Backend: 80%+ de couverture
- [ ] Frontend: 80%+ de couverture  
- [ ] Tous les tests passent
- [ ] Load test: 95%+ de succès
- [ ] Code review et lint propres
- [ ] UAT avec l'équipe RH planifiée

---

## 🎯 Commandes principales

### 1. Tous les tests (récommandé)

```bash
# Lancer tous les tests avec rapports
bash scripts/run-all-tests.sh

# Avec options
bash scripts/run-all-tests.sh --skip-load-test  # Ignorer les tests de charge
bash scripts/run-all-tests.sh --skip-frontend   # Ignorer frontend
```

### 2. Backend - Python/Django

```bash
cd backend

# Installer les dépendances de test
pip install -r requirements-test.txt

# Tous les tests
pytest

# Avec couverture
pytest --cov=apps --cov-report=html

# Spécifiques
pytest apps/scoring/tests/test_scoring_engine.py      # Scoring
pytest apps/candidates/tests/test_api_integration.py   # API

# Tests rapides seulement (sans slow/integration)
pytest -m "not slow and not integration"

# Tests spécifiques
pytest apps/ -k "test_scoring"                 # Contient "test_scoring"
pytest apps/ -k "api and not integration"      # Multiples filtres
pytest apps/ -v --tb=short                     # Verbose + short traceback
```

### 3. Frontend - React/TypeScript

```bash
# Installer les dépendances
npm install

# Lancer les tests
npm run test

# Mode watch (re-run à chaque changement)
npm run test -- --watch

# Couverture
npm run test -- --coverage

# Spécifiques
npm run test -- CandidateCard.test.tsx

# Debug mode
npm run test -- --debug
```

### 4. Tests de performance et charge

```bash
cd backend

# Test de charge Python
python scripts/load_test.py

# Avec options personnalisées (à modifier dans le script)
# - NUM_REQUESTS = 100
# - NUM_THREADS = 10
# - TIMEOUT = 5
```

### 5. Qualité de code

```bash
# Backend
cd backend

black apps/                          # Formattage auto
flake8 apps/ --max-line-length=100 # Lint
pylint apps/ --disable=all --enable=E

# Frontend
npm run lint                         # Eslint
npm run format                       # Prettier
npm run format:check                 # Vérifier seulement
```

### 6. Build & Déploiement

```bash
# Frontend
npm run build                        # Build production
npm run preview                      # Tester le build

# Backend
cd backend
python manage.py collectstatic      # Assets statiques
python manage.py migrate             # DB migrations
gunicorn config.wsgi:application     # Serveur prod
```

---

## 📊 Rapports de couverture

Après les tests, les rapports sont générés dans:

### Backend
```
backend/htmlcov/index.html          # Ouvrir dans le navigateur
```

### Frontend
```
coverage/index.html                 # Ouvrir dans le navigateur
```

---

## 🎓 Structure des tests

### Backend

```
backend/apps/
├── accounts/tests/
│   ├── test_models.py
│   ├── test_views.py
│   └── test_auth.py
├── candidates/tests/
│   ├── test_models.py
│   ├── test_api_integration.py
│   └── test_crud.py
├── scoring/tests/
│   ├── test_scoring_engine.py
│   ├── test_rag_metrics.py
│   └── test_performance.py
└── jobs/tests/
    └── ...
```

### Frontend

```
src/__tests__/
├── setup.ts                         # Configuration
├── example.test.tsx                 # Exemples
├── components/
│   └── CandidateCard.test.tsx
├── hooks/
│   └── useCandidate.test.ts
├── api/
│   └── candidateApi.test.ts
└── integration/
    └── candidateFlow.test.tsx
```

---

## ✅ Critères d'acceptation

### Tests unitaires
- [x] Couverture globale >= 80%
- [x] Couverture des fonctions >= 85%
- [x] 0 test critique qui échoue

### Tests d'intégration
- [x] Tous les endpoints API testés
- [x] Authentification validée
- [x] Erreurs gérées correctement

### Performance
- [x] Scoring d'un candidat < 500ms
- [x] Batch scoring (100) < 30s
- [x] Recherche sémantique < 1s
- [x] RAG metrics: MRR > 0.7, NDCG > 0.65

### Load test
- [x] 95%+ de succès
- [x] Throughput >= 10 req/s
- [x] Pas d'erreurs 500

---

## 🐛 Déboguer les tests

### Backend

```bash
# Verbose
pytest -v

# Avec print statements
pytest -s

# Debugger
pytest --pdb                        # Pause au failure
pytest --pdb-trace                  # Pause au test

# Informations détaillées
pytest --tb=long
pytest --tb=short
pytest --durations=10               # Tests les plus lents
```

### Frontend

```bash
# Voir les résultats détaillés
npm run test -- --reporter=verbose

# Debug UI
npm run test -- --ui                # Interface web

# Screenshots d'erreurs
npm run test -- --screenshot        # Capture les erreurs

# Test spécifique
npm run test -- --grep "candidate"
```

---

## 📈 Métriques clés

### Backend

| Métrique | Target | Critique |
|----------|--------|----------|
| Couverture lignes | 80% | > 70% |
| Tests unitaires | 100 | > 50 |
| Tests intégration | 30 | > 10 |
| Scoring latency | < 500ms | < 1s |
| RAG MRR | > 0.7 | > 0.5 |

### Frontend

| Métrique | Target | Critique |
|----------|--------|----------|
| Couverture lignes | 80% | > 70% |
| Tests composants | 50+ | > 20 |
| Build size | < 2MB | < 5MB |
| Performance | 90+ Lighthouse | > 60 |

---

## 🔧 Configuration personnalisée

### Modifier les critères d'acceptation

**Backend** - `backend/pytest.ini`:
```ini
[pytest]
# Modifier --cov-fail-under=80 pour changer le seuil minimum
```

**Frontend** - `vitest.config.ts`:
```typescript
coverage: {
  lines: 80,      // Modifier le seuil
  functions: 80,
  branches: 75,
  statements: 80,
}
```

### Ignorer des tests

```bash
# Backend
pytest -m "not slow"                # Ignorer les tests lents
pytest -m "not performance"         # Ignorer les perf tests

# Frontend  
npm run test -- --exclude="**/slow.test.tsx"
```

---

## 🚀 CI/CD Integration

### GitHub Actions

```yaml
name: Phase 5 Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run tests
        run: bash scripts/run-all-tests.sh
```

### Gitlab CI

```yaml
stages:
  - test

test:
  stage: test
  script:
    - bash scripts/run-all-tests.sh
```

---

## 📞 Support

### Erreurs communes

**"ModuleNotFoundError: No module named 'pytest'"**
```bash
pip install -r requirements-test.txt
```

**"DJANGO_SETTINGS_MODULE not set"**
```bash
# Vérifier pytest.ini exists et contient:
DJANGO_SETTINGS_MODULE = config.settings
```

**"API not responding"**
```bash
# Lancer le serveur d'abord
python backend/manage.py runserver
```

**"Cannot import component"**
```bash
# Vérifier les chemins dans vitest.config.ts
# Alias '@' doit pointer vers src/
```

---

## 📚 Ressources

- [Pytest Documentation](https://docs.pytest.org/)
- [Vitest Docs](https://vitest.dev/)
- [Django Testing](https://docs.djangoproject.com/en/stable/topics/testing/)
- [React Testing Library](https://testing-library.com/)

---

## 💡 Pro Tips

1. **Commencez par les tests unitaires**, puis les tests d'intégration
2. **Utilisez `pytest -x`** pour arrêter au premier échec
3. **Utilisez `pytest -k`** pour filtrer les tests rapidement
4. **Utilisez `--durations=10`** pour identifier les tests lents
5. **Créez des fixtures** pour éviter la duplication du code test
6. **Mockez les appels externes** (API, BDD, emails)
7. **Utilisez des test factories** (factory-boy) pour les données

---

## 📋 Prochaines étapes après Phase 5

1. ✅ Tous les tests passent
2. ✅ Couverture 80%+
3. ✅ Deploy sur staging
4. ✅ UAT avec équipe RH (2-3 jours)
5. ✅ Corrections des bugs UAT
6. ✅ Production deployment
