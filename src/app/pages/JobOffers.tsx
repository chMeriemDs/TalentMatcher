import { useState, useEffect } from "react";
import {
  Plus, Users, Calendar, Trash2, Edit2, X, Check,
  Search, Briefcase, Zap, ChevronRight, Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Link } from "react-router";

const API = "http://127.0.0.1:8000/api";

const NIVEAUX = ["Inconnu", "Baccalauréat", "Licence", "Ingénieur", "Master", "Doctorat"];
const POIDS_OPTIONS = [
  { value: 1, label: "Peu important" },
  { value: 2, label: "Important" },
  { value: 3, label: "Assez important" },
  { value: 4, label: "Très important" },
  { value: 5, label: "Essentiel" },
];

interface JobOffer {
  id: string;
  titre: string;
  departement: string;
  description: string;
  competences: string[];
  niveau: string;
  experience_min: number;
  statut: string;
  created_at: string;
  poids_ecole: number;
  poids_competences: number;
  poids_langues: number;
  poids_soft_skills: number;
  poids_experience: number;
}

interface MatchCandidat {
  id: string;
  prenom: string;
  nom: string;
  niveau: string;
  etablissement: string;
  score_match: number;
  raison: string;
  competences: string[];
}

const EMPTY_FORM = {
  titre: "", departement: "", description: "",
  competences: [] as string[], niveau: "Inconnu", experience_min: 0,
  poids_ecole: 3, poids_competences: 4, poids_langues: 2,
  poids_soft_skills: 2, poids_experience: 2,
};

function getMatchColor(score: number) {
  if (score >= 75) return "text-green-600 bg-green-50";
  if (score >= 50) return "text-yellow-600 bg-yellow-50";
  return "text-red-600 bg-red-50";
}

