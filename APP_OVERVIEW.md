# TalentMatcher - AI-Powered Recruitment Platform

## Overview
TalentMatcher is a comprehensive recruitment platform designed for HR teams to manage candidates, job offers, evaluations, and analytics using AI-powered features.

## Design System
- **Primary Color**: Indigo (#4F46E5)
- **Success**: Green (#10B981)
- **Warning**: Amber (#F59E0B)
- **Danger**: Red (#EF4444)
- **Font**: Inter
- **Layout**: Dark sidebar navigation with card-based content

## Application Structure

### Pages

1. **Dashboard** (`/`)
   - KPI cards showing total candidates, active offers, average score, processing time
   - Bar chart: applications per position
   - Pie chart: source distribution (LinkedIn, PDF, OCR)
   - Recent candidates table
   - Activity timeline

2. **Candidates List** (`/candidats`)
   - Grid view of candidate cards
   - Search and filter toolbar
   - Score gauge for each candidate
   - Skills tags
   - Quick actions (view profile, contact)

3. **Candidate Profile** (`/candidats/:id`)
   - Left panel: Contact info, score gauge, soft skills radar, languages
   - Right panel: Tabbed interface
     - Competences: Hard skills grouped by category
     - Experience: Timeline view
     - Formation: Education cards
     - Recommendations: AI-suggested training courses

4. **AI Search** (`/recherche`)
   - Chat interface with AI assistant
   - Natural language search
   - Ranked results with match scores
   - Adjustable scoring weights (sliders)

5. **Job Offers** (`/offres`)
   - List of job postings
   - Detail panel with description
   - Scoring configuration per offer
   - Linked candidates

6. **Evaluations** (`/evaluations`)
   - Questionnaires tab: Send and track assessments
   - Results tab: Radar charts comparing soft skills
   - Impact on global score

7. **Import Candidates** (`/import`)
   - PDF upload with drag & drop
   - OCR scanner for paper CVs
   - LinkedIn profile scraping
   - Import history with status tracking

8. **Reports** (`/rapports`)
   - Line chart: Applications trend
   - Stacked bar: Candidates by status per position
   - Pie chart: School distribution
   - Horizontal bar: Top skills
   - Export functionality (Excel, PDF)

9. **Settings** (`/parametres`)
   - User profile management
   - Notification preferences
   - Scoring configuration
   - Security settings

## Key Components

### Reusable Components
- `ScoreGauge`: Circular progress indicator for candidate scores
- `TopBar`: Page header with title, subtitle, and actions
- `Layout`: Sidebar navigation wrapper

### UI Components (Radix UI)
- Cards, Buttons, Badges
- Inputs, Selects, Sliders
- Tabs, Progress bars
- Dialogs, Tooltips

### Charts (Recharts)
- Line charts
- Bar charts (vertical and horizontal)
- Pie/Donut charts
- Radar charts

## Features

### Multi-Source Candidate Collection
- PDF upload and parsing
- OCR for scanned/paper documents
- LinkedIn profile scraping

### AI-Powered Features
- Natural language candidate search
- Automatic scoring and ranking
- Skills gap analysis
- Training recommendations
- Soft skills evaluation

### Analytics & Reporting
- Real-time dashboards
- Trend analysis
- Export capabilities
- Custom date ranges

### Candidate Management
- Comprehensive profiles
- Skills taxonomy
- Experience timeline
- Education tracking
- Status workflow (En attente / Sélectionné / Rejeté)

## Technology Stack
- React 18
- React Router v7 (Data mode)
- Tailwind CSS v4
- Recharts for data visualization
- Radix UI for accessible components
- Lucide React for icons

## Color-Coded Status System
- **Green**: Selected candidates, completed assessments, high scores (>85%)
- **Yellow**: Pending candidates, in-progress imports, medium scores (70-85%)
- **Red**: Rejected candidates, low scores (<70%)

## Navigation Flow
1. Login → Dashboard
2. Dashboard → View candidate → Profile → Contact/Select/Reject
3. AI Search → Find candidates → View profile
4. Import → Process CVs → Auto-create profiles
5. Reports → Analyze data → Export

## Mock Data
The application uses realistic mock data for demonstration:
- 1,248 total candidates
- 9 sample profiles with French/Tunisian schools (ESSAI, SUPCOM, etc.)
- Tech skills (Python, Django, React, AI, etc.)
- Multiple job positions
