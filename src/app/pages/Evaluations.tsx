import { useEffect, useState } from "react";
import {
  Star, MessageSquare, CheckCircle, Clock, ChevronRight,
  Brain, ChevronDown, ChevronUp, BarChart2, Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Link } from "react-router";

const API = "http://127.0.0.1:8000/api";

// ─── Soft Skills Questionnaire Data ──────────────────────────────────────────
// Modèle psychométrique inspiré du Big Five (OCEAN)
const SOFT_SKILLS_QUESTIONS: {
  id: string;
  dimension: string;
  label: string;
  question: string;
  options: { value: number; text: string }[];
}[] = [
  // Communication
  {
    id: "comm_1",
    dimension: "Communication",
    label: "Clarté",
    question: "Le candidat s'exprime-t-il de façon claire et structurée ?",
    options: [
      { value: 1, text: "Confus, difficile à suivre" },
      { value: 2, text: "Parfois imprécis" },
      { value: 3, text: "Correct, généralement compréhensible" },
      { value: 4, text: "Clair et bien articulé" },
      { value: 5, text: "Excellente clarté, très percutant" },
    ],
  },
  {
    id: "comm_2",
    dimension: "Communication",
    label: "Écoute active",
    question: "Le candidat écoute-t-il attentivement et répond-il aux questions posées ?",
    options: [
      { value: 1, text: "N'écoute pas, hors-sujet" },
      { value: 2, text: "Écoute partielle" },
      { value: 3, text: "Écoute correcte" },
      { value: 4, text: "Très attentif et réactif" },
      { value: 5, text: "Écoute exemplaire, reformule et approfondit" },
    ],
  },
  // Travail en équipe
  {
    id: "team_1",
    dimension: "Travail en équipe",
    label: "Collaboration",
    question: "Le candidat fait-il preuve d'esprit d'équipe et de collaboration ?",
    options: [
      { value: 1, text: "Très individualiste" },
      { value: 2, text: "Peu collaboratif" },
      { value: 3, text: "S'intègre correctement" },
      { value: 4, text: "Bon collaborateur, proactif" },
      { value: 5, text: "Leader naturel en équipe" },
    ],
  },
  {
    id: "team_2",
    dimension: "Travail en équipe",
    label: "Gestion de conflits",
    question: "Comment le candidat gère-t-il les désaccords ou situations de tension ?",
    options: [
      { value: 1, text: "Évite ou aggrave les conflits" },
      { value: 2, text: "Difficultés à gérer" },
      { value: 3, text: "Gestion acceptable" },
      { value: 4, text: "Diplomate et constructif" },
      { value: 5, text: "Résout les conflits avec excellence" },
    ],
  },
  // Adaptabilité
  {
    id: "adapt_1",
    dimension: "Adaptabilité",
    label: "Flexibilité",
    question: "Le candidat s'adapte-t-il facilement aux changements et nouvelles situations ?",
    options: [
      { value: 1, text: "Très rigide, résistant au changement" },
      { value: 2, text: "Peu flexible" },
      { value: 3, text: "S'adapte correctement" },
      { value: 4, text: "Flexible et ouvert" },
      { value: 5, text: "Excelle dans l'incertitude" },
    ],
  },
  {
    id: "adapt_2",
    dimension: "Adaptabilité",
    label: "Apprentissage",
    question: "Le candidat montre-t-il une capacité d'apprentissage rapide ?",
    options: [
      { value: 1, text: "Très lent à apprendre" },
      { value: 2, text: "Apprentissage laborieux" },
      { value: 3, text: "Rythme normal" },
      { value: 4, text: "Apprend vite" },
      { value: 5, text: "Apprentissage exceptionnel, très curieux" },
    ],
  },
  // Leadership
  {
    id: "lead_1",
    dimension: "Leadership",
    label: "Initiative",
    question: "Le candidat prend-il des initiatives sans attendre d'être sollicité ?",
    options: [
      { value: 1, text: "Passif, attend toujours les instructions" },
      { value: 2, text: "Peu d'initiative" },
      { value: 3, text: "Initiative correcte" },
      { value: 4, text: "Proactif, force de proposition" },
      { value: 5, text: "Visionnaire, crée des opportunités" },
    ],
  },
  // Gestion du stress
  {
    id: "stress_1",
    dimension: "Gestion du stress",
    label: "Résilience",
    question: "Comment le candidat réagit-il face à la pression et aux délais serrés ?",
    options: [
      { value: 1, text: "Se bloque sous pression" },
      { value: 2, text: "Difficultés notables" },
      { value: 3, text: "Gère correctement" },
      { value: 4, text: "Performant sous pression" },
      { value: 5, text: "Excellente résilience, inspire les autres" },
    ],
  },
];

