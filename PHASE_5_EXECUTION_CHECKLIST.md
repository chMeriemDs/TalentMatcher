# ✅ Phase 5 - Execution Checklist

## 📅 Semaine 15 - Tests et Validation

### Lundi - Setup et Préparation

- [ ] **Infrastructure de test**
  - [ ] Installer pytest et dépendances de test
    ```bash
    cd backend && pip install -r requirements-test.txt
    ```
  - [ ] Installer vitest et dépendances frontend
    ```bash
    npm install --save-dev vitest @testing-library/react
    ```
  - [ ] Configurer les environnements de test
    - [ ] `backend/pytest.ini` ✅ Créé
    - [ ] `vitest.config.ts` ✅ Créé
    - [ ] `src/__tests__/setup.ts` ✅ Créé

- [ ] **Base de données de test**
  - [ ] Créer une base de test isolée
  - [ ] Configurer les fixtures Django
  - [ ] Vérifier les migrations

- [ ] **Équipe et ressources**
  - [ ] Assigner les responsabilités de test
  - [ ] Créer un slack channel #testing
  - [ ] Planifier les daily standups de test

### Mardi-Mercredi - Tests Unitaires

#### Backend - Modules critiques

- [ ] **Module Accounts (Auth)**
  - [ ] Test connexion/déconnexion
  - [ ] Test JWT token validation
  - [ ] Test OAuth2 (Google, LinkedIn)
  - [ ] Test permissions utilisateur
  - [ ] Cible: 85%+ couverture
  ```bash
  pytest backend/apps/accounts/tests/ --cov --cov-report=html
  ```

- [ ] **Module Candidates (CRUD)**
  - [ ] Test création candidat
  - [ ] Test lecture/modification
  - [ ] Test suppression sécurisée
  - [ ] Test validation des données
  - [ ] Cible: 85%+ couverture
  ```bash
  pytest backend/apps/candidates/tests/ -v
  ```

- [ ] **Module Scoring (Moteur principal)**
  - [ ] Tests unitaires scoring ✅ Créé: `test_scoring_engine.py`
  - [ ] Test calcul de score (50+ cas)
  - [ ] Test pondérations
  - [ ] Test with/without AI
  - [ ] Cible: 90%+ couverture (critique!)
  ```bash
  pytest backend/apps/scoring/tests/test_scoring_engine.py -v --cov
  ```

- [ ] **Module Ingestion (Import)**
  - [ ] Test parsing PDF
  - [ ] Test OCR/image
  - [ ] Test GitHub import
  - [ ] Test gestion erreurs
  - [ ] Cible: 80%+ couverture
  ```bash
  pytest backend/apps/ingestion/tests/ -v
  ```

- [ ] **Module Jobs (Offres)**
  - [ ] Test CRUD offres
  - [ ] Test matching automatique
  - [ ] Test recherche
  - [ ] Cible: 75%+ couverture

#### Frontend - Composants clés

- [ ] **Composants de base**
  - [ ] `CandidateCard.test.tsx` - Affichage candidat
  - [ ] `ScoreDisplay.test.tsx` - Badge score
  - [ ] `SkillsTag.test.tsx` - Tags compétences
  - [ ] Cible: 80%+ couverture
  ```bash
  npm run test -- src/components --coverage
  ```

- [ ] **Formulaires**
  - [ ] `CandidateForm.test.tsx` - Création/édition
  - [ ] `ImportForm.test.tsx` - Upload CV
  - [ ] Test validation côté client
  - [ ] Cible: 85%+ couverture

- [ ] **Pages principales**
  - [ ] Dashboard
  - [ ] Candidats
  - [ ] Recherche
  - [ ] Cible: 75%+ couverture

### Jeudi-Vendredi - Tests d'Intégration

- [ ] **API REST Tests** ✅ Créé: `test_api_integration.py`
  - [ ] Test endpoint POST /api/candidates/
  - [ ] Test endpoint GET /api/candidates/
  - [ ] Test endpoint PATCH /api/candidates/{id}/
  - [ ] Test endpoint DELETE /api/candidates/{id}/
  - [ ] Test endpoint POST /api/candidates/import/pdf/
  - [ ] Test endpoint POST /api/candidates/{id}/match/
  - [ ] Test endpoint GET /api/candidates/search/
  - [ ] Cible: 50+ scénarios testés
  ```bash
  pytest backend/apps/candidates/tests/test_api_integration.py -v
  ```

