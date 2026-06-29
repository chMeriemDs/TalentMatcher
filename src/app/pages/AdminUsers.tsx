// src/app/pages/AdminUsers.tsx
import { useState, useEffect } from "react";
import { Search, Trash2, UserPlus, X, Mail, Building2, Shield } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import api from "../../api/axios";

interface Recruiter {
  id: string;
  name: string;
  email: string;
  company: string;
  poste: string;
  role: string;
  created_at: string;
}

interface CreateForm {
  name: string;
  email: string;
  company: string;
  password: string;
}

const EMPTY_FORM: CreateForm = { name: '', email: '', company: '', password: '' };

export function AdminUsers() {
  const [users, setUsers]               = useState<Recruiter[]>([]);
  const [filtered, setFiltered]         = useState<Recruiter[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');

  // Modal création
  const [showCreate, setShowCreate]     = useState(false);
  const [form, setForm]                 = useState<CreateForm>(EMPTY_FORM);
  const [formError, setFormError]       = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Modal suppression
  const [deleteTarget, setDeleteTarget] = useState<Recruiter | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Chargement initial
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/admin/users/');
      setUsers(res.data);
      setFiltered(res.data);
    } catch {
      // erreur réseau ou 403
    } finally {
      setLoading(false);
    }
  };

  // Filtre recherche
  useEffect(() => {
    if (!search.trim()) {
      setFiltered(users);
      return;
    }
    const q = search.toLowerCase();
    setFiltered(users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.company?.toLowerCase().includes(q)
    ));
  }, [search, users]);

  // Création
  const handleCreate = async () => {
    setFormError('');
    if (!form.name || !form.email || !form.password) {
      setFormError('Nom, email et mot de passe sont obligatoires.');
      return;
    }
    if (form.password.length < 6) {
      setFormError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setCreateLoading(true);
    try {
      const res = await api.post('/auth/admin/users/create/', form);
      setUsers(prev => [res.data, ...prev]);
      setShowCreate(false);
      setForm(EMPTY_FORM);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.email) setFormError(`Email : ${data.email[0]}`);
      else setFormError("Une erreur est survenue. Vérifiez les informations.");
    } finally {
      setCreateLoading(false);
    }
  };

  // Suppression
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/auth/admin/users/${deleteTarget.id}/delete/`);
      setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      // erreur réseau
    } finally {
      setDeleteLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '??';
  };

  const formatDate = (iso: string) => {
  if (!iso) return 'Date inconnue';   // ← ajoute cette ligne
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
};

  return (
    <div className="h-screen overflow-auto">

      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Gestion des utilisateurs</h1>
            <p className="text-sm text-slate-500 mt-1">
              Comptes recruteurs enregistrés sur la plateforme
              {!loading && (
                <span className="ml-2 text-indigo-600 font-medium">
                  ({filtered.length} recruteurs)
                </span>
              )}
            </p>
          </div>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700"
            onClick={() => { setShowCreate(true); setForm(EMPTY_FORM); setFormError(''); }}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Nouveau recruteur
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
                placeholder="Rechercher par nom, email, entreprise..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center h-64">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Aucun résultat */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <Shield className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-lg">Aucun recruteur trouvé</p>
            <p className="text-sm mt-1">Créez le premier compte recruteur via le bouton ci-dessus.</p>
          </div>
        )}

        {/* Grid */}
        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-3 gap-6">
            {filtered.map(user => (
              <Card key={user.id} className="hover:shadow-lg transition-shadow relative group border-0 shadow-sm">
                <CardContent className="p-6">

                  {/* Bouton suppression */}
                  <button
                    onClick={() => setDeleteTarget(user)}
                    title="Supprimer ce recruteur"
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 opacity-60 group-hover:opacity-100 transition-all duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="flex items-start gap-4 mb-4">
                    <Avatar className="h-12 w-12 ring-2 ring-indigo-50 flex-shrink-0">
                      <AvatarFallback className="bg-indigo-100 text-indigo-700 font-semibold">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{user.name}</h3>
                      <p className="text-sm text-slate-500 truncate">{user.poste || 'Recruteur RH'}</p>
                    </div>

                    <Badge variant="outline" className="text-xs flex-shrink-0">
                      {user.role}
                    </Badge>
                  </div>

                  {/* Infos */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    {user.company && (
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{user.company}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-400">
                    Inscrit le {formatDate(user.created_at)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Modal création ─────────────────────────────────────── */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">

            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-slate-900">Créer un recruteur</h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nom complet *</label>
                <Input
                  placeholder="ex : Sarra Ben Ali"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <Input
                  type="email"
                  placeholder="ex : sarra@entreprise.tn"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Entreprise</label>
                <Input
                  placeholder="ex : TalentCo"
                  value={form.company}
                  onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe *</label>
                <Input
                  type="password"
                  placeholder="6 caractères minimum"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                />
              </div>

              {formError && (
                <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleCreate}
                disabled={createLoading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {createLoading ? "Création..." : "Créer le compte"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal confirmation suppression ─────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                Supprimer ce recruteur ?
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                <strong>{deleteTarget.name}</strong> ({deleteTarget.email}) sera définitivement
                supprimé. Cette action est irréversible.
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

