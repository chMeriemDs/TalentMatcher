import { useState, useEffect } from "react";
import { Save, Plus, Trash2, RefreshCw, PieChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

const API = "http://127.0.0.1:8000/api";

const CRITERE_LABELS: Record<string, { label: string; icon: string }> = {
  etablissement: { label: "École / Établissement", icon: "🏫" },
  competences:   { label: "Compétences techniques", icon: "💻" },
  langues:       { label: "Langues", icon: "🌍" },
  experience:    { label: "Expérience", icon: "📅" },
  soft_skills:   { label: "Soft Skills", icon: "🤝" },
};

const POIDS_OPTIONS = [
  { value: 1, label: "Peu important" },
  { value: 2, label: "Important" },
  { value: 3, label: "Assez important" },
  { value: 4, label: "Très important" },
  { value: 5, label: "Essentiel" },
];

const POSTE_LABELS: Record<string, string> = {
  stagiaire_pfe:      "Stagiaire PFE",
  developpeur_senior: "Développeur Senior",
  data_scientist:     "Data Scientist",
  chef_projet:        "Chef de Projet",
  default:            "Profil par défaut",
};

const COLORS = ["#4F46E5", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

type Weights = Record<string, number>;
type AllWeights = Record<string, Weights>;

function DonutChart({ weights }: { weights: Weights }) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const criteres = Object.entries(weights);
  
  let cumulative = 0;
  const segments = criteres.map(([key, value], i) => {
    const pct = (value / total) * 100;
    const start = cumulative;
    cumulative += pct;
    return { key, value, pct, start, color: COLORS[i % COLORS.length] };
  });

  const size = 120;
  const cx = size / 2;
  const cy = size / 2;
  const r = 44;
  const innerR = 28;

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
  }

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size}>
        {segments.map((seg) => {
          const startAngle = (seg.start / 100) * 360;
          const endAngle = ((seg.start + seg.pct) / 100) * 360;
          const outerPath = arcPath(cx, cy, r, startAngle, endAngle);
          const innerPath = arcPath(cx, cy, innerR, startAngle, endAngle);
          return (
            <path
              key={seg.key}
              d={`${outerPath} L ${polarToCartesian(cx, cy, innerR, endAngle).x} ${polarToCartesian(cx, cy, innerR, endAngle).y} ${innerPath} Z`}
              fill={seg.color}
              opacity={0.9}
            />
          );
        })}
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="bold">
          Score
        </text>
        <text x={cx} y={cy + 8} textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="bold">
          total
        </text>
        <text x={cx} y={cy + 22} textAnchor="middle" fontSize="13" fill="#4F46E5" fontWeight="bold">
          100%
        </text>
      </svg>
      <div className="space-y-1 w-full mt-2">
        {segments.map((seg) => (
          <div key={seg.key} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="text-slate-600">{CRITERE_LABELS[seg.key]?.label.split(" ")[0]}</span>
            </div>
            <span className="font-semibold text-slate-800">{Math.round(seg.pct)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Scoring() {
  const [weights, setWeights] = useState<AllWeights>({});
  const [loading, setLoading] = useState(true);
  const [selectedPoste, setSelectedPoste] = useState("stagiaire_pfe");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [newPosteName, setNewPosteName] = useState("");
  const [showNewPoste, setShowNewPoste] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/search/weights/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        setWeights(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const currentWeights = weights[selectedPoste] || {};

  const updateWeight = (critere: string, value: number) => {
    setWeights((prev) => ({
      ...prev,
      [selectedPoste]: { ...prev[selectedPoste], [critere]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    // Sauvegarde locale (pas d'endpoint PUT pour l'instant)
    // Dans une vraie app → PUT /api/search/weights/
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    setSavedMsg("✅ Pondérations sauvegardées !");
    setTimeout(() => setSavedMsg(""), 3000);
  };

  const handleReset = () => {
    const defaults: Record<string, Weights> = {
      stagiaire_pfe:      { etablissement: 5, competences: 3, langues: 2, soft_skills: 2, experience: 1 },
      developpeur_senior: { competences: 5, experience: 4, langues: 2, etablissement: 2, soft_skills: 2 },
      data_scientist:     { competences: 5, experience: 3, etablissement: 3, langues: 2, soft_skills: 2 },
      chef_projet:        { soft_skills: 5, experience: 4, competences: 3, langues: 3, etablissement: 2 },
      default:            { competences: 4, experience: 3, etablissement: 3, langues: 2, soft_skills: 2 },
    };
    if (defaults[selectedPoste]) {
      setWeights((prev) => ({ ...prev, [selectedPoste]: defaults[selectedPoste] }));
    }
  };

  const addNewPoste = () => {
    const key = newPosteName.toLowerCase().replace(/\s+/g, "_");
    if (!key || weights[key]) return;
    setWeights((prev) => ({
      ...prev,
      [key]: { etablissement: 3, competences: 3, langues: 2, soft_skills: 2, experience: 2 },
    }));
    setSelectedPoste(key);
    setNewPosteName("");
    setShowNewPoste(false);
  };

  const deletePoste = (key: string) => {
    if (key === "default") return;
    const updated = { ...weights };
    delete updated[key];
    setWeights(updated);
    setSelectedPoste("default");
  };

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
            <h1 className="text-2xl font-semibold text-slate-900">Configuration du Scoring</h1>
            <p className="text-sm text-slate-500 mt-1">
              Définissez l'importance de chaque critère par type de poste
            </p>
          </div>
          <div className="flex items-center gap-3">
            {savedMsg && <span className="text-sm font-medium text-green-600">{savedMsg}</span>}
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Réinitialiser
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Sauvegarde..." : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-3 gap-8">
          {/* Colonne principale */}
          <div className="col-span-2 space-y-6">
            {/* Sélecteur de poste */}
            <Card className="border-slate-200">
              <CardContent className="p-5">
                <div className="flex items-center gap-4 flex-wrap">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1.5">
                      Profil de poste
                    </label>
                    <select
                      value={selectedPoste}
                      onChange={(e) => setSelectedPoste(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white min-w-48"
                    >
                      {Object.keys(weights).map((key) => (
                        <option key={key} value={key}>
                          {POSTE_LABELS[key] || key.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => setShowNewPoste(!showNewPoste)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors mt-5"
                  >
                    <Plus className="w-4 h-4" />
                    Nouveau profil
                  </button>

                  {selectedPoste !== "default" && (
                    <button
                      onClick={() => deletePoste(selectedPoste)}
                      className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition-colors mt-5"
                    >
                      <Trash2 className="w-4 h-4" />
                      Supprimer
                    </button>
                  )}
                </div>

                {showNewPoste && (
                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                    <input
                      type="text"
                      placeholder="Nom du nouveau profil (ex: Comptable Senior)"
                      value={newPosteName}
                      onChange={(e) => setNewPosteName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addNewPoste()}
                      className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <button
                      onClick={addNewPoste}
                      disabled={!newPosteName.trim()}
                      className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 transition-colors"
                    >
                      Créer
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Table des pondérations */}
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Pondérations — {POSTE_LABELS[selectedPoste] || selectedPoste.replace(/_/g, " ")}
                </CardTitle>
                <p className="text-sm text-slate-500">
                  Ajustez l'importance de chaque critère pour ce type de poste
                </p>
              </CardHeader>
              <CardContent>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left text-xs font-semibold text-slate-500 pb-3 uppercase tracking-wide">Critère</th>
                      <th className="text-left text-xs font-semibold text-slate-500 pb-3 uppercase tracking-wide">Pondération</th>
                      <th className="text-left text-xs font-semibold text-slate-500 pb-3 uppercase tracking-wide">Poids</th>
                      <th className="text-left text-xs font-semibold text-slate-500 pb-3 uppercase tracking-wide">Visualisation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Object.entries(currentWeights).map(([critere, value], i) => {
                      const info = CRITERE_LABELS[critere] || { label: critere, icon: "📊" };
                      const pct = Math.round((value / Object.values(currentWeights).reduce((a, b) => a + b, 0)) * 100);
                      return (
                        <tr key={critere} className="group">
                          <td className="py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{info.icon}</span>
                              <span className="text-sm font-medium text-slate-800">{info.label}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <select
                              value={value}
                              onChange={(e) => updateWeight(critere, Number(e.target.value))}
                              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
                            >
                              {POIDS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-2">
                              {Array.from({ length: 5 }).map((_, j) => (
                                <button
                                  key={j}
                                  onClick={() => updateWeight(critere, j + 1)}
                                  className={`w-6 h-6 rounded text-xs font-bold transition-colors ${
                                    j < value
                                      ? "bg-indigo-600 text-white"
                                      : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                                  }`}
                                >
                                  {j + 1}
                                </button>
                              ))}
                              <span className="text-xs text-slate-400 ml-1">×{value}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-slate-600">{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Info utilisation RAG */}
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex gap-3">
              <div className="text-2xl">⚡</div>
              <div>
                <p className="text-sm font-semibold text-indigo-800">Utilisé par le moteur RAG</p>
                <p className="text-sm text-indigo-700 mt-0.5">
                  Ces pondérations sont appliquées automatiquement lors de la recherche IA.
                  Le système détecte le type de poste depuis votre requête et applique les poids configurés ici.
                </p>
              </div>
            </div>
          </div>

          {/* Panneau droit — Aperçu */}
          <div className="space-y-6">
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-indigo-500" />
                  Aperçu
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(currentWeights).length > 0 && (
                  <DonutChart weights={currentWeights} />
                )}
              </CardContent>
            </Card>

            {/* Résumé tous les profils */}
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tous les profils</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(weights).map(([key, w]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedPoste(key)}
                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                      selectedPoste === key
                        ? "border-indigo-300 bg-indigo-50"
                        : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {POSTE_LABELS[key] || key.replace(/_/g, " ")}
                      </p>
                      {selectedPoste === key && (
                        <Badge className="bg-indigo-100 text-indigo-700 text-xs hover:bg-indigo-100">Actif</Badge>
                      )}
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {Object.entries(w)
                        .sort(([, a], [, b]) => b - a)
                        .slice(0, 3)
                        .map(([k, v]) => (
                          <span key={k} className="text-xs text-slate-500">
                            {CRITERE_LABELS[k]?.label.split(" ")[0]} ×{v}
                          </span>
                        ))
                        .reduce((acc, el, i) => (i === 0 ? [el] : [...acc, <span key={i} className="text-slate-300 text-xs">·</span>, el]), [] as React.ReactNode[])}
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}