- [ ] **Authentification intégrée**
  - [ ] Test login → access to API
  - [ ] Test expired token
  - [ ] Test unauthorized access
  - [ ] Test CORS headers

- [ ] **Pipeline RAG**
  - [ ] Test vectorization + indexing
  - [ ] Test search query → results
  - [ ] Test relevance ranking
  - [ ] Test cache behavior

- [ ] **Tests Frontend-Backend**
  - [ ] Test import candidat (complet)
  - [ ] Test recherche (sémantique)
  - [ ] Test matching offre (complet)
  - [ ] Test workflow complet (end-to-end)

- [ ] **Rapports de couverture**
  ```bash
  # Backend
  pytest --cov=apps --cov-report=html --cov-report=term-missing
  # Frontend
  npm run test -- --coverage
  ```
  - [ ] Vérifier 80%+ pour chaque module
  - [ ] Identifier les gaps
  - [ ] Améliorer la couverture des modules critiques

---

## 📊 Semaine 15 - Validation des Performances

### Lundi - Performance Baseline

- [ ] **Scoring Performance** ✅ Tests créés: `test_performance.py`
  ```bash
  pytest backend/apps/scoring/tests/test_performance.py -v -m performance
  ```
  - [ ] Single candidate scoring < 500ms
  - [ ] Batch 100 candidats < 30s
  - [ ] Consistent scoring (deterministic)
  - Acceptation: ✅ Pass
  - Fail action: Optimiser le code

- [ ] **RAG Metrics** ✅ Tests créés: `test_rag_metrics.py`
  - [ ] MRR (Mean Reciprocal Rank) > 0.7
  - [ ] NDCG (Normalized DCG) > 0.65
  - [ ] Precision > 0.5
  - [ ] Recall > 0.5
  - Acceptation: ✅ Pass
  - Fail action: Affiner les embeddings/index

- [ ] **API Latency**
  - [ ] GET /api/candidates/ < 200ms (empty)
  - [ ] POST /api/candidates/ < 2s (avec scoring)
  - [ ] GET /api/candidates/search/ < 1s
  - [ ] POST /api/candidates/match/ < 5s

### Mardi-Mercredi - Load Testing

- [ ] **Préparation Load Test**
  - [ ] Setup environnement test (isolation)
  - [ ] Données de test anonymisées
  - [ ] Vérifier infrastructure (CPU, RAM, BD)
  - [ ] Load test script prêt ✅ Créé: `load_test.py`

- [ ] **Exécution Load Test**
  ```bash
  python backend/scripts/load_test.py
  ```
  - [ ] 100 requêtes concurrentes
  - [ ] 10 workers/threads
  - [ ] 95%+ success rate
  - [ ] Avg response < 500ms
  - [ ] No 500 errors
  - [ ] Monitorer: CPU, RAM, Connexions BD

- [ ] **Résultats et Analysis**
  - [ ] Générer rapport load test
  - [ ] Identifier goulots (bottlenecks)
  - [ ] Actions correctives si needed

### Jeudi - Optimizations

- [ ] **Scoring Weights Adjustment** ✅ Tests créés: `test_scoring_weights.py`
  - [ ] Valider les poids actuels
  ```python
  weights = {
      'skills': 0.3,
      'experience': 0.3,
      'education': 0.2,
      'languages': 0.1,
      'soft_skills': 0.1,
  }
  ```
  - [ ] Préparer versions alternatives
  - [ ] Planifier A/B testing avec RH

- [ ] **Database Optimization**
  - [ ] Indexer les colonnes fréquemment cherchées
  - [ ] Vérifier les slow queries
  - [ ] Optimiser les requêtes N+1

- [ ] **Backend Optimizations**
  - [ ] Cache les recherches fréquentes
  - [ ] Vectorize batch operations
  - [ ] Connection pooling