// Regroupe les questions par dimension
const DIMENSIONS = Array.from(
  new Set(SOFT_SKILLS_QUESTIONS.map((q) => q.dimension))
);

// ─── Types ────────────────────────────────────────────────────────────────────
interface Candidate {
  id: string;
  nom: string;
  prenom: string;
  niveau: string;
  score_global: number;
  statut: string;
  source: string;
  competences: string[];
  note?: number;
  commentaire?: string;
  soft_skills_scores?: Record<string, number>; // { question_id: value }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function computeSoftScore(scores: Record<string, number>): number {
  const answered = Object.values(scores).filter((v) => v > 0);
  if (answered.length === 0) return 0;
  const avg = answered.reduce((a, b) => a + b, 0) / answered.length;
  return Math.round((avg / 5) * 100);
}

function computeDimensionScore(
  dimension: string,
  scores: Record<string, number>
): number {
  const questions = SOFT_SKILLS_QUESTIONS.filter(
    (q) => q.dimension === dimension
  );
  const answered = questions.map((q) => scores[q.id] || 0).filter((v) => v > 0);
  if (answered.length === 0) return 0;
  return Math.round(
    (answered.reduce((a, b) => a + b, 0) / answered.length / 5) * 100
  );
}

function scoreColor(pct: number) {
  if (pct >= 80) return "text-green-600";
  if (pct >= 60) return "text-amber-500";
  return "text-red-500";
}

