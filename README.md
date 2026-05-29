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

- **Importer** des candidats depuis plusieurs sources (GitHub, PDF, OCR, LinkedIn)
- **Analyser** automatiquement les CVs grâce au NLP (SpaCy)
- **Scorer** les candidats via un moteur IA (RAG + Groq LLM)
- **Rechercher** des profils par compétences, niveau, expérience
- **Matcher** les candidats aux offres d'emploi automatiquement

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                     │
│         Vite + TypeScript + TailwindCSS (racine)         │
│         Login | Dashboard | Candidats | Import | IA      │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTP/REST (Axios)
                      │
┌─────────────────────▼───────────────────────────────────┐
│                  BACKEND (Django REST)                   │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │ accounts │  │candidates│  │ ingestion│  │scoring │  │
│  │ Auth JWT │  │  CRUD    │  │PDF/OCR   │  │RAG+LLM │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘  │
└──────────┬──────────────────────────┬───────────────────┘
           │                          │
┌──────────▼──────────┐   ┌──────────▼──────────┐
│   SQLite (Auth)     │   │  MongoDB (Données)   │
│   - Users           │   │  - Candidates        │
│   - Sessions        │   │  - Jobs              │
│   - Social Auth     │   │  - CVs importés      │
└─────────────────────┘   └─────────────────────┘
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
| Axios | 1+ | Appels API |
| React Router | 6+ | Navigation |

### Backend
| Technologie | Version | Usage |
|---|---|---|
| Python | 3.11 | Langage backend |
| Django | 5.0.6 | Framework web |
| Django REST Framework | 3.15.2 | APIs REST |
| SimpleJWT | 5.3.1 | Authentification JWT |
| social-auth-app-django | latest | OAuth Google/LinkedIn |
| MongoEngine | 0.28.2 | ODM MongoDB |
| PyMongo | 4.7.2 | Driver MongoDB |

### IA & NLP
| Technologie | Usage |
|---|---|
| SpaCy | Extraction d'entités NLP |
| PDFMiner | Extraction texte depuis PDF |
| Pytesseract | OCR (image → texte) |
| Sentence-Transformers | Embeddings vectoriels |
| Groq API | LLM pour scoring et matching |

### Base de données
| Base | Usage |
|---|---|
| SQLite | Authentification, sessions |
| MongoDB | Candidats, CVs, offres d'emploi |

### Authentification
| Méthode | Usage |
|---|---|
| JWT (SimpleJWT) | Login/Register classique |
| Google OAuth2 | Connexion via compte Google |
| LinkedIn OpenID Connect | Connexion via compte LinkedIn |

---

## ✨ Fonctionnalités

### ✅ Implémentées
- [x] Inscription et connexion (email/mot de passe)
- [x] Connexion via Google OAuth2
- [x] Connexion via LinkedIn OpenID Connect
- [x] Gestion des tokens JWT (access + refresh)
- [x] Import candidats depuis GitHub (scraping + CSV)

### 🔄 En cours
- [ ] CRUD Candidats (liste, détail, suppression)
- [ ] Import CV PDF (PDFMiner + NLP)
- [ ] Import CV OCR (Tesseract + NLP)
- [ ] Recherche IA (RAG + Groq)
- [ ] Dashboard statistiques
- [ ] Offres d'emploi (Jobs)

---

## 📁 Structure du projet