### Vendredi - QA et Documentations

- [ ] **Quality Assurance**
  - [ ] Code review des tests
  - [ ] Vérifier couverture 80%+
  - [ ] Lint check propre
  - [ ] Security audit

- [ ] **Documentation des performances**
  - [ ] Documenter les résultats
  - [ ] Créer rapport pour RH
  - [ ] Recommandations d'amélioration

---

## 📅 Semaine 16 - Déploiement & UAT

### Lundi - Déploiement Staging

- [ ] **Pre-deployment checks**
  ```bash
  # Tous les tests doivent passer
  bash scripts/run-all-tests.sh
  # Aucune erreur critique
  # Couverture 80%+
  ```

- [ ] **Build & Deployment Backend**
  ```bash
  cd backend
  pip install -r requirements.txt
  python manage.py collectstatic --noinput
  python manage.py migrate
  gunicorn config.wsgi:application --bind 0.0.0.0:8000
  ```
  - [ ] Vérifier les logs
  - [ ] Tester les endpoints clés
  - [ ] Vérifier les migrations

- [ ] **Build & Deployment Frontend**
  ```bash
  npm run build
  # Déployer dist/ sur serveur statique
  ```
  - [ ] Vérifier les assets
  - [ ] Tester CORS
  - [ ] Vérifier les URLs d'API

- [ ] **Smoke Tests**
  - [ ] Login accessible
  - [ ] Dashboard charge
  - [ ] Importer un candidat
  - [ ] Rechercher des candidats
  - [ ] Créer une offre
  - [ ] Matcher candidats

- [ ] **Monitoring Setup**
  - [ ] Logs agregation active
  - [ ] Alertes configurées
  - [ ] Dashboards créés

### Mardi-Mercredi - Recette Utilisateur (UAT)

- [ ] **Préparation UAT**
  - [ ] Données de test préparées
  - [ ] CVs de test prêts (PDF, images, GitHub)
  - [ ] Équipe RH formée
  - [ ] Scenarios de test documentés ✅ Créé: `TESTING_SCENARIOS.md`

- [ ] **UAT Scenarios (Équipe RH)**

  **Scénario 1: Import et Scoring** (30 min)
  - [ ] Importer CV PDF
  - [ ] Vérifier extraction des données
  - [ ] Vérifier le score (0-100)
  - [ ] Vérifier les compétences identifiées
  - Attendus: Score réaliste, données correctes
  - Feedback RH: ________________

  **Scénario 2: Recherche Sémantique** (20 min)
  - [ ] Rechercher "Senior Python Developer"
  - [ ] Vérifier les résultats sont pertinents
  - [ ] Vérifier l'ordre de classement
  - [ ] Tester avec plusieurs requêtes
  - Attendus: Résultats pertinents, top 3 bons
  - Feedback RH: ________________

  **Scénario 3: Matching Candidat-Offre** (30 min)
  - [ ] Créer une offre test
  - [ ] Ajouter 20 candidats test
  - [ ] Lancer le matching automatique
  - [ ] Vérifier l'ordre des résultats
  - [ ] Vérifier les scores de match
  - Attendus: Top candidats bien classés
  - Feedback RH: ________________

  **Scénario 4: Évaluation** (15 min)
  - [ ] Noter un candidat 4/5 étoiles
  - [ ] Ajouter un commentaire
  - [ ] Vérifier la sauvegarde
  - [ ] Vérifier l'historique
  - Attendus: Données persistantes
  - Feedback RH: ________________

  **Scénario 5: Performance** (10 min)
  - [ ] Import rapide (< 2s)
  - [ ] Recherche rapide (< 1s)
  - [ ] Pas de timeouts
  - Attendus: Application responsive
  - Feedback RH: ________________

- [ ] **Issues Tracking**
  - [ ] Créer ticket pour chaque issue
  - [ ] Priorité (Critique/Haute/Normal)
  - [ ] Assigner aux devs
  - [ ] Tracker status

### Jeudi - Bug Fixes

