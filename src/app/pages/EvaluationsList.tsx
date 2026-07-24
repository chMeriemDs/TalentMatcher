import { useEffect, useState } from "react";
import { Star, MessageSquare, TrendingUp, Users, Award, Search, Filter, ChevronRight, Pencil, Trash2, X, Check } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Link } from "react-router";

const API = "http://127.0.0.1:8000/api";

interface Candidate {
  id: string;
  nom: string;
  prenom: string;
  niveau: string;
  score_global: number;
  statut: string;
  source: string;
  competences: string[];
  soft_skills: string[];
  note: number;
  commentaire: string;
  experience_annees: number;
  etablissement: string;
}

function Stars({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`w-4 h-4 ${s <= value ? "fill-amber-400 text-amber-400" : "text-slate-200"}`}
        />
      ))}
    </div>
  );
}

function noteLabel(note: number) {
  return ["", "À éviter", "Insuffisant", "Correct", "Bon profil", "Excellent !"][note] || "";
}

function noteColor(note: number) {
  if (note >= 5) return "bg-emerald-100 text-emerald-700";
  if (note >= 4) return "bg-green-100 text-green-700";
  if (note >= 3) return "bg-blue-100 text-blue-700";
  if (note >= 2) return "bg-yellow-100 text-yellow-700";
  return "bg-red-100 text-red-700";
}

function statutColor(statut: string) {
  if (statut === "Sélectionné") return "bg-green-100 text-green-700";
  if (statut === "Rejeté") return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
}

