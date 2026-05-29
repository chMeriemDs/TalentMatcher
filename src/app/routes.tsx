import { createBrowserRouter } from "react-router";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { Candidates } from "./pages/Candidates";
import { CandidateProfile } from "./pages/CandidateProfile";
import { AISearch } from "./pages/AISearch";
import { JobOffers } from "./pages/JobOffers";
import { Evaluations } from "./pages/Evaluations";
import { ImportCandidates } from "./pages/ImportCandidates";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import { AuthCallback } from './pages/AuthCallback';
import { EvaluationsList } from "./pages/EvaluationsList";
import { Scoring } from "./pages/Scoring";
import { Metrics } from "./pages/Metrics";
export const router = createBrowserRouter([
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/register",
    Component: Register,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: Dashboard },
      { path: "candidats", Component: Candidates },
      { path: "candidats/:id", Component: CandidateProfile },
      { path: "offres", Component: JobOffers },
      { path: "recherche", Component: AISearch },
      { path: "evaluations", Component: Evaluations },
      { path: "formations", Component: Evaluations },
      { path: "rapports", Component: Reports },
      { path: "import", Component: ImportCandidates },
      { path: "scoring", element: <Scoring /> },
      { path: "parametres", Component: Settings },
      { path: "evaluations/resultats", element: <EvaluationsList /> },
      { path: "metriques", element: <Metrics /> },
    ],
  },
  { path: '/auth/callback', element: <AuthCallback /> },
]);