import { useState, useEffect } from "react";
import { Search, ArrowUpDown, Eye, Mail, Trash2 } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Link } from "react-router";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { ScoreGauge } from "../components/ScoreGauge";

const API = "http://127.0.0.1:8000/api";

interface Candidate {
  id: string;
  nom: string;
  prenom: string;
  etablissement: string;
  niveau: string;
  score_global: number;
  competences: string[];
  soft_skills: string[];
  source: string;
  experience_annees: number;
  langue_francais: number;
  langue_anglais: number;
  langue_arabe: number;
  statut: string;
  github_username: string;
}

export function Candidates() {
  const [candidates, setCandidates]     = useState<Candidate[]>([]);
  const [filtered, setFiltered]         = useState<Candidate[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [niveauFilter, setNiveauFilter] = useState('all');
  const [sortOrder, setSortOrder]       = useState<'asc' | 'desc'>('desc');
  const [avatarErrors, setAvatarErrors] = useState<Record<string, boolean>>({});

  // Delete
  const [deleteTarget, setDeleteTarget]   = useState<Candidate | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    fetch(`${API}/candidates/`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        setCandidates(data);
        setFiltered(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = [...candidates];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(c =>
        `${c.prenom} ${c.nom}`.toLowerCase().includes(q) ||
        c.etablissement?.toLowerCase().includes(q) ||
        c.competences?.some(s => s.toLowerCase().includes(q))
      );
    }

    if (sourceFilter !== 'all') {
      result = result.filter(c =>
        c.source?.toLowerCase() === sourceFilter.toLowerCase()
      );
    }

    if (niveauFilter !== 'all') {
      result = result.filter(c => {
        const niveau = (c.niveau || '').toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const filter = niveauFilter.toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return niveau.includes(filter);
      });
    }

    result.sort((a, b) =>
      sortOrder === 'desc'
        ? b.score_global - a.score_global
        : a.score_global - b.score_global
    );

    setFiltered(result);
  }, [search, sourceFilter, niveauFilter, sortOrder, candidates]);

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
      setCandidates(prev => prev.filter(c => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    }
  };

  const getInitials = (prenom: string, nom: string) => {
    const p = (prenom || '').charAt(0).toUpperCase();
    const n = (nom || '').charAt(0).toUpperCase();
    return `${p}${n}` || '??';
  };

  const getAvatarUrl = (candidate: Candidate): string | null => {
    if (!candidate.github_username || avatarErrors[candidate.id]) return null;
    return `https://github.com/${candidate.github_username}.png`;
  };

  const handleAvatarError = (id: string) => {
    setAvatarErrors(prev => ({ ...prev, [id]: true }));
  };

  const handleContact = (candidate: Candidate) => {
    if (candidate.github_username) {
      window.open(`https://github.com/${candidate.github_username}`, '_blank');
    }
  };

  const getStatutColor = (statut: string) => {
    if (statut === 'Sélectionné') return 'bg-green-100 text-green-700';
    if (statut === 'Rejeté') return 'bg-red-100 text-red-700';
    return '';
  };

  return (
    <div className="h-screen overflow-auto">
      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Candidats</h1>
            <p className="text-sm text-slate-500 mt-1">
              Gérez et explorez votre vivier de talents
              {!loading && (
                <span className="ml-2 text-indigo-600 font-medium">
                  ({filtered.length} candidats)
                </span>
              )}
            </p>
          </div>
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
              <Link to="/app/import">+ Ajouter un candidat</Link>
          </Button>
        </div>
      </div>

      <div className="p-8">
        {/* Toolbar */}
        <div className="bg-white rounded-lg border border-slate-200 p-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Rechercher par nom, compétence, établissement..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <Select value={niveauFilter} onValueChange={setNiveauFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Niveau" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les niveaux</SelectItem>
                <SelectItem value="ingénieur">Ingénieur</SelectItem>
                <SelectItem value="master">Master</SelectItem>
                <SelectItem value="licence">Licence</SelectItem>
                <SelectItem value="doctorat">Doctorat</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes sources</SelectItem>
                <SelectItem value="github">GitHub</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="ocr">OCR</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            >
              <ArrowUpDown className="w-4 h-4 mr-2" />
              Score {sortOrder === 'desc' ? '↓' : '↑'}
            </Button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center h-64">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Aucun résultat */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="text-lg">Aucun candidat trouvé</p>
            <p className="text-sm mt-1">Essayez de modifier vos filtres</p>
          </div>
        )}

        {/* Candidate Grid */}
        {!loading && (
          <div className="grid grid-cols-3 gap-6">
            {filtered.map((candidate) => {
              const avatarUrl = getAvatarUrl(candidate);
              return (
                <Card key={candidate.id} className="hover:shadow-lg transition-shadow relative group border-0 shadow-sm">
                  <CardContent className="p-6">

                    {/* Bouton poubelle — coin haut droit */}
                    <button
                      onClick={() => setDeleteTarget(candidate)}
                      title="Supprimer ce candidat"
                      className="absolute top-3 right-3 p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 opacity-60 group-hover:opacity-100 transition-all duration-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-start gap-4 mb-4">
                      <Avatar className="h-12 w-12 ring-2 ring-indigo-50 flex-shrink-0">
                        {avatarUrl && (
                          <AvatarImage
                            src={avatarUrl}
                            alt={`${candidate.prenom} ${candidate.nom}`}
                            onError={() => handleAvatarError(candidate.id)}
                          />
                        )}
                        <AvatarFallback className="bg-indigo-100 text-indigo-700 font-semibold">
                          {getInitials(candidate.prenom, candidate.nom)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate">
                          {candidate.prenom} {candidate.nom}
                        </h3>
                        <p className="text-sm text-slate-500 truncate">
                          {candidate.etablissement || 'Inconnu'} – {candidate.niveau || 'Inconnu'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <Badge variant="outline" className="text-xs">
                          {candidate.source}
                        </Badge>
                        {candidate.statut && candidate.statut !== 'En attente' && (
                          <Badge className={`text-xs ${getStatutColor(candidate.statut)}`}>
                            {candidate.statut}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Score */}
                    <div className="flex justify-center mb-4">
                      <ScoreGauge score={candidate.score_global} />
                    </div>

                    {/* Compétences */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {(candidate.competences || []).slice(0, 3).map((skill) => (
                        <Badge
                          key={skill}
                          variant="secondary"
                          className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        >
                          {skill}
                        </Badge>
                      ))}
                      {candidate.competences?.length > 3 && (
                        <Badge variant="outline" className="text-xs text-slate-500">
                          +{candidate.competences.length - 3}
                        </Badge>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button asChild variant="outline" className="flex-1" size="sm">
                        <Link to={`/app/candidats/${candidate.id}`}>
                          <Eye className="w-4 h-4 mr-1" />
                          Voir profil
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleContact(candidate)}
                        title={candidate.github_username ? 'Voir profil GitHub' : 'Aucun contact disponible'}
                      >
                        <Mail className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Modal confirmation suppression ─────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                Supprimer ce candidat ?
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                <strong>{deleteTarget.prenom} {deleteTarget.nom}</strong> sera définitivement
                supprimé de la base MongoDB. Cette action est irréversible.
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