function scoreBarColor(pct: number) {
  if (pct >= 80) return "bg-green-500";
  if (pct >= 60) return "bg-amber-400";
  return "bg-red-400";
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110"
        >
          <Star
            className={`w-6 h-6 ${
              star <= (hover || value)
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

/** Barre de progression animée */
function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${scoreBarColor(pct)}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Radar-like dimension summary */
function DimensionSummary({ scores }: { scores: Record<string, number> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {DIMENSIONS.map((dim) => {
        const pct = computeDimensionScore(dim, scores);
        return (
          <div key={dim} className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 font-medium">{dim}</span>
              <span className={`font-bold ${scoreColor(pct)}`}>
                {pct > 0 ? `${pct}%` : "—"}
              </span>
            </div>
            <ProgressBar pct={pct} />
          </div>
        );
      })}
    </div>
  );
}

// ─── Soft Skills Questionnaire Panel ─────────────────────────────────────────
function SoftSkillsQuestionnaire({
  scores,
  onChange,
}: {
  scores: Record<string, number>;
  onChange: (updated: Record<string, number>) => void;
}) {
  const [openDim, setOpenDim] = useState<string | null>(DIMENSIONS[0]);

  const setAnswer = (qid: string, val: number) => {
    onChange({ ...scores, [qid]: val });
  };

  const answeredCount = Object.values(scores).filter((v) => v > 0).length;
  const totalCount = SOFT_SKILLS_QUESTIONS.length;
  const progress = Math.round((answeredCount / totalCount) * 100);

  return (
    <Card className="border-slate-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-500" />
            Questionnaire Soft Skills
            <span className="text-xs font-normal text-slate-400 ml-1">
              (modèle psychométrique Big Five)
            </span>
          </CardTitle>
          <span className="text-xs text-slate-500">
            {answeredCount}/{totalCount} réponses
          </span>
        </div>
        {/* Progression globale */}
        <div className="mt-2">
          <ProgressBar pct={progress} />
        </div>
      </CardHeader>

      <CardContent className="space-y-2 pt-0">
        {DIMENSIONS.map((dim) => {
          const dimQuestions = SOFT_SKILLS_QUESTIONS.filter(
            (q) => q.dimension === dim
          );
          const dimAnswered = dimQuestions.filter(
            (q) => (scores[q.id] || 0) > 0
          ).length;
          const isOpen = openDim === dim;

          return (
            <div
              key={dim}
              className="border border-slate-200 rounded-lg overflow-hidden"
            >
              {/* Accordion header */}
              <button
                onClick={() => setOpenDim(isOpen ? null : dim)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-700">
                    {dim}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      dimAnswered === dimQuestions.length
                        ? "bg-green-100 text-green-700"
                        : dimAnswered > 0
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {dimAnswered}/{dimQuestions.length}
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {/* Questions */}
              {isOpen && (
                <div className="divide-y divide-slate-100">
                  {dimQuestions.map((q) => (
                    <div key={q.id} className="px-4 py-4">
                      <p className="text-sm font-medium text-slate-700 mb-3">
                        <span className="text-xs text-violet-500 font-semibold uppercase tracking-wide mr-2">
                          {q.label}
                        </span>
                        {q.question}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt) => (
                          <label
                            key={opt.value}
                            className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all border ${
                              scores[q.id] === opt.value
                                ? "bg-violet-50 border-violet-300 text-violet-800"
                                : "border-transparent hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              value={opt.value}
                              checked={scores[q.id] === opt.value}
                              onChange={() => setAnswer(q.id, opt.value)}
                              className="accent-violet-600 w-4 h-4 flex-shrink-0"
                            />
                            <span className="text-sm">{opt.text}</span>
                            {/* Score indicator */}
                            <span
                              className={`ml-auto text-xs font-bold ${
                                scores[q.id] === opt.value
                                  ? scoreColor(opt.value * 20)
                                  : "text-slate-300"
                              }`}
                            >
                              {opt.value}/5
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ─── Score Composite Card ──────────────────────────────────────────────────────
function ScoreComposite({
  scoreTechnique,
  softScore,
}: {
  scoreTechnique: number;
  softScore: number;
}) {
  // Score composite : 60% technique + 40% soft skills
  const composite =
    softScore > 0
      ? Math.round(scoreTechnique * 0.6 + softScore * 0.4)
      : scoreTechnique;

  return (
    <Card className="border-slate-200 bg-gradient-to-br from-indigo-50 to-violet-50">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-indigo-600" />
          <span className="text-sm font-semibold text-slate-700">
            Score composite
            {softScore === 0 && (
              <span className="text-xs font-normal text-slate-400 ml-2">
                (soft skills non évalués)
              </span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          {/* Technique */}
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-600">
              {scoreTechnique}%
            </p>
            <p className="text-xs text-slate-500 mt-1">Technique</p>
            <p className="text-xs text-slate-400">60%</p>
          </div>
          {/* Soft */}
          <div className="text-center">
            <p
              className={`text-2xl font-bold ${
                softScore > 0 ? scoreColor(softScore) : "text-slate-300"
              }`}
            >
              {softScore > 0 ? `${softScore}%` : "—"}
            </p>
            <p className="text-xs text-slate-500 mt-1">Soft Skills</p>
            <p className="text-xs text-slate-400">40%</p>
          </div>
          {/* Composite */}
          <div className="text-center border-l border-slate-200">
            <p className={`text-2xl font-bold ${scoreColor(composite)}`}>
              {composite}%
            </p>
            <p className="text-xs text-slate-500 mt-1">Global</p>
            <p className="text-xs text-slate-400">final</p>
          </div>
        </div>

        {/* Barres */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-20 flex-shrink-0">Technique</span>
            <div className="flex-1">
              <ProgressBar pct={scoreTechnique} />
            </div>
          </div>
          {softScore > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="w-20 flex-shrink-0">Soft Skills</span>
              <div className="flex-1">
                <ProgressBar pct={softScore} />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function Evaluations() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState("");
  const [softScores, setSoftScores] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [filterStatut, setFilterStatut] = useState<string>("Tous");
  const [activeTab, setActiveTab] = useState<"eval" | "soft">("eval");

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/candidates/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        setCandidates(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const openEval = (c: Candidate) => {
    setSelected(c);
    setNote(c.note || 0);
    setCommentaire(c.commentaire || "");
    setSoftScores(c.soft_skills_scores || {});
    setSavedMsg("");
    setActiveTab("eval");
  };

  const saveEval = async () => {
    if (!selected) return;
    setSaving(true);
    const token = localStorage.getItem("access_token");
    const softScore = computeSoftScore(softScores);

    const res = await fetch(`${API}/candidates/${selected.id}/note/`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        note,
        commentaire,
        soft_skills_scores: softScores,
        soft_score: softScore,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setCandidates((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, note, commentaire, soft_skills_scores: softScores }
            : c
        )
      );
      setSelected((prev) =>
        prev ? { ...prev, note, commentaire, soft_skills_scores: softScores } : prev
      );
      setSavedMsg("✅ Évaluation sauvegardée !");
      setTimeout(() => setSavedMsg(""), 3000);
    } else {
      setSavedMsg("❌ Erreur lors de la sauvegarde");
    }
  };

  const statuts = ["Tous", "En attente", "Sélectionné", "Rejeté"];
  const filtered = candidates.filter(
    (c) => filterStatut === "Tous" || c.statut === filterStatut
  );

  const evalués = candidates.filter((c) => c.note && c.note > 0).length;
  const nonEvalués = candidates.length - evalués;
  const noteMoy =
    evalués > 0
      ? (
          candidates
            .filter((c) => c.note)
            .reduce((a, c) => a + (c.note || 0), 0) / evalués
        ).toFixed(1)
      : "—";

  const softScore = computeSoftScore(softScores);
  const answeredSoftCount = Object.values(softScores).filter((v) => v > 0).length;

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen overflow-auto bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Évaluations</h1>
            <p className="text-sm text-slate-500 mt-1">
              Noter et commenter les candidats
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>{evalués} évalué(s)</span>
            <span className="mx-2">·</span>
            <Clock className="w-4 h-4 text-amber-500" />
            <span>{nonEvalués} en attente</span>
            <span className="mx-2">·</span>
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span>Moy. {noteMoy}/5</span>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-73px)]">
        {/* ── Liste candidats ───────────────────────────────── */}
        <div className="w-96 border-r border-slate-200 bg-white flex flex-col">
          {/* Filtres */}
          <div className="p-4 border-b border-slate-100 flex gap-2 flex-wrap">
            {statuts.map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatut(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  filterStatut === s
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Liste */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-12">
                Aucun candidat
              </p>
            )}
            {filtered.map((c) => {
              const cSoftScore = computeSoftScore(c.soft_skills_scores || {});
              return (
                <button
                  key={c.id}
                  onClick={() => openEval(c)}
                  className={`w-full text-left px-4 py-4 border-b border-slate-100 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                    selected?.id === c.id
                      ? "bg-indigo-50 border-l-4 border-l-indigo-500"
                      : ""
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center flex-shrink-0">
                    {(c.prenom?.[0] || "") + (c.nom?.[0] || "")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {c.prenom} {c.nom}
                      </p>
                      <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500">
                      {c.niveau} · {c.score_global}%
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          c.statut === "Sélectionné"
                            ? "bg-green-100 text-green-700"
                            : c.statut === "Rejeté"
                            ? "bg-red-100 text-red-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.statut}
                      </span>
                      {c.note ? (
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= c.note!
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          Non évalué
                        </span>
                      )}
                      {/* Soft score badge in list */}
                      {cSoftScore > 0 && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${
                            cSoftScore >= 80
                              ? "bg-violet-100 text-violet-700"
                              : cSoftScore >= 60
                              ? "bg-amber-100 text-amber-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          <Brain className="w-2.5 h-2.5" />
                          {cSoftScore}%
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Panneau évaluation ────────────────────────────── */}
        <div className="flex-1 p-8 overflow-y-auto">
          {!selected ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <MessageSquare className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">Sélectionne un candidat</p>
              <p className="text-sm">
                pour l'évaluer et remplir le questionnaire soft skills
              </p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-6">
              {/* ── Infos candidat ── */}
              <Card className="border-slate-200">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xl flex items-center justify-center">
                        {(selected.prenom?.[0] || "") +
                          (selected.nom?.[0] || "")}
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">
                          {selected.prenom} {selected.nom}
                        </h2>
                        <p className="text-sm text-slate-500">
                          {selected.niveau}
                        </p>
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {(selected.competences || [])
                            .slice(0, 4)
                            .map((s) => (
                              <Badge
                                key={s}
                                variant="outline"
                                className="text-xs"
                              >
                                {s}
                              </Badge>
                            ))}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-indigo-600">
                        {selected.score_global}%
                      </p>
                      <p className="text-xs text-slate-500">Score technique</p>
                      <Link
                        to={`/app/candidats/${selected.id}`}
                        className="text-xs text-indigo-500 hover:underline mt-1 block"
                      >
                        Voir profil complet →
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* ── Score composite ── */}
              <ScoreComposite
                scoreTechnique={selected.score_global}
                softScore={softScore}
              />

              {/* ── Résumé dimensions (si soft scores dispo) ── */}
              {answeredSoftCount > 0 && (
                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart2 className="w-4 h-4 text-violet-500" />
                      Résumé par dimension
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <DimensionSummary scores={softScores} />
                  </CardContent>
                </Card>
              )}

              {/* ── Tabs : Évaluation RH / Soft Skills ── */}
              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => setActiveTab("eval")}
                  className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                    activeTab === "eval"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Star className="w-4 h-4" />
                    Évaluation RH
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab("soft")}
                  className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                    activeTab === "soft"
                      ? "border-violet-600 text-violet-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Brain className="w-4 h-4" />
                    Soft Skills
                    {answeredSoftCount > 0 && (
                      <span className="ml-1 bg-violet-100 text-violet-700 text-xs px-1.5 py-0.5 rounded-full">
                        {answeredSoftCount}/{SOFT_SKILLS_QUESTIONS.length}
                      </span>
                    )}
                  </span>
                </button>
              </div>

              {/* ── Tab : Évaluation RH ── */}
              {activeTab === "eval" && (
                <>
                  {/* Note */}
                  <Card className="border-slate-200">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-400" />
                        Note globale
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4">
                        <StarRating value={note} onChange={setNote} />
                        <span className="text-sm text-slate-500">
                          {note === 0
                            ? "Non noté"
                            : note === 1
                            ? "À éviter"
                            : note === 2
                            ? "Insuffisant"
                            : note === 3
                            ? "Correct"
                            : note === 4
                            ? "Bon profil"
                            : "Excellent !"}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Commentaire */}
                  <Card className="border-slate-200">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-slate-500" />
                        Commentaire RH
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <textarea
                        value={commentaire}
                        onChange={(e) => setCommentaire(e.target.value)}
                        placeholder="Ajoute tes observations sur ce candidat..."
                        rows={5}
                        className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                      />
                      <p className="text-xs text-slate-400 mt-1 text-right">
                        {commentaire.length} caractères
                      </p>
                    </CardContent>
                  </Card>
                </>
              )}

              {/* ── Tab : Soft Skills ── */}
              {activeTab === "soft" && (
                <SoftSkillsQuestionnaire
                  scores={softScores}
                  onChange={setSoftScores}
                />
              )}

              {/* ── Actions ── */}
              <div className="flex items-center gap-4">
                <Button
                  onClick={saveEval}
                  disabled={saving || note === 0}
                  className="bg-indigo-600 hover:bg-indigo-700 flex-1"
                >
                  {saving ? "Sauvegarde..." : "Sauvegarder l'évaluation"}
                </Button>
                {savedMsg && (
                  <span className="text-sm font-medium text-green-600">
                    {savedMsg}
                  </span>
                )}
              </div>

              {note === 0 && (
                <p className="text-xs text-slate-400 text-center">
                  Attribue au moins 1 étoile pour sauvegarder
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}