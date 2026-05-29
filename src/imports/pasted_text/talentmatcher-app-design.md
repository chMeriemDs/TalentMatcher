Design a complete web application called "TalentMatcher" — an AI-powered recruitment platform for HR teams. The app should feel professional, modern, and data-driven, inspired by tools like Notion, Linear, and Greenhouse. Use a clean light theme with a primary color of deep indigo (#4F46E5) or slate blue, white backgrounds, and soft gray surfaces. Typography: Inter or DM Sans.

---

## GLOBAL LAYOUT

Sidebar navigation (left, fixed, 240px wide) containing:
- TalentMatcher logo (top)
- Nav items with icons: Dashboard, Candidats, Offres d'emploi, Recherche IA, Évaluations, Formations, Rapports, Paramètres
- User avatar + name (bottom)

Top bar: page title, breadcrumb, notification bell, and a primary CTA button (context-dependent).

Main content area: responsive, padded, with card-based layout.

---

## SCREEN 1 — DASHBOARD

Title: "Tableau de Bord"
Top row: 4 KPI cards
  - Total Candidats (number + trend arrow)
  - Offres Actives
  - Score Moyen des Candidats (percentage gauge)
  - Temps Moyen de Traitement (e.g. "3.2 jours")

Middle row:
  - Bar chart: "Candidatures par poste" (last 30 days)
  - Donut chart: "Sources de candidatures" (PDF, LinkedIn, Papier)

Bottom row:
  - Table: "Derniers candidats ajoutés" with columns: Nom, Poste, Score, Source, Statut (badge: En attente / Sélectionné / Rejeté), Date
  - Small card: "Activité récente" (timeline list of actions)

---

## SCREEN 2 — LISTE DES CANDIDATS

Title: "Candidats"
Toolbar: Search bar, filters (Poste, Source, Score min, Établissement, Langue), Sort by Score.

Candidate list as cards (grid 3 cols):
Each card shows:
  - Avatar initials circle
  - Nom Prénom
  - Établissement + Niveau (ex: ESSAI – Master)
  - Score global: circular progress ring with percentage
  - Skill tags: "Python", "Django", "GenAI" (colored chips)
  - Source badge: "LinkedIn" / "PDF" / "OCR"
  - Action buttons: "Voir profil", "Contacter"

---

## SCREEN 3 — PROFIL CANDIDAT

Split layout:
Left panel (1/3): 
  - Avatar, Name, Contact info
  - Source badge
  - Score global gauge (large)
  - Soft skills radar chart
  - Language level bars (Français, Anglais)
  - Action buttons: "Sélectionner", "Rejeter", "Voir formations"

Right panel (2/3):
  - Tabs: Compétences | Expérience | Formation | Recommandations
  - "Compétences" tab: hard skills chips grouped by category
  - "Expérience" tab: timeline of past jobs
  - "Formation" tab: education cards
  - "Recommandations" tab: course cards from LinkedIn Learning / Coursera / Udemy with skill gap label and "Voir le cours" button

---

## SCREEN 4 — RECHERCHE IA (Chatbot RH)

Title: "Recherche Intelligente"

Left panel: Chat interface
  - Message bubbles (user right, AI left with bot avatar)
  - Input bar with "Décrire le profil recherché..." placeholder
  - Example prompt chips: "Stagiaire PFE développeur Python", "Profil créatif GenAI ESSAI"

Right panel: Results panel
  - Title: "Candidats correspondants"
  - Ranked list of 5–10 candidates with:
    - Rank number (#1, #2...)
    - Name + school
    - Match score bar (colored: green > 80%, yellow 50–80%, red < 50%)
    - 3 matched skill tags
    - "Voir profil" link
  - Filter to adjust scoring weights (sliders for: École, Compétences techniques, Langues, Soft Skills, Expérience)

---

## SCREEN 5 — OFFRES D'EMPLOI

Title: "Offres d'emploi"
Top: "Créer une offre" button

List of job offer cards:
  - Job title, department, date posted
  - Status badge: Active / Clôturée
  - Candidate count: "12 candidats"
  - "Voir les candidats" link

Detail side panel (when offer selected):
  - Job description
  - Scoring weights configuration (editable per offer)
  - Linked candidates list with scores

---

## SCREEN 6 — ÉVALUATIONS SOFT SKILLS

Title: "Évaluations Comportementales"

Two sub-tabs: "Questionnaires" | "Résultats"

Questionnaire tab:
  - Card per candidate showing: Name, Test assigned, Status (Complété / En attente)
  - "Envoyer le questionnaire" button

Results tab:
  - Radar chart per candidate for 6 soft skills: Créativité, Travail en équipe, Leadership, Communication, Autonomie, Rigueur
  - Score integration indicator showing how soft skill score affects global score

---

## SCREEN 7 — IMPORT / COLLECTE MULTI-SOURCES

Title: "Importer des Candidats"

Three sections:
1. "Uploader un CV PDF" — drag & drop zone, file list with status (Traitement en cours / Extrait)
2. "Scanner un CV Papier (OCR)" — camera/upload icon, OCR progress indicator
3. "Scraping LinkedIn" — URL input field + "Lancer la collecte" button, progress bar

Status table at bottom: File/URL | Source | Statut | Actions

---

## SCREEN 8 — RAPPORTS ET EXPORTS

Title: "Rapports"

Date range picker + "Générer le rapport" button

Charts section:
  - Line chart: candidatures over time
  - Stacked bar: candidates by status per job offer
  - Horizontal bar: top skills in the candidate pool

Export section:
  - "Exporter en Excel" button
  - "Exporter en PDF" button
  - History of previous exports (file name, date, format)

---

## DESIGN SYSTEM

Colors:
  - Primary: #4F46E5 (Indigo)
  - Success: #10B981 (Green)
  - Warning: #F59E0B (Amber)
  - Danger: #EF4444 (Red)
  - Surface: #F9FAFB
  - Border: #E5E7EB

Components to include in a Design System page:
  - Buttons (Primary, Secondary, Ghost, Danger) with states
  - Input fields, Dropdowns, Checkboxes
  - Score gauge (circular), Score bar (linear)
  - Candidate card
  - Skill chip / badge
  - Status badge
  - Notification toast
  - Sidebar nav item (active/inactive)
  - Modal / drawer

Typography:
  - Font: Inter
  - H1: 28px Bold
  - H2: 22px SemiBold
  - Body: 14px Regular
  - Caption: 12px Regular, gray

---

Deliver all screens as Figma frames at 1440×900 (Desktop Web), fully component-based, with a Design System / Component Library page, auto-layout used throughout, and a prototype flow connecting the main screens.