function StarRating({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} onClick={() => onChange(s)}
          onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110">
          <Star className={`w-6 h-6 ${s <= (hover || value) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
        </button>
      ))}
    </div>
  );
}

export function EvaluationsList() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterNote, setFilterNote] = useState(0);
  const [sortBy, setSortBy] = useState<"note" | "score">("note");

  // Edit modal
  const [editTarget, setEditTarget] = useState<Candidate | null>(null);
  const [editNote, setEditNote] = useState(0);
  const [editCommentaire, setEditCommentaire] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const openEdit = (c: Candidate) => {
    setEditTarget(c);
    setEditNote(c.note);
    setEditCommentaire(c.commentaire || "");
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    setEditSaving(true);
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${API}/candidates/${editTarget.id}/note/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ note: editNote, commentaire: editCommentaire }),
    });
    setEditSaving(false);
    if (res.ok) {
      setCandidates((prev) =>
        prev.map((c) => c.id === editTarget.id
          ? { ...c, note: editNote, commentaire: editCommentaire }
          : c
        )
      );
      setEditTarget(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const token = localStorage.getItem("access_token");
    // Supprime la note uniquement (reset à 0), ne supprime pas le candidat
    const res = await fetch(`${API}/candidates/${deleteTarget.id}/note/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ note: 0, commentaire: "" }),
    });
    setDeleteLoading(false);
    if (res.ok) {
      setCandidates((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/candidates/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data: Candidate[]) => {
        setCandidates(data.filter((c) => c.note > 0));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Stats
  const total = candidates.length;
  const noteMoy = total > 0
    ? (candidates.reduce((a, c) => a + c.note, 0) / total).toFixed(1)
    : "—";
  const scoreMoy = total > 0
    ? Math.round(candidates.reduce((a, c) => a + c.score_global, 0) / total)
    : 0;
  const excellents = candidates.filter((c) => c.note >= 4).length;

  // Filtres + tri
  const filtered = candidates
    .filter((c) => {
      const name = `${c.prenom} ${c.nom}`.toLowerCase();
      const matchSearch = name.includes(search.toLowerCase());
      const matchNote = filterNote === 0 || c.note === filterNote;
      return matchSearch && matchNote;
    })
    .sort((a, b) =>
      sortBy === "note" ? b.note - a.note : b.score_global - a.score_global
    );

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
            <h1 className="text-2xl font-semibold text-slate-900">Évaluations effectuées</h1>
            <p className="text-sm text-slate-500 mt-1">
              {total} candidat{total > 1 ? "s" : ""} évalué{total > 1 ? "s" : ""}
            </p>
          </div>
          <Link
            to="/app/evaluations"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Star className="w-4 h-4" />
            Évaluer un candidat
          </Link>
        </div>
      </div>

      <div className="p-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-5 mb-8">
          <Card className="border-slate-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Total évalués</p>
                  <p className="text-3xl font-bold text-slate-900">{total}</p>
                </div>
                <div className="p-3 bg-indigo-50 rounded-lg">
                  <Users className="w-5 h-5 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Note moyenne</p>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold text-slate-900">{noteMoy}</p>
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  </div>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg">
                  <Star className="w-5 h-5 text-amber-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Score moyen</p>
                  <p className="text-3xl font-bold text-slate-900">{scoreMoy}%</p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Bons profils (≥4★)</p>
                  <p className="text-3xl font-bold text-slate-900">{excellents}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <Award className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtres */}
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          {/* Recherche */}
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un candidat..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
            />
          </div>

          {/* Filtre par note */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-500">Note :</span>
            {[0, 5, 4, 3, 2, 1].map((n) => (
              <button
                key={n}
                onClick={() => setFilterNote(n)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterNote === n
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {n === 0 ? "Tous" : `${n}★`}
              </button>
            ))}
          </div>

          {/* Tri */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Trier par :</span>
            <button
              onClick={() => setSortBy("note")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                sortBy === "note"
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Note
            </button>
            <button
              onClick={() => setSortBy("score")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                sortBy === "score"
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Score
            </button>
          </div>
        </div>

        {/* Liste évaluations */}
        {filtered.length === 0 ? (
          <Card className="border-slate-200">
            <CardContent className="py-20 flex flex-col items-center text-slate-400">
              <MessageSquare className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">Aucune évaluation trouvée</p>
              <p className="text-sm mt-1">
                {total === 0
                  ? "Commence par évaluer un candidat depuis la page Évaluations"
                  : "Modifie les filtres pour voir plus de résultats"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((c, index) => (
              <Card
                key={c.id}
                className="border-slate-200 hover:border-indigo-200 hover:shadow-md transition-all duration-200"
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    {/* Rang */}
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-100 text-slate-500 text-sm font-bold flex items-center justify-center">
                      {index + 1}
                    </div>

                    {/* Avatar */}
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center">
                      {(c.prenom?.[0] || "") + (c.nom?.[0] || "")}
                    </div>

                    {/* Infos principales */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">
                            {c.prenom} {c.nom}
                          </h3>
                          <p className="text-sm text-slate-500 mt-0.5">
                            {c.niveau} · {c.experience_annees} ans d'expérience · {c.etablissement}
                          </p>
                        </div>

                        {/* Note + label */}
                        <div className="flex-shrink-0 flex flex-col items-end gap-1">
                          <Stars value={c.note} />
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${noteColor(c.note)}`}>
                            {noteLabel(c.note)}
                          </span>
                        </div>
                      </div>

                      {/* Badges statut + compétences */}
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statutColor(c.statut)}`}>
                          {c.statut}
                        </span>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                          Score : {c.score_global}%
                        </span>
                        {(c.competences || []).slice(0, 3).map((comp) => (
                          <Badge key={comp} variant="outline" className="text-xs">
                            {comp}
                          </Badge>
                        ))}
                        {(c.competences || []).length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{c.competences.length - 3}
                          </span>
                        )}
                      </div>

                      {/* Score bar */}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full transition-all"
                            style={{ width: `${c.score_global}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-400 w-8">{c.score_global}%</span>
                      </div>

                      {/* Commentaire */}
                      {c.commentaire && (
                        <div className="mt-4 flex items-start gap-2 bg-slate-50 rounded-lg px-4 py-3 border border-slate-100">
                          <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-slate-600 italic">"{c.commentaire}"</p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0 flex flex-col items-end gap-2">
                      <Link
                        to={`/app/candidats/${c.id}`}
                        className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
                      >
                        Voir profil
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                      <div className="flex gap-2 mt-1">
                        {/* Bouton modifier */}
                        <button
                          onClick={() => openEdit(c)}
                          title="Modifier l'évaluation"
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Modifier
                        </button>
                        {/* Bouton supprimer */}
                        <button
                          onClick={() => setDeleteTarget(c)}
                          title="Supprimer l'évaluation"
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Supprimer
                        </button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Modal Modifier ─────────────────────────────────────── */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-indigo-500" />
                Modifier l'évaluation
              </h2>
              <button onClick={() => setEditTarget(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {/* Nom candidat */}
            <p className="text-sm font-medium text-slate-700 mb-4">
              {editTarget.prenom} {editTarget.nom}
            </p>

            {/* Note */}
            <div className="mb-4">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
                Note
              </label>
              <div className="flex items-center gap-3">
                <StarRating value={editNote} onChange={setEditNote} />
                <span className="text-sm text-slate-500">
                  {["", "À éviter", "Insuffisant", "Correct", "Bon profil", "Excellent !"][editNote]}
                </span>
              </div>
            </div>

            {/* Commentaire */}
            <div className="mb-6">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
                Commentaire
              </label>
              <textarea
                value={editCommentaire}
                onChange={(e) => setEditCommentaire(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                placeholder="Tes observations sur ce candidat..."
              />
            </div>

            {/* Boutons */}
            <div className="flex gap-3">
              <button onClick={() => setEditTarget(null)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
                Annuler
              </button>
              <button
                onClick={saveEdit}
                disabled={editSaving || editNote === 0}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                {editSaving ? "Sauvegarde..." : "Sauvegarder"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Supprimer ────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                Supprimer l'évaluation ?
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                L'évaluation de <strong>{deleteTarget.prenom} {deleteTarget.nom}</strong> sera supprimée.
                Le candidat reste dans la base.
              </p>
              <div className="flex gap-3 w-full">
                <button onClick={() => setDeleteTarget(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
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