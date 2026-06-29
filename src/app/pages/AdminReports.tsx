// src/app/pages/AdminReports.tsx
import { useState } from "react";
import { FileDown, Users, Briefcase, UserCheck, Loader2 } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";

const BASE = "http://127.0.0.1:8000/api/auth";

interface ExportItem {
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
  csvUrl: string;
  pdfUrl: string;
}

const EXPORTS: ExportItem[] = [
  {
    label: "Candidats",
    description: "Tous les profils candidats avec scores, compétences et statuts.",
    icon: Users,
    color: "bg-indigo-50 text-indigo-600",
    csvUrl: `${BASE}/export/candidates/csv/`,
    pdfUrl: `${BASE}/export/candidates/pdf/`,
  },
  {
    label: "Offres d'emploi",
    description: "Toutes les offres publiées avec départements et compétences requises.",
    icon: Briefcase,
    color: "bg-violet-50 text-violet-600",
    csvUrl: `${BASE}/export/jobs/csv/`,
    pdfUrl: `${BASE}/export/jobs/pdf/`,
  },
  {
    label: "Recruteurs",
    description: "Tous les comptes recruteurs enregistrés sur la plateforme.",
    icon: UserCheck,
    color: "bg-slate-100 text-slate-600",
    csvUrl: `${BASE}/export/users/csv/`,
    pdfUrl: `${BASE}/export/users/pdf/`,
  },
];

export function AdminReports() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleDownload = async (url: string, filename: string, key: string) => {
    setLoading(key);
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      alert("Erreur lors du téléchargement. Vérifiez que le serveur est accessible.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="h-screen overflow-auto">

      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Rapports & Exports</h1>
          <p className="text-sm text-slate-500 mt-1">
            Téléchargez les données de la plateforme en CSV ou PDF
          </p>
        </div>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-1 gap-6 max-w-3xl">
          {EXPORTS.map((item) => {
            const Icon = item.icon;
            const csvKey = `${item.label}-csv`;
            const pdfKey = `${item.label}-pdf`;

            return (
              <Card key={item.label} className="border-0 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">

                    {/* Icône */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${item.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>

                    {/* Texte */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 mb-1">{item.label}</h3>
                      <p className="text-sm text-slate-500">{item.description}</p>
                    </div>

                    {/* Boutons */}
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleDownload(item.csvUrl, `${item.label.toLowerCase()}.csv`, csvKey)}
                        disabled={loading !== null}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors"
                      >
                        {loading === csvKey
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <FileDown className="w-4 h-4" />
                        }
                        CSV
                      </button>
                      <button
                        onClick={() => handleDownload(item.pdfUrl, `${item.label.toLowerCase()}.pdf`, pdfKey)}
                        disabled={loading !== null}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
                      >
                        {loading === pdfKey
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <FileDown className="w-4 h-4" />
                        }
                        PDF
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}