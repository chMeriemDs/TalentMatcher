import { useEffect, useState, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import { FileDown, TrendingUp, Users, Award, Globe, Loader2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

const API = "http://127.0.0.1:8000/api";

const PIE_COLORS: Record<string, string> = {
  GitHub:   "#4F46E5",
  LinkedIn: "#0A66C2",
  PDF:      "#10B981",
  OCR:      "#F59E0B",
  Inconnu:  "#94A3B8",
};

const NIVEAU_COLORS: Record<string, string> = {
  Doctorat:     "#7C3AED",
  Master:       "#4F46E5",
  Ingénieur:    "#0EA5E9",
  Licence:      "#10B981",
  Baccalauréat: "#F59E0B",
  Inconnu:      "#94A3B8",
};

interface Stats {
  total_candidats: number;
  score_moyen: number;
  par_source: Record<string, number>;
  par_niveau: Record<string, number>;
  top_competences: { poste: string; candidatures: number }[];
  derniers_candidats: {
    id: string;
    name: string;
    score: number;
    source: string;
    niveau: string;
  }[];
}

export function Reports() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const today = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit", month: "long", year: "numeric",
  });

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/candidates/stats/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      // Utilise l'API native du navigateur window.print avec un style dédié
      const printContents = reportRef.current.innerHTML;
      const printWindow = window.open("", "_blank");
      if (!printWindow) return;

      printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="fr">
        <head>
          <meta charset="UTF-8" />
          <title>Rapport TalentMatcher — ${today}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #1e293b; }
            .report-wrapper { padding: 32px; max-width: 1100px; margin: 0 auto; }
            .report-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #4F46E5; padding-bottom: 20px; margin-bottom: 32px; }
            .report-title { font-size: 28px; font-weight: 700; color: #1e293b; }
            .report-subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
            .report-date { font-size: 13px; color: #64748b; text-align: right; }
            .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
            .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
            .kpi-label { font-size: 12px; color: #64748b; margin-bottom: 6px; }
            .kpi-value { font-size: 26px; font-weight: 700; color: #1e293b; }
            .kpi-accent { display: inline-block; margin-top: 4px; font-size: 11px; color: #4F46E5; font-weight: 600; }
            .section-title { font-size: 16px; font-weight: 600; color: #1e293b; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
            .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
            .chart-box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; background: #fff; }
            .niveau-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
            .niveau-bar-bg { height: 8px; background: #e2e8f0; border-radius: 4px; margin-top: 6px; }
            .niveau-bar { height: 8px; border-radius: 4px; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; font-size: 11px; font-weight: 600; color: #64748b; padding: 0 0 10px; border-bottom: 1px solid #e2e8f0; }
            td { padding: 10px 0; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
            .badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; border: 1px solid #e2e8f0; color: #475569; }
            .score-bar-bg { width: 60px; height: 6px; background: #e2e8f0; border-radius: 3px; display: inline-block; vertical-align: middle; margin-right: 6px; }
            .score-bar { height: 6px; background: #4F46E5; border-radius: 3px; }
            .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
            .comp-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
            .comp-name { font-size: 13px; width: 120px; flex-shrink: 0; }
            .comp-bar-bg { flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; }
            .comp-bar { height: 8px; background: #4F46E5; border-radius: 4px; }
            .comp-count { font-size: 12px; color: #64748b; width: 30px; text-align: right; }
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="report-wrapper">
            <div class="report-header">
              <div>
                <div class="report-title">📊 Rapport de Recrutement</div>
                <div class="report-subtitle">TalentMatcher — Analyse complète des candidats</div>
              </div>
              <div class="report-date">
                Généré le ${today}<br/>
                <strong>${stats?.total_candidats ?? 0} candidats</strong> analysés
              </div>
            </div>

            <!-- KPIs -->
            <div class="kpi-grid">
              <div class="kpi-card">
                <div class="kpi-label">Total Candidats</div>
                <div class="kpi-value">${stats?.total_candidats ?? 0}</div>
                <span class="kpi-accent">Base complète</span>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">Score Moyen</div>
                <div class="kpi-value">${stats?.score_moyen ?? 0}%</div>
                <span class="kpi-accent">Sur 100 points</span>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">Sources actives</div>
                <div class="kpi-value">${Object.keys(stats?.par_source ?? {}).length}</div>
                <span class="kpi-accent">Canaux d'import</span>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">Niveaux distincts</div>
                <div class="kpi-value">${Object.keys(stats?.par_niveau ?? {}).length}</div>
                <span class="kpi-accent">Formations représentées</span>
              </div>
            </div>

            <!-- Compétences -->
            <div class="chart-box" style="margin-bottom:24px">
              <div class="section-title">Top Compétences</div>
              ${(stats?.top_competences ?? []).map((c) => {
                const max = Math.max(...(stats?.top_competences ?? []).map(x => x.candidatures), 1);
                const pct = Math.round((c.candidatures / max) * 100);
                return `
                  <div class="comp-row">
                    <div class="comp-name">${c.poste}</div>
                    <div class="comp-bar-bg"><div class="comp-bar" style="width:${pct}%"></div></div>
                    <div class="comp-count">${c.candidatures}</div>
                  </div>`;
              }).join("")}
            </div>

            <!-- Niveau + Sources -->
            <div class="charts-grid">
              <div class="chart-box">
                <div class="section-title">Répartition par Niveau</div>
                ${Object.entries(stats?.par_niveau ?? {}).map(([niveau, count]) => {
                  const total = Object.values(stats?.par_niveau ?? {}).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const color = NIVEAU_COLORS[niveau] || "#94A3B8";
                  return `
                    <div class="niveau-row">
                      <span style="font-size:13px">${niveau}</span>
                      <span style="font-size:13px;font-weight:600">${count} <span style="color:#94a3b8;font-weight:400">(${pct}%)</span></span>
                    </div>
                    <div class="niveau-bar-bg"><div class="niveau-bar" style="width:${pct}%;background:${color}"></div></div>`;
                }).join("")}
              </div>
              <div class="chart-box">
                <div class="section-title">Sources de Candidatures</div>
                ${Object.entries(stats?.par_source ?? {}).map(([source, count]) => {
                  const total = Object.values(stats?.par_source ?? {}).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const color = PIE_COLORS[source] || "#94A3B8";
                  return `
                    <div class="niveau-row">
                      <span style="font-size:13px;display:flex;align-items:center;gap:8px">
                        <span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block"></span>
                        ${source}
                      </span>
                      <span style="font-size:13px;font-weight:600">${count} <span style="color:#94a3b8;font-weight:400">(${pct}%)</span></span>
                    </div>
                    <div class="niveau-bar-bg"><div class="niveau-bar" style="width:${pct}%;background:${color}"></div></div>`;
                }).join("")}
              </div>
            </div>

            <!-- Tableau candidats -->
            <div class="chart-box" style="margin-bottom:24px">
              <div class="section-title">Derniers Candidats Ajoutés</div>
              <table>
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Niveau</th>
                    <th>Score</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  ${(stats?.derniers_candidats ?? []).map((c) => `
                    <tr>
                      <td><strong>${c.name}</strong></td>
                      <td>${c.niveau}</td>
                      <td>
                        <div class="score-bar-bg"><div class="score-bar" style="width:${c.score}%"></div></div>
                        <span style="font-weight:600">${c.score}%</span>
                      </td>
                      <td><span class="badge">${c.source || "—"}</span></td>
                    </tr>`).join("")}
                </tbody>
              </table>
            </div>

            <div class="footer">
              <span>TalentMatcher © ${new Date().getFullYear()} — Rapport confidentiel</span>
              <span>Généré le ${today}</span>
            </div>
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 800);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) return (
    <div className="h-screen flex items-center justify-center text-slate-500">
      Impossible de charger les données.
    </div>
  );

  const sourceData = Object.entries(stats.par_source).map(([name, value]) => ({
    name, value, color: PIE_COLORS[name] || "#94A3B8",
  }));

  const niveauData = Object.entries(stats.par_niveau).map(([name, value]) => ({
    name, value, color: NIVEAU_COLORS[name] || "#94A3B8",
  }));

  const totalNiveau = niveauData.reduce((a, b) => a + b.value, 0);
  const totalSource = sourceData.reduce((a, b) => a + b.value, 0);
  const maxComp = Math.max(...stats.top_competences.map((c) => c.candidatures), 1);

  return (
    <div className="h-screen overflow-auto bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Rapports</h1>
            <p className="text-sm text-slate-500 mt-1">
              Analyse complète · Généré le {today}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Actualiser
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {exporting
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Génération...</>
                : <><FileDown className="w-4 h-4" /> Exporter PDF</>
              }
            </button>
          </div>
        </div>
      </div>

      <div className="p-8" ref={reportRef}>
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          {[
            { label: "Total Candidats", value: stats.total_candidats, icon: Users, color: "indigo", suffix: "" },
            { label: "Score Moyen", value: stats.score_moyen, icon: TrendingUp, color: "emerald", suffix: "%" },
            { label: "Sources Actives", value: Object.keys(stats.par_source).length, icon: Globe, color: "violet", suffix: "" },
            { label: "Niveaux Représentés", value: Object.keys(stats.par_niveau).length, icon: Award, color: "amber", suffix: "" },
          ].map(({ label, value, icon: Icon, color, suffix }) => (
            <Card key={label} className="border-slate-200">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">{label}</p>
                    <p className="text-3xl font-bold text-slate-900">{value}{suffix}</p>
                  </div>
                  <div className={`p-3 bg-${color}-50 rounded-lg`}>
                    <Icon className={`w-6 h-6 text-${color}-600`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Top Compétences bar */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base">Top Compétences</CardTitle>
              <p className="text-sm text-slate-500">Fréquence dans les CV</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats.top_competences} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="poste" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}
                  />
                  <Bar dataKey="candidatures" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Sources pie */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base">Sources de Candidatures</CardTitle>
              <p className="text-sm text-slate-500">Répartition par canal</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={sourceData} cx="50%" cy="50%" innerRadius={50} outerRadius={85}
                    paddingAngle={4} dataKey="value">
                    {sourceData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
                {sourceData.map((s) => (
                  <div key={s.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-xs text-slate-600">{s.name}</span>
                    <span className="text-xs font-semibold text-slate-800">{s.value}</span>
                    <span className="text-xs text-slate-400">({Math.round((s.value / totalSource) * 100)}%)</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          {/* Niveau bars */}
          <Card className="border-slate-200 col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Répartition par Niveau</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {niveauData.map(({ name, value, color }) => {
                  const pct = totalNiveau > 0 ? Math.round((value / totalNiveau) * 100) : 0;
                  return (
                    <div key={name}>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-slate-700">{name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">{value}</span>
                          <Badge variant="outline" className="text-xs px-1.5">{pct}%</Badge>
                        </div>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Compétences détaillées */}
          <Card className="border-slate-200 col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Détail Compétences</CardTitle>
              <p className="text-sm text-slate-500">Nombre de candidats maîtrisant chaque compétence</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                {stats.top_competences.map((c) => {
                  const pct = Math.round((c.candidatures / maxComp) * 100);
                  return (
                    <div key={c.poste} className="flex items-center gap-3">
                      <span className="text-sm text-slate-700 w-28 flex-shrink-0">{c.poste}</span>
                      <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 w-6 text-right">{c.candidatures}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tableau derniers candidats */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base">Derniers Candidats Ajoutés</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left text-xs font-semibold text-slate-500 pb-3">Nom</th>
                  <th className="text-left text-xs font-semibold text-slate-500 pb-3">Niveau</th>
                  <th className="text-left text-xs font-semibold text-slate-500 pb-3">Score</th>
                  <th className="text-left text-xs font-semibold text-slate-500 pb-3">Source</th>
                </tr>
              </thead>
              <tbody>
                {stats.derniers_candidats.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 text-sm font-medium text-slate-900">{c.name}</td>
                    <td className="py-3 text-sm text-slate-600">{c.niveau}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${c.score}%` }}
                          />
                        </div>
                        <span className="text-sm font-semibold text-slate-900">{c.score}%</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <Badge variant="outline" className="text-xs">{c.source || "—"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}