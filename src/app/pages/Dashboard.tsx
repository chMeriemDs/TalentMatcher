import { useEffect, useState } from "react";
import { TrendingUp, Users, Briefcase, Clock, Bell, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Link } from "react-router";

const API = "http://127.0.0.1:8000/api";

const PIE_COLORS: Record<string, string> = {
  GitHub:   "#4F46E5",
  LinkedIn: "#0A66C2",
  PDF:      "#10B981",
  OCR:      "#F59E0B",
  Inconnu:  "#94A3B8",
};

interface DernierCandidat {
  id: string;
  name: string;
  score: number;
  source: string;
  niveau: string;
}

interface Stats {
  total_candidats: number;
  score_moyen: number;
  par_source: Record<string, number>;
  par_niveau: Record<string, number>;
  top_competences: { poste: string; candidatures: number }[];
  derniers_candidats: DernierCandidat[];
}

export function Dashboard() {
  const [stats, setStats]       = useState<Stats | null>(null);
  const [loading, setLoading]   = useState(true);
  const [deleteTarget, setDeleteTarget]   = useState<DernierCandidat | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchStats = () => {
    const token = localStorage.getItem('access_token');
    fetch(`${API}/candidates/stats/`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchStats(); }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const token = localStorage.getItem('access_token');
    const res = await fetch(`${API}/candidates/${deleteTarget.id}/delete/`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setDeleteLoading(false);
    if (res.ok) {
      setStats(prev => prev ? {
        ...prev,
        total_candidats: prev.total_candidats - 1,
        derniers_candidats: prev.derniers_candidats.filter(c => c.id !== deleteTarget.id)
      } : prev);
      setDeleteTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!stats) return null;

  const kpiData = [
    { label: "Total Candidats", value: stats.total_candidats.toString(), trend: "+GitHub", icon: Users },
    { label: "Offres Actives",  value: "—", trend: "à configurer", icon: Briefcase },
    { label: "Score Moyen",     value: `${stats.score_moyen}%`, trend: "+8%", icon: TrendingUp },
    { label: "Expérience Moy.", value: "—", trend: "GitHub", icon: Clock },
  ];

  const sourceData = Object.entries(stats.par_source).map(([name, value]) => ({
    name, value, color: PIE_COLORS[name] || '#94A3B8',
  }));

  return (
    <div className="h-screen overflow-auto">
      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Tableau de Bord</h1>
            <p className="text-sm text-slate-500 mt-1">Vue d'ensemble de votre activité de recrutement</p>
          </div>
          <button className="p-2 hover:bg-slate-100 rounded-lg relative">
            <Bell className="w-5 h-5 text-slate-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
        </div>
      </div>

      <div className="p-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          {kpiData.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">{kpi.label}</p>
                      <p className="text-3xl font-bold text-slate-900">{kpi.value}</p>
                      <div className="flex items-center gap-1 mt-2">
                        <TrendingUp className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-600">{kpi.trend}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-indigo-50 rounded-lg">
                      <Icon className="w-6 h-6 text-indigo-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Top Compétences</CardTitle>
              <p className="text-sm text-slate-500">Compétences les plus fréquentes</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats.top_competences}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="poste" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="candidatures" fill="#4F46E5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sources de candidatures</CardTitle>
              <p className="text-sm text-slate-500">Répartition totale</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={sourceData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                    {sourceData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-6 mt-4 flex-wrap">
                {sourceData.map((source) => (
                  <div key={source.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: source.color }}></div>
                    <span className="text-sm text-slate-600">{source.name}</span>
                    <span className="text-sm font-semibold text-slate-900">{source.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-3 gap-6">
          {/* Derniers candidats */}
          <div className="col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Derniers candidats ajoutés</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3">Nom</th>
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3">Niveau</th>
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3">Score</th>
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3">Source</th>
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3">Profil</th>
                        <th className="text-left text-xs font-semibold text-slate-600 pb-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.derniers_candidats.map((candidate) => (
                        <tr key={candidate.id} className="border-b border-slate-100 last:border-0 group">
                          <td className="py-3 text-sm font-medium text-slate-900">{candidate.name}</td>
                          <td className="py-3 text-sm text-slate-600">{candidate.niveau}</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600" style={{ width: `${candidate.score}%` }} />
                              </div>
                              <span className="text-sm font-semibold text-slate-900">{candidate.score}%</span>
                            </div>
                          </td>
                          <td className="py-3">
                            <Badge variant="outline" className="text-xs">{candidate.source || '—'}</Badge>
                          </td>
                          <td className="py-3">
                            <Link to={`/candidats/${candidate.id}`} className="text-xs text-indigo-600 hover:underline">
                              Voir profil
                            </Link>
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => setDeleteTarget(candidate)}
                              title="Supprimer"
                              className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 opacity-60 group-hover:opacity-100 transition-all duration-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Répartition niveaux */}
          <Card>
            <CardHeader>
              <CardTitle>Répartition par niveau</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(stats.par_niveau).map(([niveau, count]) => (
                  <div key={niveau} className="flex gap-3">
                    <div className="flex-shrink-0 w-2 h-2 bg-indigo-600 rounded-full mt-2"></div>
                    <div className="flex-1 flex justify-between">
                      <p className="text-sm text-slate-900">{niveau}</p>
                      <Badge variant="outline" className="text-xs">{count}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal suppression */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">Supprimer ce candidat ?</h2>
              <p className="text-sm text-slate-500 mb-6">
                <strong>{deleteTarget.name}</strong> sera définitivement supprimé de MongoDB.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={deleteLoading}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {deleteLoading ? "Suppression..." : "Confirmer"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}