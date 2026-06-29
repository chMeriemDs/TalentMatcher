// src/app/pages/AdminDashboard.tsx
import { useState, useEffect } from "react";
import {
  Users, Briefcase, UserCheck, Clock, XCircle,
  BarChart2, TrendingUp, Star
} from "lucide-react";
import { Card, CardContent } from "../components/ui/card";
import api from "../../api/axios";

interface Stats {
  recruteurs: { total: number };
  candidats: {
    total: number;
    selectionnes: number;
    en_attente: number;
    rejetes: number;
    score_moyen: number;
    par_source: Record<string, number>;
    top_competences: { nom: string; count: number }[];
  };
  offres: {
    total: number;
    actives: number;
    closes: number;
    par_departement: Record<string, number>;
  };
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  sub?: string;
  color: string;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500 mb-1">{label}</p>
            <p className="text-3xl font-bold text-slate-900">{value}</p>
            {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BarRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-600 w-28 truncate flex-shrink-0">{label}</span>
      <div className="flex-1 bg-slate-100 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm font-medium text-slate-700 w-8 text-right">{count}</span>
    </div>
  );
}

export function AdminDashboard() {
  const [stats, setStats]   = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(false);

  useEffect(() => {
    api.get('/auth/admin/stats/')
      .then(res => setStats(res.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p className="text-lg">Impossible de charger les statistiques.</p>
        <p className="text-sm mt-1">Vérifiez que le serveur Django est accessible.</p>
      </div>
    );
  }

  const { recruteurs, candidats, offres } = stats;
  const tauxSelection = candidats.total > 0
    ? Math.round((candidats.selectionnes / candidats.total) * 100)
    : 0;

  return (
    <div className="h-screen overflow-auto">

      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard Admin</h1>
          <p className="text-sm text-slate-500 mt-1">Vue globale de la plateforme TalentMatcher</p>
        </div>
      </div>

      <div className="p-8 space-y-8">

        {/* KPI cards */}
        <div className="grid grid-cols-4 gap-5">
          <StatCard
            icon={Users}
            label="Recruteurs actifs"
            value={recruteurs.total}
            color="bg-indigo-50 text-indigo-600"
          />
          <StatCard
            icon={UserCheck}
            label="Candidats total"
            value={candidats.total}
            sub={`${tauxSelection}% sélectionnés`}
            color="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            icon={Briefcase}
            label="Offres d'emploi"
            value={offres.total}
            sub={`${offres.actives} actives`}
            color="bg-violet-50 text-violet-600"
          />
          <StatCard
            icon={Star}
            label="Score moyen"
            value={`${candidats.score_moyen} / 100`}
            color="bg-amber-50 text-amber-600"
          />
        </div>

        {/* Ligne 2 : statuts candidats + sources */}
        <div className="grid grid-cols-2 gap-6">

          {/* Statuts candidats */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="w-5 h-5 text-slate-400" />
                <h2 className="font-semibold text-slate-800">Statuts des candidats</h2>
              </div>
              <div className="space-y-4">
                <BarRow
                  label="Sélectionnés"
                  count={candidats.selectionnes}
                  total={candidats.total}
                  color="bg-emerald-500"
                />
                <BarRow
                  label="En attente"
                  count={candidats.en_attente}
                  total={candidats.total}
                  color="bg-amber-400"
                />
                <BarRow
                  label="Rejetés"
                  count={candidats.rejetes}
                  total={candidats.total}
                  color="bg-red-400"
                />
              </div>
              {/* Résumé chiffré */}
              <div className="flex gap-4 mt-6 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-slate-600">
                    <strong>{candidats.selectionnes}</strong> sélectionnés
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span className="text-sm text-slate-600">
                    <strong>{candidats.en_attente}</strong> en attente
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-slate-600">
                    <strong>{candidats.rejetes}</strong> rejetés
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sources */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <BarChart2 className="w-5 h-5 text-slate-400" />
                <h2 className="font-semibold text-slate-800">Candidats par source</h2>
              </div>
              <div className="space-y-4">
                {Object.entries(candidats.par_source)
                  .sort((a, b) => b[1] - a[1])
                  .map(([source, count]) => (
                    <BarRow
                      key={source}
                      label={source}
                      count={count}
                      total={candidats.total}
                      color="bg-indigo-500"
                    />
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ligne 3 : top compétences + offres par département */}
        <div className="grid grid-cols-2 gap-6">

          {/* Top compétences */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <Star className="w-5 h-5 text-slate-400" />
                <h2 className="font-semibold text-slate-800">Top 5 compétences</h2>
              </div>
              {candidats.top_competences.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">Aucune donnée</p>
              ) : (
                <div className="space-y-4">
                  {candidats.top_competences.map(({ nom, count }) => (
                    <BarRow
                      key={nom}
                      label={nom}
                      count={count}
                      total={candidats.top_competences[0].count}
                      color="bg-violet-500"
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Offres par département */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <Briefcase className="w-5 h-5 text-slate-400" />
                <h2 className="font-semibold text-slate-800">Offres par département</h2>
              </div>

              {/* Statut offres */}
              <div className="flex gap-4 mb-5">
                <div className="flex-1 bg-emerald-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-600">{offres.actives}</p>
                  <p className="text-xs text-emerald-700 mt-0.5">Actives</p>
                </div>
                <div className="flex-1 bg-slate-100 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-slate-500">{offres.closes}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Clôturées</p>
                </div>
              </div>

              {Object.keys(offres.par_departement).length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">Aucune donnée</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(offres.par_departement)
                    .sort((a, b) => b[1] - a[1])
                    .map(([dept, count]) => (
                      <BarRow
                        key={dept}
                        label={dept}
                        count={count}
                        total={offres.total}
                        color="bg-violet-400"
                      />
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}