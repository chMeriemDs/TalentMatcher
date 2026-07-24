import { Upload, FileText, Camera, Github, CheckCircle, Loader2, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Progress } from "../components/ui/progress";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useNotifications, notifTemplates } from "../contexts/NotificationContext";

const API = "http://127.0.0.1:8000/api";

interface ImportRecord {
  id: string;
  name: string;
  source: string;
  status: 'loading' | 'success' | 'error';
  progress: number;
  date: string;
  candidate_id?: string;
  error?: string;
}

// Lit toujours la valeur fraîche depuis localStorage
const isNotifEnabled = () => {
  try {
    const stored = localStorage.getItem('talentmatcher_user');
    if (!stored) return false;
    return JSON.parse(stored).notif_nouveaux_candidats === true;
  } catch {
    return false;
  }
};

export function ImportCandidates() {
  const navigate = useNavigate();
  const { pushNotif } = useNotifications();

  const [githubUrl,     setGithubUrl]     = useState("");
  const [isDragging,    setIsDragging]    = useState(false);
  const [records,       setRecords]       = useState<ImportRecord[]>([]);
  const [githubLoading, setGithubLoading] = useState(false);

  const getToken = () => localStorage.getItem('access_token') || '';

  const addRecord    = (record: ImportRecord) => setRecords(prev => [record, ...prev]);
  const updateRecord = (id: string, updates: Partial<ImportRecord>) =>
    setRecords(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  const removeRecord = (id: string) => setRecords(prev => prev.filter(r => r.id !== id));

  // ── Upload PDF ──────────────────────────────────────────
  const handlePdfUpload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Veuillez sélectionner un fichier PDF');
      return;
    }
    const recordId = Date.now().toString();
    addRecord({ id: recordId, name: file.name, source: 'PDF', status: 'loading', progress: 30, date: 'À l\'instant' });

    try {
      const formData = new FormData();
      formData.append('file', file);
      updateRecord(recordId, { progress: 60 });

      const res  = await fetch(`${API}/import/pdf/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        updateRecord(recordId, { status: 'success', progress: 100, candidate_id: data.candidate?.id });
        if (isNotifEnabled()) {
          const candidateName = data.candidate?.prenom
            ? `${data.candidate.prenom} ${data.candidate.nom}`
            : file.name.replace('.pdf', '');
          pushNotif(notifTemplates.pdf(candidateName));
        }
      } else {
        updateRecord(recordId, { status: 'error', progress: 0, error: data.error || 'Erreur import PDF' });
      }
    } catch {
      updateRecord(recordId, { status: 'error', progress: 0, error: 'Erreur serveur' });
    }
  };

  // ── Upload OCR ──────────────────────────────────────────
  const handleOcrUpload = async (file: File) => {
    const recordId = Date.now().toString();
    addRecord({ id: recordId, name: file.name, source: 'OCR', status: 'loading', progress: 30, date: 'À l\'instant' });

    try {
      const formData = new FormData();
      formData.append('file', file);
      updateRecord(recordId, { progress: 60 });

      const res  = await fetch(`${API}/import/ocr/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await res.json();

      if (res.ok) {
        updateRecord(recordId, { status: 'success', progress: 100, candidate_id: data.candidate?.id });
        if (isNotifEnabled()) {
          const candidateName = data.candidate?.prenom
            ? `${data.candidate.prenom} ${data.candidate.nom}`
            : file.name;
          pushNotif(notifTemplates.ocr(candidateName));
        }
      } else {
        updateRecord(recordId, { status: 'error', progress: 0, error: data.error || 'Erreur OCR' });
      }
    } catch {
      updateRecord(recordId, { status: 'error', progress: 0, error: 'Erreur serveur' });
    }
  };

  // ── Import GitHub ───────────────────────────────────────
  const handleGithubImport = async () => {
    if (!githubUrl || !githubUrl.includes('github.com/')) {
      alert('Veuillez entrer une URL GitHub valide\nEx: https://github.com/username');
      return;
    }
    setGithubLoading(true);
    const recordId = Date.now().toString();
    addRecord({ id: recordId, name: githubUrl, source: 'GitHub', status: 'loading', progress: 30, date: 'À l\'instant' });

    try {
      updateRecord(recordId, { progress: 60 });
      const res  = await fetch(`${API}/import/github/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ url: githubUrl }),
      });
      const data = await res.json();

      if (res.ok) {
        updateRecord(recordId, { status: 'success', progress: 100, candidate_id: data.candidate?.id });
        if (isNotifEnabled()) {
          const username = githubUrl.split('github.com/')[1]?.replace(/\/$/, '') || githubUrl;
          pushNotif(notifTemplates.github(username));
        }
        setGithubUrl('');
      } else {
        updateRecord(recordId, { status: 'error', progress: 0, error: data.error || 'Erreur GitHub' });
      }
    } catch {
      updateRecord(recordId, { status: 'error', progress: 0, error: 'Erreur serveur' });
    } finally {
      setGithubLoading(false);
    }
  };

  return (
    <div className="h-screen overflow-auto bg-[#F9FAFB] dark:bg-slate-950 transition-colors duration-300">
      {/* Top Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/60 px-8 py-4 sticky top-0 z-10">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Importer des Candidats</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Collecte multi-sources : PDF, OCR, GitHub</p>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-3 gap-6 mb-8">

          {/* PDF */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2 dark:text-white">
                <FileText className="w-5 h-5 text-indigo-600" />Uploader un CV PDF
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  isDragging
                    ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950"
                    : "border-slate-300 dark:border-slate-600 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) handlePdfUpload(f); }}
              >
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Glissez-déposez un fichier PDF</p>
                <p className="text-xs text-slate-400 mb-4">ou</p>
                <input type="file" accept=".pdf" id="pdf-upload" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handlePdfUpload(f); e.target.value = ''; }} />
                <Button variant="outline" size="sm" onClick={() => document.getElementById('pdf-upload')?.click()}>
                  Parcourir les fichiers
                </Button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">Format accepté : PDF (max 10MB)</p>
            </CardContent>
          </Card>

          {/* OCR */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2 dark:text-white">
                <Camera className="w-5 h-5 text-green-600" />Scanner un CV Papier (OCR)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-8 text-center hover:border-green-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                <Camera className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Photographiez ou scannez un CV</p>
                <p className="text-xs text-slate-400 mb-4">Extraction automatique par OCR</p>
                <input type="file" accept="image/*" id="ocr-upload" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleOcrUpload(f); e.target.value = ''; }} />
                <Button variant="outline" size="sm" onClick={() => document.getElementById('ocr-upload')?.click()}>
                  Capturer une image
                </Button>
              </div>
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-950/40 rounded-lg">
                <p className="text-xs text-green-800 dark:text-green-300">
                  <strong>IA OCR :</strong> Extraction automatique des informations même sur documents papier
                </p>
              </div>
            </CardContent>
          </Card>

          {/* GitHub */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2 dark:text-white">
                <Github className="w-5 h-5 text-slate-800 dark:text-slate-200" />Scraping GitHub
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-slate-600 dark:text-slate-400 mb-2 block">URL du profil GitHub</label>
                  <Input
                    placeholder="https://github.com/username"
                    value={githubUrl}
                    onChange={e => setGithubUrl(e.target.value)}
                    className="dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
                <Button
                  className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
                  onClick={handleGithubImport}
                  disabled={githubLoading}
                >
                  {githubLoading
                    ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Scraping en cours...</>
                    : 'Lancer la collecte'
                  }
                </Button>
              </div>
              <div className="mt-4 space-y-2">
                {[
                  'Extraction des langages & compétences',
                  'Analyse des repositories',
                  'Score global calculé automatiquement',
                ].map(t => (
                  <div key={t} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <CheckCircle className="w-3 h-3 text-green-600" /><span>{t}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Historique */}
        <Card className="dark:bg-slate-900 dark:border-slate-700/60">
          <CardHeader>
            <CardTitle className="dark:text-white">Historique des imports</CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400">Suivez le traitement de vos candidats</p>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <p className="text-center text-slate-400 py-8">
                Aucun import pour le moment — uploadez un CV, une image ou un profil GitHub
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      {['Fichier / URL', 'Source', 'Statut', 'Progression', 'Date', 'Actions'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-600 dark:text-slate-400 pb-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map(record => (
                      <tr key={record.id} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            {record.source === 'PDF'    && <FileText className="w-4 h-4 text-red-500" />}
                            {record.source === 'GitHub' && <Github   className="w-4 h-4 text-slate-800 dark:text-slate-200" />}
                            {record.source === 'OCR'    && <Camera   className="w-4 h-4 text-green-500" />}
                            <span className="text-sm text-slate-900 dark:text-white max-w-xs truncate">{record.name}</span>
                          </div>
                        </td>
                        <td className="py-4">
                          <Badge variant="outline" className="text-xs dark:border-slate-600 dark:text-slate-300">
                            {record.source}
                          </Badge>
                        </td>
                        <td className="py-4">
                          {record.status === 'success' && (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                              <CheckCircle className="w-3 h-3 mr-1" />Extrait
                            </Badge>
                          )}
                          {record.status === 'loading' && (
                            <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                              <Loader2 className="w-3 h-3 mr-1 animate-spin" />En cours
                            </Badge>
                          )}
                          {record.status === 'error' && (
                            <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                              ❌ {record.error || 'Erreur'}
                            </Badge>
                          )}
                        </td>
                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            <Progress value={record.progress} className="w-24 h-2" />
                            <span className="text-xs text-slate-500 dark:text-slate-400">{record.progress}%</span>
                          </div>
                        </td>
                        <td className="py-4 text-sm text-slate-500 dark:text-slate-400">{record.date}</td>
                        <td className="py-4">
                          <div className="flex gap-2">
                            {record.status === 'success' && record.candidate_id && (
                              <Button
                                variant="outline" size="sm"
                                className="dark:border-slate-600 dark:text-slate-300"
                                onClick={() => navigate(`/app/candidats/${record.candidate_id}`)}
                              >
                                Voir le profil
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => removeRecord(record.id)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}