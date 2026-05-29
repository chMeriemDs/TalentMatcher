import { useState } from "react";
import {
  BarChart2, Play, Loader2, CheckCircle, XCircle, RefreshCw, Info
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from "recharts";

const API = "http://127.0.0.1:8000/api";

interface QueryResult {
  query: string;
  description: string;
  nb_relevant: number;
  mrr: number;
  ndcg: number;
  precision_5: number;
  recall_5: number;
  status: string;
  error?: string;
  top5: {
    rank: number;
    nom: string;
    score: number;
    pertinent: boolean;
  }[];
}

interface MetricsSummary {
  mrr: number;
  ndcg: number;
  precision_at_5: number;
  recall_at_5: number;
  k: number;
  nb_queries: number;
  nb_candidates: number;
  mrr_label: string;
  ndcg_label: string;
}

interface MetricsResult {
  summary: MetricsSummary;
  details: QueryResult[];
}

function getScoreColor(v: number) {
  if (v >= 0.8) return "text-green-600";
  if (v >= 0.6) return "text-blue-600";
  if (v >= 0.4) return "text-yellow-600";
  return "text-red-500";
}

function getLabelColor(label: string) {
  if (label === "Excellent")  return "bg-green-100 text-green-700";
  if (label === "Bon")        return "bg-blue-100 text-blue-700";
  if (label === "Acceptable") return "bg-yellow-100 text-yellow-700";
  return "bg-red-100 text-red-700";
}

export function Metrics() {
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState<MetricsResult | null>(null);
  const [error, setError]       = useState("");
  const [selected, setSelected] = useState<QueryResult | null>(null);

  const runEvaluation = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    setSelected(null);

    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API}/search/metrics/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok) {
        setResult(data);
        if (data.details?.length > 0) setSelected(data.details[0]);
      } else {
        setError(data.error || "Erreur serveur");
      }
    } catch {
      setError("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  };

  const radarData = result ? [
    { metric: "MRR",         value: Math.round(result.summary.mrr * 100) },
    { metric: "NDCG@10",     value: Math.round(result.summary.ndcg * 100) },
    { metric: "Précision@5", value: Math.round(result.summary.precision_at_5 * 100) },
    { metric: "Rappel@5",    value: Math.round(result.summary.recall_at_5 * 100) },
  ] : [];

  const barData = result?.details.filter(d => d.status === "ok").map(d => ({
    name: d.query.slice(0, 20) + "...",
    MRR:  Math.round(d.mrr * 100),
    NDCG: Math.round(d.ndcg * 100),
    P5:   Math.round(d.precision_5 * 100),
  })) || [];

  const kpiItems = result ? [
    { label: "MRR",         value: result.summary.mrr,            labelText: result.summary.mrr_label,  desc: "Mean Reciprocal Rank" },
    { label: "NDCG@10",     value: result.summary.ndcg,           labelText: result.summary.ndcg_label, desc: "Normalized DCG" },
    { label: "Précision@5", value: result.summary.precision_at_5, labelText: result.summary.ndcg_label, desc: "Top-5 pertinents" },
    { label: "Rappel@5",    value: result.summary.recall_at_5,    labelText: result.summary.ndcg_label, desc: "Couverture top-5" },
  ] : [];

  return (
    <div className="h-screen overflow-auto bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Métriques RAG</h1>
            <p className="text-sm text-slate-500 mt-1">
              Évaluation MRR · NDCG · Précision@5 · Rappel@5
            </p>
          </div>
          <button onClick={runEvaluation} disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors">
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin" />Évaluation en cours...</>
              : result
                ? <><RefreshCw className="w-4 h-4" />Relancer</>
                : <><Play className="w-4 h-4" />Lancer l'évaluation</>
            }
          </button>
        </div>
      </div>

      <div className="p-8">
        {/* État initial */}
        {!result && !loading && !error && (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <BarChart2 className="w-20 h-20 mb-4 opacity-20" />
            <p className="text-xl font-semibold text-slate-600 mb-2">Évaluation du système RAG</p>
            <p className="text-sm text-slate-500 mb-2 text-center max-w-lg">
              Lance l'évaluation pour mesurer la qualité du classement de tes candidats
              sur{" "}<strong>6 requêtes de test</strong> avec les métriques MRR et NDCG.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 max-w-2xl w-full">
              {[
                { label: "MRR",         full: "Mean Reciprocal Rank",
                  desc: "Mesure si le bon candidat apparaît en 1ère position. MRR=1.0 → toujours 1er." },
                { label: "NDCG@10",     full: "Normalized DCG",
                  desc: "Qualité globale du classement. Pénalise les bons candidats mal placés." },
                { label: "Précision@5", full: "Precision at 5",
                  desc: "Proportion de bons candidats dans les 5 premiers résultats." },
                { label: "Rappel@5",    full: "Recall at 5",
                  desc: "Proportion de bons candidats retrouvés parmi tous les pertinents." },
              ].map(m => (
                <div key={m.label} className="bg-white rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100 text-xs">{m.label}</Badge>
                    <span className="text-xs text-slate-500">{m.full}</span>
                  </div>
                  <p className="text-xs text-slate-600">{m.desc}</p>
                </div>
              ))}
            </div>

            <button onClick={runEvaluation}
              className="mt-8 flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors">
              <Play className="w-4 h-4" />Lancer l'évaluation
            </button>
          </div>
        )}

        {/* Chargement */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
            <p className="text-lg font-semibold text-slate-700 mb-2">Évaluation en cours...</p>
            <div className="space-y-1 text-sm text-slate-500 text-center">
              <p>① Construction des données de référence depuis MongoDB</p>
              <p>② Lancement du pipeline RAG sur 6 requêtes de test</p>
              <p>③ Calcul MRR, NDCG@10, Précision@5, Rappel@5</p>
              <p className="text-xs text-slate-400 mt-2">(peut prendre 1-2 minutes)</p>
            </div>
          </div>
        )}

        {/* Erreur */}
        {error && (
          <div className="flex flex-col items-center justify-center py-16">
            <XCircle className="w-12 h-12 text-red-400 mb-3" />
            <p className="text-lg font-semibold text-slate-700 mb-1">Erreur</p>
            <p className="text-sm text-red-500 mb-4">{error}</p>
            <button onClick={runEvaluation}
              className="px-4 py-2 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg">
              Réessayer
            </button>
          </div>
        )}

        {/* Résultats */}
        {result && (
          <div className="space-y-6">
            {/* KPI globaux */}
            <div className="grid grid-cols-4 gap-4">
              {kpiItems.map(m => (
                <Card key={m.label} className="border-slate-200">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{m.label}</p>
                        <p className="text-xs text-slate-400">{m.desc}</p>
                      </div>
                      <Badge className={`text-xs ${getLabelColor(m.labelText)}`}>
                        {m.labelText}
                      </Badge>
                    </div>
                    <p className={`text-4xl font-bold ${getScoreColor(m.value)}`}>
                      {Math.round(m.value * 100)}%
                    </p>
                    <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                        style={{ width: `${m.value * 100}%` }} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Info contexte */}
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex gap-3">
              <Info className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-indigo-700">
                Évaluation sur <strong>{result.summary.nb_queries} requêtes de test</strong> avec{" "}
                <strong>{result.summary.nb_candidates} candidats</strong> en base.
                Score MRR = <strong>{Math.round(result.summary.mrr * 100)}%</strong> — le bon candidat
                apparaît en moyenne à la position{" "}
                <strong>{result.summary.mrr > 0 ? Math.round(1 / result.summary.mrr) : "∞"}</strong>.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Radar chart */}
              <Card className="border-slate-200">
                <CardHeader>
                  <CardTitle className="text-base">Vue d'ensemble des métriques</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#E5E7EB" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12 }} />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Radar name="RAG" dataKey="value" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Bar chart par requête */}
              <Card className="border-slate-200">
                <CardHeader>
                  <CardTitle className="text-base">Métriques par requête</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={barData} margin={{ left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                      <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => `${v}%`} />
                      <Bar dataKey="MRR"  fill="#4F46E5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="NDCG" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="P5"   fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Détail par requête */}
            <div className="grid grid-cols-3 gap-6">
              {/* Liste requêtes */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Requêtes de test</h3>
                {result.details.map((d, i) => (
                  <button key={i} onClick={() => setSelected(d)}
                    className={`w-full p-3 rounded-xl border text-left transition-colors ${
                      selected?.query === d.query
                        ? "border-indigo-300 bg-indigo-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-slate-800 line-clamp-2">{d.query}</p>
                      {d.status === "ok"
                        ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                        : <XCircle     className="w-4 h-4 text-red-400 flex-shrink-0" />
                      }
                    </div>
                    {d.status === "ok" && (
                      <div className="flex gap-3 mt-2">
                        <span className={`text-xs font-bold ${getScoreColor(d.mrr)}`}>
                          MRR {Math.round(d.mrr * 100)}%
                        </span>
                        <span className={`text-xs font-bold ${getScoreColor(d.ndcg)}`}>
                          NDCG {Math.round(d.ndcg * 100)}%
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Détail requête sélectionnée */}
              {selected && selected.status === "ok" && (
                <div className="col-span-2 space-y-4">
                  <Card className="border-slate-200">
                    <CardHeader className="py-4 px-5 border-b border-slate-100">
                      <CardTitle className="text-sm">{selected.query}</CardTitle>
                      <p className="text-xs text-slate-500 mt-0.5">{selected.description}</p>
                    </CardHeader>
                    <CardContent className="p-5">
                      {/* Métriques de la requête */}
                      <div className="grid grid-cols-4 gap-3 mb-5">
                        {[
                          { label: "MRR",         value: selected.mrr },
                          { label: "NDCG@10",     value: selected.ndcg },
                          { label: "Précision@5", value: selected.precision_5 },
                          { label: "Rappel@5",    value: selected.recall_5 },
                        ].map(m => (
                          <div key={m.label} className="bg-slate-50 rounded-lg p-3 text-center">
                            <p className="text-xs text-slate-500 mb-1">{m.label}</p>
                            <p className={`text-2xl font-bold ${getScoreColor(m.value)}`}>
                              {Math.round(m.value * 100)}%
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Top 5 résultats */}
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                        Top 5 résultats RAG
                      </h4>
                      <div className="space-y-2">
                        {selected.top5.map(r => (
                          <div key={r.rank}
                            className={`flex items-center gap-3 p-3 rounded-lg border ${
                              r.pertinent
                                ? "border-green-200 bg-green-50"
                                : "border-slate-100 bg-white"
                            }`}>
                            <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-sm font-bold flex items-center justify-center flex-shrink-0">
                              {r.rank}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium text-slate-900">{r.nom}</p>
                              <p className="text-xs text-slate-500">Score RAG : {r.score}%</p>
                            </div>
                            {r.pertinent
                              ? <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" />Pertinent
                                </Badge>
                              : <Badge variant="outline" className="text-xs text-slate-400">
                                  Non pertinent
                                </Badge>
                            }
                          </div>
                        ))}
                      </div>

                      <p className="text-xs text-slate-400 mt-3">
                        {selected.nb_relevant} candidat{selected.nb_relevant > 1 ? "s" : ""} pertinent{selected.nb_relevant > 1 ? "s" : ""} attendu{selected.nb_relevant > 1 ? "s" : ""} pour cette requête
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {selected && selected.status === "error" && (
                <div className="col-span-2 flex items-center justify-center py-12 text-slate-400">
                  <XCircle className="w-8 h-8 mr-2 text-red-400" />
                  <p className="text-sm">{selected.error}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}