- [ ] **Issues Prioritaires (Critiques)**
  - [ ] Scoring incorrects → Fix + test
  - [ ] Erreurs API 500 → Fix + test
  - [ ] Bugs de recherche → Fix + test
  - [ ] Données perdues → Fix + test
  - Tous les tests doivent repasser

- [ ] **Issues Secondaires (Normales)**
  - [ ] UI/UX improvements
  - [ ] Messages d'erreur clairs
  - [ ] Typos/labels

- [ ] **Re-testing**
  - [ ] UAT scenarios re-validated
  - [ ] All tests passing
  - [ ] Coverage maintained

### Vendredi - Final Validation

- [ ] **Final Checks**
  - [ ] Tous les tests passent ✅
  - [ ] Couverture 80%+ ✅
  - [ ] Load test 95%+ success ✅
  - [ ] UAT approuvée par RH ✅
  - [ ] Documentation complète ✅
  - [ ] Aucun bug critique ✅

- [ ] **Sign-off**
  - [ ] Dev team sign-off
  - [ ] QA team sign-off
  - [ ] RH team sign-off
  - [ ] Product owner sign-off

- [ ] **Préparation Production**
  - [ ] Backup databases
  - [ ] Préparer rollback plan
  - [ ] Vérifier dependencies en prod
  - [ ] Tester data migration si needed

---

## 📊 Métriques & KPIs

### Tests

| Métrique | Target | Semaine 15 | Semaine 16 |
|----------|--------|-----------|-----------|
| Test unitaires passant | 100% | ___/100 | 100% ✅ |
| Test intégration | 100% | ___/100 | 100% ✅ |
| Couverture de code | 80%+ | __% | __% |
| Build time | < 5min | ___ | ___ |

### Performance

| Métrique | Target | Résultat |
|----------|--------|----------|
| Single scoring | < 500ms | ___ms |
| Batch 100 | < 30s | ___s |
| Search latency | < 1s | ___ms |
| API endpoint avg | < 500ms | ___ms |
| Load test success | 95%+ | __% |

### UAT

| Scénario | Status | Issues | Sign-off |
|----------|--------|--------|----------|
| Import & Scoring | ✅/❌ | ___ | ✅/❌ |
| Semantic Search | ✅/❌ | ___ | ✅/❌ |
| Job Matching | ✅/❌ | ___ | ✅/❌ |
| Evaluation | ✅/❌ | ___ | ✅/❌ |
| Performance | ✅/❌ | ___ | ✅/❌ |

---

## 🎯 Notes importantes

### Pondérations de scoring à ajuster avec RH

Versión actuelle (à valider):
```python
weights = {
    'skills': 30%        # Compétences techniques
    'experience': 30%    # Années d'expérience
    'education': 20%     # Formation académique
    'languages': 10%     # Langues parlées
    'soft_skills': 10%   # Savoir-être
}
```

À discuter avec RH:
- [ ] Pondérations réalistes pour vos besoins?
- [ ] Y a-t-il des critères oubliés?
- [ ] Faut-il des pondérations par rôle/offre?
- [ ] Tests avec cas réels de candidats?

### Données de test anonymisées

- [ ] Pas de vrais emails/téléphones
- [ ] Pas de vrais noms si possible
- [ ] Données générées ou fictives
- [ ] Respecter RGPD

---

## 📞 Support & Escalade

### Problèmes fréquents

| Problème | Solution |
|----------|----------|
| Tests lents | `pytest -x` pour arrêter vite, optimiser BD |
| Coverage faible | Ajouter tests pour lignes manquantes |
| API errors | Vérifier logs backend, migrations |
| Load test fail | Vérifier infrastructure, optimiser queries |

### Contacts

- 👨‍💼 Product Owner: _______________
- 🧪 QA Lead: _______________
- 👨‍💻 Backend Lead: _______________
- 🎨 Frontend Lead: _______________
- 💼 HR Contact: _______________

---

## 🎉 Succès!

Quand tout est complété:
- [x] Tous les tests passent
- [x] UAT validée par RH
- [x] Metrics vertes 🟢
- [x] Production ready ✅
- [x] Go-live autorisé 🚀

**Prochaine étape: Production Deployment & Monitoring!**
