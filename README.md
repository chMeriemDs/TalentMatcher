# 🎯 TalentMatcher — Plateforme Intelligente de Recrutement IA

> Une plateforme de matching et de gestion de candidats alimentée par l'Intelligence Artificielle, conçue pour les recruteurs RH tunisiens.

---

## 📋 Table des matières

- [Description du projet](#-description-du-projet)
- [Architecture](#-architecture)
- [Technologies utilisées](#-technologies-utilisées)
- [Fonctionnalités](#-fonctionnalités)
- [Structure du projet](#-structure-du-projet)
- [Installation et démarrage](#-installation-et-démarrage)
- [APIs disponibles](#-apis-disponibles)
- [Étapes de développement](#-étapes-de-développement)

---

## 📌 Description du projet

TalentMatcher est une application web full-stack qui permet aux recruteurs RH de :

- **Importer** des candidats depuis plusieurs sources (GitHub, PDF, OCR image)
- **Analyser** automatiquement les CVs grâce au NLP (Groq LLM + Groq Vision)
- **Scorer** les candidats via un moteur IA unifié (100 points : compétences, expérience, école, langues, soft skills)
- **Rechercher** des profils en langage naturel via un pipeline RAG (FAISS + Sentence-BERT + Groq)
- **Matcher** les candidats aux offres d'emploi automatiquement
- **Évaluer** les candidats avec notation 1-5 étoiles et commentaires RH
- **Analyser** les performances du moteur RAG avec des métriques MRR, NDCG, Précision et Rappel

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                          │
│           Vite + TypeScript + TailwindCSS + shadcn/ui            │
│  Login | Dashboard | Candidats | Import | IA | Offres | Rapports │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP/REST (Axios)
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                     BACKEND (Django REST)                        │
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  ┌────┐  │
│  │ accounts │  │candidates│  │ ingestion│  │scoring │  │jobs│  │
│  │ Auth JWT │  │  CRUD +  │  │PDF/OCR/  │  │RAG+LLM │  │CRUD│  │
│  │ OAuth2   │  │  Scoring │  │  GitHub  │  │Metrics │  │    │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘  └────┘  │
└──────────┬───────────────────────────────┬──────────────────────┘
           │                               │
┌──────────▼──────────┐      ┌────────────▼────────────┐
│   SQLite (Auth)     │      │    MongoDB (Données)     │
│   - Users           │      │    - Candidates          │
│   - Sessions        │      │    - Jobs                │
│   - Social Auth     │      │    - Évaluations         │
└─────────────────────┘      └─────────────────────────┘
```

---

## 🛠️ Technologies utilisées

### Frontend
| Technologie | Version | Usage |
|---|---|---|
| React | 18+ | Framework UI |
| TypeScript | 5+ | Typage statique |
| Vite | 5+ | Build tool |
| TailwindCSS | 3+ | Styling |
| shadcn/ui | latest | Composants UI |
| Axios | 1+ | Appels API |
| React Router | 6+ | Navigation |

### Backend
| Technologie | Version | Usage |
|---|---|---|
| Python | 3.11 | Langage backend |
| Django | 5.0.6 | Framework web |
| Django REST Framework | 3.15.2 | APIs REST |
| SimpleJWT | 5.3.1 | Authentification JWT |
| social-auth-app-django | latest | OAuth Google + LinkedIn OpenID Connect |
| MongoEngine | 0.28.2 | ODM MongoDB |
| PyMongo | 4.7.2 | Driver MongoDB |

### IA & NLP
| Technologie | Usage |
|---|---|
| Groq API (llama-3.3-70b) | LLM pour scoring, NLP et matching |
| Groq Vision | OCR et extraction depuis images |
| PDFMiner | Extraction texte depuis PDF |
| Sentence-Transformers (paraphrase-multilingual-MiniLM-L12-v2) | Embeddings vectoriels multilingues |
| FAISS | Index vectoriel pour recherche sémantique |

### Base de données
| Base | Usage |
|---|---|
| SQLite | Authentification, sessions |
| MongoDB | Candidats, offres d'emploi, évaluations |

### Authentification
| Méthode | Usage |
|---|---|
| JWT (SimpleJWT) | Login/Register classique |
| Google OAuth2 | Connexion via compte Google |
| LinkedIn OpenID Connect | Connexion via compte LinkedIn |

---

## ✨ Fonctionnalités

### 👤 Acteurs de la plateforme

#### 1. Recruteur RH (acteur principal)
Rôle standard de la plateforme. Le Recruteur RH peut :
- S'authentifier (email/mot de passe, Google OAuth2 ou LinkedIn OpenID Connect)
- Importer des candidats (PDF, OCR, GitHub)
- Consulter et filtrer la liste des candidats
- Accéder aux profils candidats et aux scores IA
- Lancer des recherches sémantiques via le moteur RAG
- Gérer les offres d'emploi et lancer le matching automatique
- Évaluer les candidats (notation 1-5 étoiles + commentaires)
- Consulter les métriques RAG (MRR, NDCG, Précision, Rappel)
- Exporter ses propres rapports (PDF/impression navigateur)
- Gérer ses paramètres personnels (profil, mot de passe, notifications)

#### 2. Administrateur (acteur de supervision)
Le rôle `Admin` hérite de toutes les capacités du Recruteur RH, et dispose en plus des droits de supervision globale :
- **Gérer les comptes recruteurs** — créer, modifier et supprimer des comptes utilisateurs recruteurs
- **Consulter le dashboard global** — statistiques agrégées sur les candidats, les offres et les recruteurs de toute la plateforme
- **Exporter les données globales** — export CSV et PDF de l'ensemble des données de la plateforme
- Accès à un module d'administration dédié (`/admin/users`, `/admin/dashboard`, `/admin/reports`)

> L'accès administrateur est déterminé par le champ `is_staff` du modèle Django User. Un seul écran de connexion est partagé ; la redirection vers l'interface admin est automatique selon le rôle.

---

### ✅ Complètes

#### 🔐 Authentification
- [x] Inscription et connexion (email/mot de passe) avec JWT
- [x] Connexion via Google OAuth2
- [x] Connexion via LinkedIn OpenID Connect
- [x] Logout avec blacklist token
- [x] Page Paramètres connectée au backend (profil, mot de passe, notifications, 2FA UI)

#### 👥 Candidats
- [x] Liste avec filtres (niveau, source, score)
- [x] Suppression avec confirmation
- [x] Profil candidat complet (score, compétences, langues, soft skills)
- [x] Import CV PDF (PDFMiner + Groq NLP)
- [x] Import CV image/OCR (Groq Vision)
- [x] Import depuis GitHub (scraping API GitHub)

#### 📊 Scoring
- [x] Formule unifiée 100 points : Compétences/40 + Expérience/25 + École/15 + Langues/10 + SoftSkills/10
- [x] Décomposition détaillée par critère
- [x] Page Configuration du Scoring (pondérations ×1 à ×5)
- [x] Affichage niveaux de langue (Débutant 33% / Professionnel 67% / Natif 100%)

#### 🤖 Recherche IA — RAG
- [x] Pipeline complet : LLM → MongoDB → FAISS → Groq scoring
- [x] Embeddings Sentence-BERT multilingues
- [x] Recherche sémantique FAISS
- [x] Pondérations RH injectées dans le prompt LLM
- [x] Sélecteur de profil de poste dans l'interface

#### 📈 Métriques RAG
- [x] MRR (Mean Reciprocal Rank)
- [x] NDCG@10 (Normalized DCG)
- [x] Précision@5 et Rappel@5
- [x] 6 requêtes de test automatiques depuis MongoDB
- [x] Radar chart + Bar chart par requête

#### 💼 Offres d'emploi
- [x] CRUD complet (créer, modifier, supprimer)
- [x] Pondérations par offre
- [x] Matching RAG automatique par offre
- [x] Activation / clôture d'offre

#### 📋 Évaluations
- [x] Liste des candidats réels MongoDB
- [x] Notation 1-5 étoiles
- [x] Commentaires RH sauvegardés en MongoDB
- [x] Liste évaluations avec modifier / supprimer

#### 📊 Rapports
- [x] KPI (total candidats, score moyen, sources, niveaux)
- [x] Graphiques (barres, camembert, barres horizontales)
- [x] Export PDF via impression navigateur

#### 🛡️ Administration
- [x] Gestion des comptes recruteurs (créer, modifier les rôles, supprimer)
- [x] Dashboard global avec KPI agrégés (candidats, offres, recruteurs)
- [x] Export CSV et PDF des données globales de la plateforme
- [x] Module admin dédié avec route protégée (`AdminRoute`)

### 🔄 Reste à faire

| Fonctionnalité | Priorité |
|---|---|
| Métriques page — corriger imports `Metrics.tsx` | 🔴 Immédiat |
| Photo profil depuis OCR (OpenCV Haar) | 🟡 Moyen |
| Chatbot RH conversationnel | 🟡 Moyen |
| Sauvegarde pondérations Scoring en base | 🟡 Moyen |
| OCR qualité — améliorer extraction texte | 🟠 Amélioration |

---

## 📁 Structure du projet

```
TalentMatcher/                         ← Racine du projet
│
├── src/                               # Application React (Frontend)
│   ├── app/
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx        # Gestion authentification
│   │   ├── pages/
│   │   │   ├── Login.tsx              ✅ Page connexion
│   │   │   ├── Register.tsx           ✅ Page inscription
│   │   │   ├── Dashboard.tsx          ✅ Tableau de bord + KPI
│   │   │   ├── Candidates.tsx         ✅ Liste + filtres + suppression
│   │   │   ├── CandidateProfile.tsx   ✅ Profil + scores réels
│   │   │   ├── ImportCandidates.tsx   ✅ PDF / OCR / GitHub
│   │   │   ├── AISearch.tsx           ✅ RAG + pondérations
│   │   │   ├── JobOffers.tsx          ✅ CRUD + matching RAG
│   │   │   ├── Evaluations.tsx        ✅ Notation MongoDB
│   │   │   ├── EvaluationsList.tsx    ✅ Modifier / supprimer
│   │   │   ├── Reports.tsx            ✅ Graphiques + export PDF
│   │   │   ├── Scoring.tsx            ✅ Configuration pondérations
│   │   │   ├── Metrics.tsx            ⚠️  Imports à corriger
│   │   │   ├── Settings.tsx           ✅ Connectée backend
│   │   │   └── admin/
│   │   │       ├── AdminUsers.tsx     ✅ Gestion comptes recruteurs
│   │   │       ├── AdminDashboard.tsx ✅ Dashboard global KPI
│   │   │       └── AdminReports.tsx   ✅ Export CSV/PDF global
│   │   └── routes/
│   │       ├── routes.tsx             # Routes React
│   │       └── AdminRoute.tsx         # Protection route admin (is_staff)
│   └── api/
│       └── axios.ts                   # Config Axios
│
├── package.json                       # Dépendances Frontend
├── vite.config.ts                     # Config Vite
├── tailwind.config.ts                 # Config TailwindCSS
├── tsconfig.json                      # Config TypeScript
│
└── backend/                           # Application Django (Backend)
    ├── apps/
    │   ├── accounts/                  # Auth & Users
    │   │   ├── models.py
    │   │   ├── serializers.py
    │   │   ├── views.py               # login, register, logout, profile
    │   │   ├── admin_views.py         # CRUD comptes recruteurs (admin)
    │   │   ├── urls.py
    │   │   └── pipeline.py            # Social auth pipeline
    │   │
    │   ├── candidates/                # Gestion candidats
    │   │   ├── models.py              # Candidate (MongoDB)
    │   │   ├── serializers.py
    │   │   ├── views.py
    │   │   ├── scoring.py             # Formule unifiée 100 pts
    │   │   ├── import_csv.py          # Import CSV → MongoDB
    │   │   └── urls.py
    │   │
    │   ├── ingestion/                 # Import CV
    │   │   ├── pdf_extractor.py       # PDFMiner
    │   │   ├── ocr_extractor.py       # Groq Vision
    │   │   ├── nlp_pipeline.py        # Groq NLP
    │   │   └── github_scraper.py      # GitHub API
    │   │
    │   ├── scoring/                   # IA & RAG
    │   │   ├── rag_engine.py          # FAISS + BERT + Groq
    │   │   ├── metrics_engine.py      # MRR / NDCG
    │   │   └── metrics_views.py
    │   │
    │   └── jobs/                      # Offres d'emploi
    │
    ├── config/
    │   ├── settings.py
    │   └── urls.py
    ├── manage.py
    ├── requirements.txt
    └── .env                           # ⚠️ Ne pas committer (gitignore)
```

---

## 🚀 Installation et démarrage

### Prérequis
- Python 3.11+
- Node.js 18+
- MongoDB installé et en cours d'exécution
- Git

### 1. Cloner le projet

```bash
git clone https://github.com/ton-compte/talentmatcher.git
cd talentmatcher
```

### 2. Démarrer le Frontend

```bash
# À la racine du projet
npm install
npm run dev
```

Frontend disponible sur → http://localhost:5173

### 3. Démarrer le Backend

```bash
cd backend

# Créer l'environnement virtuel
python -m venv venv

# Activer l'environnement (Windows)
venv\Scripts\activate

# Activer l'environnement (Mac/Linux)
source venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt
```

### 4. Variables d'environnement

Créer le fichier `.env` dans `/backend` :

```env
SECRET_KEY=une-cle-secrete-tres-longue
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

MONGODB_URI=mongodb://localhost:27017/talentmatcher

GROQ_API_KEY=gsk_xxxxxxxxxxxxxx

GOOGLE_CLIENT_ID=xxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxxx

LINKEDIN_CLIENT_ID=xxxxxxxxxxxxxx
LINKEDIN_CLIENT_SECRET=xxxxxxxxxxxxxx

GITHUB_TOKEN=ghp_xxxxxxxxxxxxxx
```

> ⚠️ Ne jamais committer ce fichier. Il est listé dans `.gitignore`.

### 5. Initialiser la base de données

```bash
python manage.py makemigrations accounts
python manage.py migrate
```

### 6. Importer les candidats GitHub dans MongoDB

```bash
# Placer le fichier 30_candidats_github.csv dans backend/
python apps/candidates/import_csv.py
```

### 7. Lancer le Backend

```bash
python manage.py runserver
```

Backend disponible sur → http://127.0.0.1:8000

---

## ▶️ Commandes de démarrage rapide

Ouvrir **2 terminaux** :

**Terminal 1 — Frontend (racine du projet) :**
```bash
npm run dev
```

**Terminal 2 — Backend :**
```bash
cd backend
venv\Scripts\activate
python manage.py runserver
```

**Réimporter dans MongoDB :**
```bash
python apps\candidates\import_csv.py
```

---

## 🔗 APIs disponibles

### Authentification
| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Créer un compte |
| POST | `/api/auth/login/` | Se connecter |
| POST | `/api/auth/logout/` | Se déconnecter |
| GET | `/api/auth/me/` | Profil utilisateur connecté |
| PUT | `/api/auth/profile/` | Modifier le profil |
| PUT | `/api/auth/notifications/` | Modifier les notifications |
| PUT | `/api/auth/password/` | Changer le mot de passe |
| GET | `/auth/login/google-oauth2/` | Connexion Google |
| GET | `/auth/login/linkedin-oauth2/` | Connexion LinkedIn |

### Candidats
| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/candidates/` | Liste des candidats (filtres disponibles) |
| GET | `/api/candidates/stats/` | Statistiques globales |
| GET | `/api/candidates/<id>/` | Détail d'un candidat |
| DELETE | `/api/candidates/<id>/delete/` | Supprimer un candidat |
| PUT | `/api/candidates/<id>/statut/` | Modifier le statut |
| PUT | `/api/candidates/<id>/note/` | Modifier la note |

### Import CV
| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/import/pdf/` | Importer un CV PDF |
| POST | `/api/import/ocr/` | Importer via OCR image |
| POST | `/api/import/github/` | Importer depuis GitHub |

### Recherche IA & Métriques
| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/search/` | Recherche RAG par description de poste |
| GET | `/api/search/weights/` | Récupérer les pondérations RH |
| GET | `/api/search/metrics/` | Métriques RAG (MRR, NDCG, Précision, Rappel) |

### Offres d'emploi
| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs/` | Liste des offres |
| POST | `/api/jobs/create/` | Créer une offre |
| PUT | `/api/jobs/<id>/update/` | Modifier une offre |
| DELETE | `/api/jobs/<id>/delete/` | Supprimer une offre |
| POST | `/api/jobs/<id>/match/` | Lancer le matching RAG |

### Administration (réservé `is_staff`)
| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/users/` | Liste des comptes recruteurs |
| POST | `/api/admin/users/create/` | Créer un compte recruteur |
| PUT | `/api/admin/users/<id>/` | Modifier un compte recruteur |
| DELETE | `/api/admin/users/<id>/delete/` | Supprimer un compte recruteur |
| GET | `/api/admin/dashboard/` | KPI globaux (candidats, offres, recruteurs) |
| GET | `/api/admin/export/csv/` | Export CSV global |
| GET | `/api/admin/export/pdf/` | Export PDF global |

---

## 📊 Étapes de développement

### ✅ Étape 1 — Setup & Authentification
- Configuration Django + DRF
- Modèle User personnalisé (email comme identifiant)
- APIs Login/Register avec JWT + blacklist token
- Intégration Google OAuth2
- Intégration LinkedIn OpenID Connect (via `social-auth-app-django`)
- Connexion Frontend React ↔ Backend Django

### ✅ Étape 2 — Import candidats
- Import GitHub (scraping API + CSV → MongoDB)
- Import CV PDF via PDFMiner + Groq NLP
- Import CV image via Groq Vision (OCR)
- Extraction automatique : compétences, niveau, école, soft skills, langues

### ✅ Étape 3 — CRUD Candidats & Scoring
- Modèle Candidate dans MongoDB (MongoEngine)
- APIs REST : liste paginée avec filtres, détail, suppression
- Formule de scoring unifiée 100 points
- Page configuration des pondérations (×1 à ×5)
- Affichage frontend avec filtres et tri

### ✅ Étape 4 — Moteur IA (RAG + LLM)
- Embeddings vectoriels avec Sentence-BERT multilingue
- Index FAISS pour recherche sémantique
- Pipeline RAG complet : LLM → MongoDB → FAISS → Groq scoring
- Pondérations RH injectées dans le prompt
- Sélecteur de profil de poste dans l'interface

### ✅ Étape 5 — Métriques RAG
- MRR, NDCG@10, Précision@5, Rappel@5
- 6 requêtes de test automatiques depuis MongoDB
- Visualisation Radar chart + Bar chart

### ✅ Étape 6 — Offres, Évaluations & Rapports
- CRUD offres d'emploi avec pondérations
- Matching RAG automatique candidats ↔ offres
- Évaluations 1-5 étoiles avec commentaires RH
- Rapports KPI avec graphiques et export PDF
- Page Paramètres connectée backend (profil, mot de passe, notifications)

### ✅ Étape 7 — Module Administration
- Gestion des comptes recruteurs (créer, modifier les rôles, supprimer)
- Dashboard global avec KPI agrégés (candidats, offres, recruteurs)
- Export CSV et PDF des données globales de la plateforme
- Route protégée `AdminRoute` avec redirection automatique selon `is_staff`
- Correction bug SQLite foreign key constraint lors de la suppression de recruteurs

### 🔄 Étape 8 — Améliorations en cours
- Correction imports `Metrics.tsx`
- Photo profil depuis OCR (OpenCV Haar)
- Chatbot RH conversationnel
- Sauvegarde pondérations Scoring en base de données
- Amélioration qualité OCR

---

## 👤 Auteur

**Meriem Chebbi**
- Email : chebbimeriem59@gmail.com

---

## 📄 Licence

Ce projet est développé dans le cadre d'un projet académique de fin d'études.