export function JobOffers() {
  const [jobs, setJobs]               = useState<JobOffer[]>([]);
  const [loading, setLoading]         = useState(true);
  const [selected, setSelected]       = useState<JobOffer | null>(null);
  const [showForm, setShowForm]       = useState(false);
  const [editMode, setEditMode]       = useState(false);
  const [form, setForm]               = useState({ ...EMPTY_FORM });
  const [compInput, setCompInput]     = useState("");
  const [saving, setSaving]           = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JobOffer | null>(null);
  const [matching, setMatching]       = useState(false);
  const [matchResults, setMatchResults] = useState<MatchCandidat[]>([]);
  const [savedMsg, setSavedMsg]       = useState("");

  const token = () => localStorage.getItem("access_token") || "";

  // Charger les offres
  useEffect(() => {
    fetch(`${API}/jobs/`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json())
      .then(data => { setJobs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setEditMode(false);
    setShowForm(true);
    setSelected(null);
    setMatchResults([]);
  };

  const openEdit = (job: JobOffer) => {
    setForm({
      titre: job.titre, departement: job.departement,
      description: job.description, competences: [...job.competences],
      niveau: job.niveau, experience_min: job.experience_min,
      poids_ecole: job.poids_ecole, poids_competences: job.poids_competences,
      poids_langues: job.poids_langues, poids_soft_skills: job.poids_soft_skills,
      poids_experience: job.poids_experience,
    });
    setEditMode(true);
    setShowForm(true);
    setMatchResults([]);
  };

  const addCompetence = () => {
    const c = compInput.trim();
    if (c && !form.competences.includes(c)) {
      setForm(f => ({ ...f, competences: [...f.competences, c] }));
    }
    setCompInput("");
  };

  const removeCompetence = (c: string) => {
    setForm(f => ({ ...f, competences: f.competences.filter(x => x !== c) }));
  };

  const handleSave = async () => {
    if (!form.titre.trim()) return;
    setSaving(true);
    const url    = editMode && selected ? `${API}/jobs/${selected.id}/update/` : `${API}/jobs/create/`;
    const method = editMode ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      if (editMode) {
        setJobs(prev => prev.map(j => j.id === data.id ? data : j));
        setSelected(data);
      } else {
        setJobs(prev => [data, ...prev]);
        setSelected(data);
      }
      setShowForm(false);
      setSavedMsg("✅ Offre sauvegardée !");
      setTimeout(() => setSavedMsg(""), 3000);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`${API}/jobs/${deleteTarget.id}/delete/`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token()}` },
    });
    if (res.ok) {
      setJobs(prev => prev.filter(j => j.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
    }
  };

  const handleToggleStatut = async (job: JobOffer) => {
    const newStatut = job.statut === "Active" ? "Clôturée" : "Active";
    const res = await fetch(`${API}/jobs/${job.id}/update/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ statut: newStatut }),
    });
    if (res.ok) {
      const updated = await res.json();
      setJobs(prev => prev.map(j => j.id === updated.id ? updated : j));
      if (selected?.id === updated.id) setSelected(updated);
    }
  };

  const handleMatch = async (job: JobOffer) => {
    setMatching(true);
    setMatchResults([]);
    const res = await fetch(`${API}/jobs/${job.id}/match/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token()}` },
    });
    const data = await res.json();
    setMatching(false);
    if (res.ok) setMatchResults(data.resultats?.slice(0, 8) || []);
  };

  if (loading) return (
    <div className="h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="h-screen overflow-auto bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Offres d'emploi</h1>
            <p className="text-sm text-slate-500 mt-1">
              {jobs.length} offre{jobs.length > 1 ? "s" : ""} · {jobs.filter(j => j.statut === "Active").length} active{jobs.filter(j => j.statut === "Active").length > 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {savedMsg && <span className="text-sm font-medium text-green-600">{savedMsg}</span>}
            <Button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-2" />Créer une offre
            </Button>
          </div>
        </div>
      </div>

      <div className="p-8">
        {jobs.length === 0 && !showForm ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Briefcase className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg font-medium">Aucune offre d'emploi</p>
            <p className="text-sm mt-1 mb-6">Créez votre première offre pour commencer</p>
            <Button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-2" />Créer une offre
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-6">
            {/* Liste des offres */}
            <div className="col-span-2 space-y-4">

              {/* Formulaire création/édition */}
              {showForm && (
                <Card className="border-indigo-200 shadow-md">
                  <CardHeader className="py-4 px-6 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {editMode ? "Modifier l'offre" : "Nouvelle offre"}
                      </CardTitle>
                      <button onClick={() => setShowForm(false)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg">
                        <X className="w-4 h-4 text-slate-500" />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">
                          Titre du poste *
                        </label>
                        <input value={form.titre} onChange={e => setForm(f => ({ ...f, titre: e.target.value }))}
                          placeholder="Ex: Développeur Python Senior"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">
                          Département
                        </label>
                        <input value={form.departement} onChange={e => setForm(f => ({ ...f, departement: e.target.value }))}
                          placeholder="Ex: IT / Data Science"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Description</label>
                      <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        rows={3} placeholder="Décrivez le poste..."
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Niveau requis</label>
                        <select value={form.niveau} onChange={e => setForm(f => ({ ...f, niveau: e.target.value }))}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white">
                          {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Expérience min (ans)</label>
                        <input type="number" min={0} max={20} value={form.experience_min}
                          onChange={e => setForm(f => ({ ...f, experience_min: Number(e.target.value) }))}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                      </div>
                    </div>

                    {/* Compétences */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Compétences requises</label>
                      <div className="flex gap-2 mb-2">
                        <input value={compInput} onChange={e => setCompInput(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && addCompetence()}
                          placeholder="Ex: Python, Django, React..."
                          className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                        <button onClick={addCompetence}
                          className="px-3 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700">
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {form.competences.map(c => (
                          <span key={c} className="flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-lg border border-indigo-100">
                            {c}
                            <button onClick={() => removeCompetence(c)}>
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Pondérations */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Pondérations scoring RAG</label>
                      <div className="grid grid-cols-5 gap-2">
                        {[
                          { key: "poids_ecole",       label: "École" },
                          { key: "poids_competences", label: "Compétences" },
                          { key: "poids_langues",     label: "Langues" },
                          { key: "poids_soft_skills", label: "Soft Skills" },
                          { key: "poids_experience",  label: "Expérience" },
                        ].map(({ key, label }) => (
                          <div key={key} className="text-center">
                            <p className="text-xs text-slate-500 mb-1">{label}</p>
                            <select value={(form as any)[key]}
                              onChange={e => setForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                              className="w-full px-1 py-1.5 text-sm border border-slate-200 rounded-lg bg-white text-center focus:outline-none focus:ring-2 focus:ring-indigo-300">
                              {[1,2,3,4,5].map(v => <option key={v} value={v}>×{v}</option>)}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button onClick={() => setShowForm(false)}
                        className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">
                        Annuler
                      </button>
                      <button onClick={handleSave} disabled={saving || !form.titre.trim()}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg">
                        <Check className="w-4 h-4" />
                        {saving ? "Sauvegarde..." : editMode ? "Mettre à jour" : "Créer l'offre"}
                      </button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Liste des offres */}
              {jobs.map(job => (
                <Card key={job.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${selected?.id === job.id ? "border-2 border-indigo-500" : "border-slate-200"}`}
                  onClick={() => { setSelected(job); setShowForm(false); setMatchResults([]); }}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-slate-900">{job.titre}</h3>
                        <p className="text-sm text-slate-500">{job.departement}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                        <Badge className={job.statut === "Active"
                          ? "bg-green-100 text-green-700 hover:bg-green-100"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-100"}>
                          {job.statut}
                        </Badge>
                        <button onClick={e => { e.stopPropagation(); openEdit(job); setSelected(job); }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={e => { e.stopPropagation(); setDeleteTarget(job); }}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{job.description || "Aucune description"}</p>

                    <div className="flex flex-wrap gap-1 mb-3">
                      {(job.competences || []).slice(0, 4).map(c => (
                        <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                      ))}
                      {(job.competences || []).length > 4 && (
                        <span className="text-xs text-slate-400">+{job.competences.length - 4}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(job.created_at).toLocaleDateString("fr-FR")}
                        </div>
                        <div className="flex items-center gap-1">
                          <Search className="w-3 h-3" />
                          {job.niveau}
                        </div>
                        {job.experience_min > 0 && (
                          <span>{job.experience_min} an{job.experience_min > 1 ? "s" : ""} min</span>
                        )}
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); setSelected(job); handleMatch(job); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-100 transition-colors">
                        <Zap className="w-3 h-3" />
                        Matcher candidats
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Panneau détail */}
            <div className="space-y-4">
              {selected && !showForm ? (
                <>
                  <Card className="border-slate-200">
                    <CardHeader className="py-4 px-5 border-b border-slate-100">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{selected.titre}</CardTitle>
                          <p className="text-xs text-slate-500 mt-0.5">{selected.departement}</p>
                        </div>
                        <button onClick={() => handleToggleStatut(selected)}
                          className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${
                            selected.statut === "Active"
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                          {selected.statut}
                        </button>
                      </div>
                    </CardHeader>
                    <CardContent className="p-5 space-y-4">
                      <p className="text-sm text-slate-600">{selected.description || "Aucune description"}</p>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-500 mb-1">Niveau</p>
                          <p className="font-medium text-slate-800">{selected.niveau}</p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-xs text-slate-500 mb-1">Expérience min</p>
                          <p className="font-medium text-slate-800">{selected.experience_min} an{selected.experience_min > 1 ? "s" : ""}</p>
                        </div>
                      </div>

                      {(selected.competences || []).length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Compétences requises</p>
                          <div className="flex flex-wrap gap-1.5">
                            {selected.competences.map(c => (
                              <Badge key={c} className="bg-indigo-50 text-indigo-700 text-xs hover:bg-indigo-50">{c}</Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Pondérations RAG</p>
                        <div className="space-y-1.5">
                          {[
                            { label: "École",        value: selected.poids_ecole },
                            { label: "Compétences",  value: selected.poids_competences },
                            { label: "Langues",      value: selected.poids_langues },
                            { label: "Soft Skills",  value: selected.poids_soft_skills },
                            { label: "Expérience",   value: selected.poids_experience },
                          ].sort((a, b) => b.value - a.value).map(({ label, value }) => (
                            <div key={label} className="flex items-center gap-2">
                              <span className="text-xs text-slate-600 w-24 flex-shrink-0">{label}</span>
                              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full"
                                  style={{ width: `${(value / 5) * 100}%` }} />
                              </div>
                              <span className="text-xs font-semibold text-slate-700">×{value}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button onClick={() => handleMatch(selected)} disabled={matching}
                        className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors">
                        {matching ? <><Loader2 className="w-4 h-4 animate-spin" />Matching RAG...</>
                          : <><Zap className="w-4 h-4" />Trouver les meilleurs candidats</>}
                      </button>
                    </CardContent>
                  </Card>

                  {/* Résultats matching */}
                  {matchResults.length > 0 && (
                    <Card className="border-slate-200">
                      <CardHeader className="py-3 px-5 border-b border-slate-100">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Zap className="w-4 h-4 text-indigo-500" />
                          Top candidats — {matchResults.length} matchs
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3 space-y-2">
                        {matchResults.map((c, idx) => (
                          <div key={c.id} className="p-3 border border-slate-100 rounded-lg hover:border-indigo-200 transition-colors">
                            <div className="flex items-start gap-2 mb-1.5">
                              <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                                {idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {c.prenom} {c.nom}
                                </p>
                                <p className="text-xs text-slate-500 truncate">{c.niveau} · {c.etablissement}</p>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${getMatchColor(c.score_match)}`}>
                                {c.score_match}%
                              </span>
                            </div>
                            {c.raison && (
                              <p className="text-xs text-slate-500 italic mb-2 ml-8">"{c.raison}"</p>
                            )}
                            <div className="h-1 bg-slate-100 rounded-full overflow-hidden ml-8">
                              <div className="h-full bg-indigo-500 rounded-full"
                                style={{ width: `${c.score_match}%` }} />
                            </div>
                            <div className="mt-2 ml-8">
                              <Link to={`/candidats/${c.id}`}
                                className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                                Voir profil <ChevronRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : !showForm && (
                <Card className="border-slate-200">
                  <CardContent className="py-16 flex flex-col items-center text-slate-400">
                    <Briefcase className="w-12 h-12 mb-3 opacity-30" />
                    <p className="text-sm font-medium">Sélectionne une offre</p>
                    <p className="text-xs mt-1">pour voir les détails et matcher les candidats</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal suppression */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">Supprimer cette offre ?</h2>
              <p className="text-sm text-slate-500 mb-6">
                <strong>"{deleteTarget.titre}"</strong> sera définitivement supprimée.
              </p>
              <div className="flex gap-3 w-full">
                <button onClick={() => setDeleteTarget(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">
                  Annuler
                </button>
                <button onClick={handleDelete}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg">
                  <Trash2 className="w-4 h-4" />Confirmer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}