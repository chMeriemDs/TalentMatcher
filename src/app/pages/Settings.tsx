import { useState, useEffect, useCallback } from "react";
import { User, Bell, Lock, Database, Check, X, Eye, EyeOff, ShieldCheck, Sun, Moon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Switch } from "../components/ui/switch";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

const API        = "http://127.0.0.1:8000/api/auth";
const SEARCH_API = "http://127.0.0.1:8000/api/search";

// ── Toast ──────────────────────────────────────────────────
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-white text-sm font-medium
      ${type === 'success' ? 'bg-emerald-600' : 'bg-red-500'}`}>
      {type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="w-3 h-3" /></button>
    </div>
  );
}

// ── Slider pondération ─────────────────────────────────────
function WeightSlider({ label, value, onChange, color }: {
  label: string; value: number; onChange: (v: number) => void; color: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${color}`}>×{value}</span>
      </div>
      <input type="range" min={1} max={5} step={1} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
      <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500">
        <span>×1 Faible</span><span>×3 Normal</span><span>×5 Fort</span>
      </div>
    </div>
  );
}

export function Settings() {
  // ── Helpers ──────────────────────────────────────────────
  const getToken = () => localStorage.getItem('access_token') ?? '';
  const { user, setUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  // ── Toast ────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error') => setToast({ message, type }), []);

  // ── Profil ───────────────────────────────────────────────
  const [name,  setName]  = useState('');
  const [email, setEmail] = useState('');
  const [poste, setPoste] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // ── Notifications ────────────────────────────────────────
  const [notifNouveaux,       setNotifNouveaux]       = useState(true);
  const [notifSelectionnes,   setNotifSelectionnes]   = useState(true);
  const [notifQuestionnaires, setNotifQuestionnaires] = useState(false);

  // ── Sécurité ─────────────────────────────────────────────
  const [deuxFacteurs,     setDeuxFacteurs]     = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [ancienPassword,   setAncienPassword]   = useState('');
  const [nouveauPassword,  setNouveauPassword]  = useState('');
  const [confirmPassword,  setConfirmPassword]  = useState('');
  const [showAncien,       setShowAncien]       = useState(false);
  const [showNouveau,      setShowNouveau]      = useState(false);
  const [showConfirm,      setShowConfirm]      = useState(false);
  const [passwordLoading,  setPasswordLoading]  = useState(false);
  const [passwordErrors,   setPasswordErrors]   = useState<string[]>([]);

  // ── Scoring ──────────────────────────────────────────────
  const [weights, setWeights] = useState({ competences: 3, experience: 3, ecole: 3, langues: 3, soft_skills: 3 });
  const [weightsLoading, setWeightsLoading] = useState(false);
  const [weightsSaved,   setWeightsSaved]   = useState(false);

  // ── Chargement initial ───────────────────────────────────
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch(`${API}/me/`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        setName(data.name ?? '');
        setEmail(data.email ?? '');
        setPoste(data.poste ?? '');
        setNotifNouveaux(data.notif_nouveaux_candidats ?? true);
        setNotifSelectionnes(data.notif_candidats_selectionnes ?? true);
        setNotifQuestionnaires(data.notif_questionnaires ?? false);
        setDeuxFacteurs(data.deux_facteurs ?? false);
        // Synchronise localStorage au démarrage
        localStorage.setItem('talentmatcher_user', JSON.stringify(data));
      }).catch(() => {});

    fetch(`${SEARCH_API}/weights/`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) setWeights({
          competences: data.competences ?? 3,
          experience:  data.experience  ?? 3,
          ecole:       data.ecole       ?? 3,
          langues:     data.langues     ?? 3,
          soft_skills: data.soft_skills ?? 3,
        });
      }).catch(() => {});
  }, []);

  // ── Sauvegarder profil ───────────────────────────────────
  const handleSaveProfile = async () => {
    setProfileLoading(true);
    try {
      const res  = await fetch(`${API}/profile/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ name, email, poste }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('talentmatcher_user', JSON.stringify(data));
        if (setUser) setUser(data);
        showToast('Profil mis à jour avec succès', 'success');
      } else {
        showToast(data.email?.[0] ?? data.name?.[0] ?? 'Erreur lors de la mise à jour', 'error');
      }
    } catch { showToast('Erreur serveur', 'error'); }
    finally  { setProfileLoading(false); }
  };

  // ── Toggle notification ──────────────────────────────────
  const handleToggleNotif = async (field: string, value: boolean) => {
    // 1. Mettre à jour localStorage IMMÉDIATEMENT
    try {
      const stored = localStorage.getItem('talentmatcher_user');
      if (stored) {
        const updated = { ...JSON.parse(stored), [field]: value };
        localStorage.setItem('talentmatcher_user', JSON.stringify(updated));
        if (setUser) setUser(updated as any);
      }
    } catch {}

    // 2. Synchroniser avec le backend
    try {
      const res = await fetch(`${API}/notifications/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ [field]: value }),
      });
      if (res.ok) {
        showToast('Préférence enregistrée', 'success');
      } else {
        showToast('Erreur lors de la sauvegarde', 'error');
      }
    } catch { showToast('Erreur serveur', 'error'); }
  };

  // ── Changer mot de passe ─────────────────────────────────
  const validatePassword = () => {
    const errs: string[] = [];
    if (!ancienPassword)                                      errs.push("L'ancien mot de passe est requis");
    if (nouveauPassword.length < 6)                           errs.push('Le nouveau mot de passe doit contenir au moins 6 caractères');
    if (nouveauPassword !== confirmPassword)                  errs.push('Les mots de passe ne correspondent pas');
    if (nouveauPassword === ancienPassword && ancienPassword) errs.push("Le nouveau mot de passe doit être différent de l'ancien");
    return errs;
  };

  const handleChangePassword = async () => {
    const errs = validatePassword();
    if (errs.length > 0) { setPasswordErrors(errs); return; }
    setPasswordErrors([]);
    setPasswordLoading(true);
    try {
      const res  = await fetch(`${API}/password/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ ancien_password: ancienPassword, nouveau_password: nouveauPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.access)  localStorage.setItem('access_token',  data.access);
        if (data.refresh) localStorage.setItem('refresh_token', data.refresh);
        showToast('Mot de passe modifié avec succès', 'success');
        setAncienPassword(''); setNouveauPassword(''); setConfirmPassword('');
        setShowPasswordForm(false);
      } else {
        showToast(data.error ?? 'Mot de passe incorrect', 'error');
      }
    } catch { showToast('Erreur serveur', 'error'); }
    finally  { setPasswordLoading(false); }
  };

  // ── Sauvegarder pondérations ─────────────────────────────
  const handleSaveWeights = async () => {
    setWeightsLoading(true);
    try {
      const res = await fetch(`${SEARCH_API}/weights/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(weights),
      });
      if (res.ok) {
        setWeightsSaved(true);
        showToast('Pondérations sauvegardées', 'success');
        setTimeout(() => setWeightsSaved(false), 2500);
      } else { showToast('Erreur lors de la sauvegarde', 'error'); }
    } catch { showToast('Erreur serveur', 'error'); }
    finally  { setWeightsLoading(false); }
  };

  const weightColor = (v: number) =>
    v <= 2 ? 'bg-slate-400' : v === 3 ? 'bg-indigo-500' : v === 4 ? 'bg-violet-600' : 'bg-rose-500';

  // ── Rendu ─────────────────────────────────────────────────
  return (
    <div className="h-screen overflow-auto bg-[#F9FAFB] dark:bg-slate-950 transition-colors duration-300">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Top Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/60 px-8 py-4 sticky top-0 z-10">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Paramètres</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Configurez votre plateforme TalentMatcher</p>
      </div>

      <div className="p-8">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── Profil ──────────────────────────────────── */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800 dark:text-white">
                <User className="w-5 h-5 text-indigo-500" />Profil utilisateur
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Nom complet</label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Votre nom"
                    className="dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Email</label>
                  <Input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="votre@email.com"
                    className="dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Poste</label>
                <Input value={poste} onChange={e => setPoste(e.target.value)} placeholder="Ex: RH Manager"
                  className="dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder-slate-500" />
              </div>
              <Button onClick={handleSaveProfile} disabled={profileLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {profileLoading ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </Button>
            </CardContent>
          </Card>

          {/* ── Apparence ───────────────────────────────── */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800 dark:text-white">
                {isDark ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
                Apparence
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Mode sombre</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Actuellement en mode <strong>{isDark ? 'sombre' : 'clair'}</strong>. Préférence sauvegardée localement.
                  </p>
                </div>
                <button
                  onClick={toggleTheme}
                  className={`relative inline-flex items-center w-20 h-10 rounded-full transition-all duration-300 focus:outline-none
                    ${isDark ? 'bg-indigo-600' : 'bg-slate-200'}`}
                >
                  <span className={`absolute flex items-center justify-center w-8 h-8 rounded-full shadow-md transition-all duration-300
                    ${isDark ? 'translate-x-11 bg-slate-900' : 'translate-x-1 bg-white'}`}>
                    {isDark ? <Moon className="w-4 h-4 text-indigo-300" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  </span>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* ── Notifications ───────────────────────────── */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800 dark:text-white">
                <Bell className="w-5 h-5 text-indigo-500" />Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                { label: 'Nouveaux candidats',       desc: 'Recevoir une notification pour chaque nouveau candidat', checked: notifNouveaux,       field: 'notif_nouveaux_candidats',     setter: setNotifNouveaux },
                { label: 'Candidats sélectionnés',   desc: "Notification lors de la sélection d'un candidat",        checked: notifSelectionnes,   field: 'notif_candidats_selectionnes', setter: setNotifSelectionnes },
                { label: 'Questionnaires complétés', desc: "Alerte quand un candidat termine une évaluation",         checked: notifQuestionnaires, field: 'notif_questionnaires',         setter: setNotifQuestionnaires },
              ].map(item => (
                <div key={item.field} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{item.label}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                  <Switch checked={item.checked} onCheckedChange={val => { item.setter(val); handleToggleNotif(item.field, val); }} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* ── Scoring ─────────────────────────────────── */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800 dark:text-white">
                <Database className="w-5 h-5 text-indigo-500" />Configuration du scoring
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-slate-600 dark:text-slate-400">Définissez les pondérations par défaut pour le calcul du score global des candidats.</p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <WeightSlider label="Compétences techniques" value={weights.competences} onChange={v => setWeights(w => ({ ...w, competences: v }))} color={weightColor(weights.competences)} />
                <WeightSlider label="Expérience"             value={weights.experience}  onChange={v => setWeights(w => ({ ...w, experience:  v }))} color={weightColor(weights.experience)} />
                <WeightSlider label="Formation / École"      value={weights.ecole}       onChange={v => setWeights(w => ({ ...w, ecole:       v }))} color={weightColor(weights.ecole)} />
                <WeightSlider label="Langues"                value={weights.langues}     onChange={v => setWeights(w => ({ ...w, langues:     v }))} color={weightColor(weights.langues)} />
                <WeightSlider label="Soft Skills"            value={weights.soft_skills} onChange={v => setWeights(w => ({ ...w, soft_skills: v }))} color={weightColor(weights.soft_skills)} />
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300"><strong>Note :</strong> Ces paramètres peuvent être surchargés au niveau de chaque offre d'emploi.</p>
              </div>
              <Button onClick={handleSaveWeights} disabled={weightsLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {weightsLoading ? 'Sauvegarde...' : weightsSaved ? '✓ Sauvegardé !' : 'Sauvegarder les pondérations'}
              </Button>
            </CardContent>
          </Card>

          {/* ── Sécurité ────────────────────────────────── */}
          <Card className="dark:bg-slate-900 dark:border-slate-700/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-800 dark:text-white">
                <Lock className="w-5 h-5 text-indigo-500" />Sécurité
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">

              {!showPasswordForm ? (
                <Button variant="outline" onClick={() => setShowPasswordForm(true)}
                  className="dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
                  Changer le mot de passe
                </Button>
              ) : (
                <div className="space-y-4 border border-slate-200 dark:border-slate-700 rounded-xl p-5 bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="font-medium text-slate-800 dark:text-white">Modifier le mot de passe</h3>

                  {/* Ancien */}
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Ancien mot de passe</label>
                    <div className="relative">
                      <Input type={showAncien ? 'text' : 'password'} value={ancienPassword} onChange={e => setAncienPassword(e.target.value)} placeholder="••••••••"
                        className="pr-10 dark:bg-slate-800 dark:border-slate-600 dark:text-white" />
                      <button type="button" onClick={() => setShowAncien(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                        {showAncien ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Nouveau */}
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Nouveau mot de passe</label>
                    <div className="relative">
                      <Input type={showNouveau ? 'text' : 'password'} value={nouveauPassword} onChange={e => setNouveauPassword(e.target.value)} placeholder="Minimum 6 caractères"
                        className="pr-10 dark:bg-slate-800 dark:border-slate-600 dark:text-white" />
                      <button type="button" onClick={() => setShowNouveau(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                        {showNouveau ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {nouveauPassword.length > 0 && (
                      <div className="flex items-center gap-2 mt-2">
                        {[1,2,3].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${
                            nouveauPassword.length < 6 ? 'bg-red-400' :
                            nouveauPassword.length < 10 ? (i <= 2 ? 'bg-yellow-400' : 'bg-slate-200 dark:bg-slate-700') :
                            'bg-emerald-500'}`} />
                        ))}
                        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {nouveauPassword.length < 6 ? 'Trop court' : nouveauPassword.length < 10 ? 'Moyen' : 'Fort'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Confirmation */}
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Confirmer le nouveau mot de passe</label>
                    <div className="relative">
                      <Input type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••"
                        className={`pr-10 dark:bg-slate-800 dark:border-slate-600 dark:text-white ${confirmPassword && confirmPassword !== nouveauPassword ? 'border-red-400' : ''}`} />
                      <button type="button" onClick={() => setShowConfirm(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmPassword && confirmPassword !== nouveauPassword && (
                      <p className="text-xs text-red-500 mt-1">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>

                  {/* Erreurs */}
                  {passwordErrors.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg p-3 space-y-1">
                      {passwordErrors.map((e, i) => (
                        <p key={i} className="text-sm text-red-700 dark:text-red-400 flex items-center gap-1.5">
                          <X className="w-3 h-3 flex-shrink-0" />{e}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <Button onClick={handleChangePassword} disabled={passwordLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                      {passwordLoading ? 'Modification...' : 'Confirmer'}
                    </Button>
                    <Button variant="outline" className="dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                      onClick={() => { setShowPasswordForm(false); setAncienPassword(''); setNouveauPassword(''); setConfirmPassword(''); setPasswordErrors([]); }}>
                      Annuler
                    </Button>
                  </div>
                </div>
              )}

              {/* 2FA */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Authentification à deux facteurs</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Renforcer la sécurité de votre compte</p>
                  </div>
                </div>
                <Switch checked={deuxFacteurs} onCheckedChange={val => { setDeuxFacteurs(val); handleToggleNotif('deux_facteurs', val); }} />
              </div>

            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}