```
TalentMatcher/                       ← Racine du projet
│
├── src/                             # Application React (Frontend)
│   ├── app/
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx      # Gestion authentification
│   │   ├── pages/
│   │   │   ├── Login.tsx            # Page connexion
│   │   │   ├── Register.tsx         # Page inscription
│   │   │   ├── Dashboard.tsx        # Tableau de bord
│   │   │   ├── Candidates.tsx       # Liste candidats
│   │   │   ├── ImportCandidates.tsx # Import CV
│   │   │   └── AISearch.tsx         # Recherche IA
│   │   └── routes.tsx               # Routes React
│   └── api/
│       └── axios.ts                 # Config Axios
│
├── package.json                     # Dépendances Frontend
├── vite.config.ts                   # Config Vite
├── tailwind.config.ts               # Config TailwindCSS
├── tsconfig.json                    # Config TypeScript
│
└── backend/                         # Application Django (Backend)
    ├── apps/
    │   ├── accounts/                # Auth & Users
    │   │   ├── models.py            # User custom
    │   │   ├── serializers.py
    │   │   ├── views.py             # login, register, logout
    │   │   ├── urls.py
    │   │   └── pipeline.py          # Social auth pipeline
    │   │
    │   ├── candidates/              # Gestion candidats
    │   │   ├── models.py            # Candidate (MongoDB)
    │   │   ├── serializers.py
    │   │   ├── views.py
    │   │   ├── import_csv.py        # Import CSV → MongoDB
    │   │   └── urls.py
    │   │
    │   ├── ingestion/               # Import CV
    │   │   ├── pdf_extractor.py     # PDFMiner
    │   │   ├── ocr_extractor.py     # Tesseract
    │   │   └── nlp_pipeline.py      # SpaCy
    │   │
    │   └── scoring/                 # IA & RAG
    │       ├── embeddings.py        # Sentence-BERT
    │       ├── rag_engine.py        # RAG pipeline
    │       └── llm_client.py        # Groq API
    │
    ├── config/
    │   ├── settings.py
    │   └── urls.py
    ├── manage.py
    ├── requirements.txt
    └── .env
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
# Aller dans le dossier backend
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

LINKEDIN_CLIENT_ID=xxxxxx
LINKEDIN_CLIENT_SECRET=xxxxxx

GITHUB_TOKEN=ghp_xxxxxxxxxxxxxx
```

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

---
pour réimporte dans MongoDB :

python apps\candidates\import_csv.py

## 🔗 APIs disponibles

### Authentification
| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Créer un compte |
| POST | `/api/auth/login/` | Se connecter |
| POST | `/api/auth/logout/` | Se déconnecter |
| GET | `/api/auth/me/` | Profil utilisateur connecté |
| GET | `/auth/login/google-oauth2/` | Connexion Google |
| GET | `/auth/login/linkedin-openidconnect/` | Connexion LinkedIn |

### Candidats
| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/candidates/` | Liste des candidats |
| GET | `/api/candidates/:id/` | Détail d'un candidat |
| DELETE | `/api/candidates/:id/` | Supprimer un candidat |
| POST | `/api/import/pdf/` | Importer un CV PDF |
| POST | `/api/import/ocr/` | Importer via OCR |

### Recherche IA
| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/search/` | Recherche IA par description de poste |
| GET | `/api/dashboard/stats/` | Statistiques tableau de bord |

---

## 📊 Étapes de développement

### ✅ Étape 1 — Setup & Auth
- Configuration Django + DRF
- Modèle User personnalisé (email comme identifiant)
- APIs Login/Register avec JWT
- Intégration Google OAuth2
- Intégration LinkedIn OpenID Connect
- Connexion Frontend React ↔ Backend Django

### ✅ Étape 2 — Import GitHub
- Script de scraping GitHub (développeurs tunisiens)
- Extraction automatique : compétences, niveau, établissement, soft skills, score global
- Export CSV → import dans MongoDB via script Python

### 🔄 Étape 3 — CRUD Candidats
- Modèle Candidate dans MongoDB (MongoEngine)
- APIs REST : liste paginée, détail, suppression
- Affichage dans le frontend avec filtres et tri

### 🔄 Étape 4 — Import CV (Pipeline NLP)
- Extraction texte PDF avec PDFMiner
- OCR images avec Tesseract
- Pipeline NLP avec SpaCy :
  - Nettoyage et normalisation du texte
  - Extraction entités nommées (nom, email, téléphone)
  - Identification compétences techniques et soft skills
  - Extraction formations, certifications, niveaux de langues

### 🔄 Étape 5 — Moteur IA (RAG + LLM)
- Embeddings vectoriels avec Sentence-BERT
- Moteur RAG pour recherche sémantique
- Scoring et matching automatique via Groq API
- Recherche par description de poste en langage naturel

### 🔄 Étape 6 — Dashboard & Stats
- Statistiques globales (nb candidats, score moyen, sources)
- Graphiques par compétences, niveau, établissement
- Gestion des offres d'emploi
- Matching automatique candidats ↔ offres

---

## 👤 Auteur

**Meriem Chebbi**
- Email : chebbimeriem59@gmail.com

---

## 📄 Licence

Ce projet est développé dans le cadre d'un projet académique.
