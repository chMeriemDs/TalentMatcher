import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import {
  Mail, MapPin, Calendar, Award, Languages,
  CheckCircle, XCircle, ArrowLeft, ExternalLink, Star
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Progress } from "../components/ui/progress";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, ResponsiveContainer
} from "recharts";
import { ScoreGauge } from "../components/ScoreGauge";
import { useNotifications } from "../contexts/NotificationContext";
import { UserCheck } from "lucide-react";

const API = "http://127.0.0.1:8000/api";

// Lit la préférence fraîche depuis localStorage
const isNotifSelectionEnabled = () => {
  try {
    const stored = localStorage.getItem('talentmatcher_user');
    if (!stored) return false;
    return JSON.parse(stored).notif_candidats_selectionnes === true;
  } catch {
    return false;
  }
};

interface Candidate {
  id: string;
  nom: string;
  prenom: string;
  etablissement: string;
  niveau: string;
  score_global: number;
  score_competences: number;
  score_experience:  number;
  score_ecole:       number;
  score_langues:     number;
  score_soft_skills: number;
  competences: string[];
  soft_skills: string[];
  source: string;
  experience_annees: number;
  langue_francais: number;
  langue_anglais: number;
  langue_arabe: number;
  nb_competences: number;
  statut: string;
  github_username: string;
  email?: string;
  telephone?: string;
  ville?: string;
  photo_base64?: string;
}

const LANGUE_LABELS: Record<number, string> = {
  0: "—",
  1: "Débutant (A1-A2)",
  2: "Professionnel (B2)",
  3: "Natif / Courant",
};

function langueLevelPct(level: number): number {
  return { 0: 0, 1: 33, 2: 67, 3: 100 }[level] ?? 0;
}

function buildScoreBreakdown(candidate: Candidate) {
  const g = candidate.score_global;
  const hasRealScores = candidate.score_competences > 0 || candidate.score_experience > 0;

  if (hasRealScores) {
    return [
      { label: "Compétences", score: candidate.score_competences, max: 40, detail: `${candidate.nb_competences} compétence(s) × 4 pts` },
      { label: "Expérience",  score: candidate.score_experience,  max: 25, detail: `${candidate.experience_annees} an(s) × 5 pts` },
      { label: "École",       score: candidate.score_ecole,       max: 15, detail: candidate.etablissement !== 'Inconnu' ? candidate.etablissement : 'Non renseigné' },
      { label: "Langues",     score: candidate.score_langues,     max: 10, detail: `FR:${candidate.langue_francais} EN:${candidate.langue_anglais} AR:${candidate.langue_arabe}` },
      { label: "Soft Skills", score: candidate.score_soft_skills, max: 10, detail: `${candidate.soft_skills?.length || 0} soft skill(s) × 2 pts` },
    ];
  }

  return [
    { label: "Compétences", score: Math.round(g * 0.40), max: 40, detail: "Estimation" },
    { label: "Expérience",  score: Math.round(g * 0.25), max: 25, detail: "Estimation" },
    { label: "École",       score: Math.round(g * 0.15), max: 15, detail: "Estimation" },
    { label: "Langues",     score: Math.round(g * 0.10), max: 10, detail: "Estimation" },
    { label: "Soft Skills", score: Math.round(g * 0.10), max: 10, detail: "Estimation" },
  ];
}

export function CandidateProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pushNotif } = useNotifications();

  const [candidate,   setCandidate]   = useState<Candidate | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [statut,      setStatut]      = useState("En attente");
  const [statutMsg,   setStatutMsg]   = useState("");
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/candidates/${id}/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        setCandidate(data);
        setStatut(data.statut || "En attente");
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const updateStatut = async (newStatut: string) => {
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${API}/candidates/${id}/statut/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ statut: newStatut }),
    });
    if (res.ok) {
      setStatut(newStatut);
      setStatutMsg(`✅ Candidat ${newStatut}`);
      setTimeout(() => setStatutMsg(""), 3000);

      // ── Notification "Candidat sélectionné" ──
      if (newStatut === "Sélectionné" && isNotifSelectionEnabled() && candidate) {
        pushNotif({
          icon: UserCheck,
          label: 'Candidat sélectionné',
          desc: `${candidate.prenom} ${candidate.nom} marqué(e) comme retenu(e)`,
          color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950',
        });
      }
    }
  };

  const handleContacter = () => {
    if (candidate?.email) {
      window.open(`mailto:${candidate.email}`, "_blank");
    } else if (candidate?.github_username) {
      window.open(`https://github.com/${candidate.github_username}`, "_blank");
    } else {
      setStatutMsg("ℹ️ Aucun contact disponible");
      setTimeout(() => setStatutMsg(""), 3000);
    }
  };

  if (loading) return (
    <div className="h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!candidate) return (
    <div className="h-screen flex items-center justify-center">
      <p className="text-slate-500">Candidat introuvable</p>
    </div>
  );

  const initials = `${(candidate.prenom || "").charAt(0)}${(candidate.nom || "").charAt(0)}`.toUpperCase();

  const photoSrc = candidate.photo_base64
    ? candidate.photo_base64
    : (!avatarError && candidate.github_username)
      ? `https://avatars.githubusercontent.com/${candidate.github_username}`
      : null;

  const githubProfileUrl = candidate.github_username
    ? `https://github.com/${candidate.github_username}` : null;

  const softSkillsData = (candidate.soft_skills || []).map(skill => ({
    skill: skill.length > 12 ? skill.substring(0, 12) + "…" : skill,
    value: Math.floor(70 + Math.random() * 30),
  }));

  const languages = [
    { name: "Français", level: candidate.langue_francais || 0 },
    { name: "Anglais",  level: candidate.langue_anglais  || 0 },
    { name: "Arabe",    level: candidate.langue_arabe    || 0 },
  ].filter(l => l.level > 0);

  const scoreBreakdown = buildScoreBreakdown(candidate);
  const hasRealScores  = candidate.score_competences > 0 || candidate.score_experience > 0;

  return (
    <div className="h-screen overflow-auto bg-[#F9FAFB] dark:bg-slate-950 transition-colors duration-300">
      {/* Top Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/60 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/app/candidats")}>
              <ArrowLeft className="w-4 h-4 mr-1" />Retour
            </Button>
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Profil Candidat</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Détails complets et évaluation</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {statutMsg && <span className="text-sm text-green-600 font-medium">{statutMsg}</span>}
            {statut !== "En attente" && (
              <Badge className={statut === "Sélectionné" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                {statut}
              </Badge>
            )}
            <Button variant="outline" onClick={handleContacter}>
              <Mail className="w-4 h-4 mr-2" />Contacter
            </Button>
            <Button className="bg-green-600 hover:bg-green-700"
              onClick={() => updateStatut("Sélectionné")} disabled={statut === "Sélectionné"}>
              <CheckCircle className="w-4 h-4 mr-2" />Retenir
            </Button>
            <Button variant="destructive"
              onClick={() => updateStatut("Rejeté")} disabled={statut === "Rejeté"}>
              <XCircle className="w-4 h-4 mr-2" />Rejeter
            </Button>
          </div>
        </div>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-3 gap-6">

          {/* ── Colonne gauche ──────────────────────────── */}
          <div className="space-y-6">
            <Card className="dark:bg-slate-900 dark:border-slate-700/60">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center mb-6">
                  <Avatar className="h-32 w-32 mb-4 ring-4 ring-indigo-100 shadow-md">
                    {photoSrc && (
                      <AvatarImage src={photoSrc} alt={`${candidate.prenom} ${candidate.nom}`}
                        onError={() => setAvatarError(true)} />
                    )}
                    <AvatarFallback className="bg-indigo-100 text-indigo-700 text-3xl font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {candidate.prenom} {candidate.nom}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{candidate.niveau || "Inconnu"}</p>
                  <Badge className="mt-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-100">{candidate.source}</Badge>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{candidate.etablissement || "Inconnu"}</span>
                  </div>
                  {candidate.email && (
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <span>{candidate.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>{candidate.experience_annees} ans d'expérience</span>
                  </div>
                  {githubProfileUrl && (
                    <div className="flex items-center gap-2 text-sm text-indigo-600 cursor-pointer hover:underline"
                      onClick={() => window.open(githubProfileUrl, "_blank")}>
                      <ExternalLink className="w-4 h-4" />
                      <span>Voir profil GitHub</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-center mb-2">
                  <ScoreGauge score={candidate.score_global} />
                </div>
                <p className="text-xs text-center text-slate-500 dark:text-slate-400">Score global sur 100</p>
              </CardContent>
            </Card>

            {/* Soft Skills radar */}
            {softSkillsData.length > 0 && (
              <Card className="dark:bg-slate-900 dark:border-slate-700/60">
                <CardHeader>
                  <CardTitle className="text-base dark:text-white">Soft Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart data={softSkillsData}>
                      <PolarGrid stroke="#E5E7EB" />
                      <PolarAngleAxis dataKey="skill" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                      <Radar name="Score" dataKey="value" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(candidate.soft_skills || []).map(skill => (
                      <Badge key={skill} variant="secondary" className="text-xs">{skill}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Langues */}
            {languages.length > 0 && (
              <Card className="dark:bg-slate-900 dark:border-slate-700/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 dark:text-white">
                    <Languages className="w-4 h-4" />Langues
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {languages.map(lang => (
                    <div key={lang.name}>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{lang.name}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{LANGUE_LABELS[lang.level]}</span>
                      </div>
                      <Progress value={langueLevelPct(lang.level)} className="h-2" />
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-400">Débutant (33%) · Professionnel (67%) · Natif (100%)</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Colonne droite ───────────────────────────── */}
          <div className="col-span-2">
            <Card className="dark:bg-slate-900 dark:border-slate-700/60">
              <CardContent className="p-6">
                <Tabs defaultValue="profil">
                  <TabsList className="mb-6">
                    <TabsTrigger value="profil">Profil</TabsTrigger>
                    <TabsTrigger value="score">Score détaillé</TabsTrigger>
                    <TabsTrigger value="softskills">Soft Skills</TabsTrigger>
                    <TabsTrigger value="formation">Formation</TabsTrigger>
                  </TabsList>

                  {/* Profil */}
                  <TabsContent value="profil">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Formation</h3>
                          <p className="font-semibold text-slate-800 dark:text-white">{candidate.niveau || "—"}</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">{candidate.etablissement || "Inconnu"}</p>
                        </div>
                        <div>
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Expérience</h3>
                          <div className="border-l-2 border-indigo-500 pl-3">
                            <p className="font-semibold text-slate-800 dark:text-white">{candidate.experience_annees} ans d'expérience</p>
                            <Badge variant="outline" className="text-xs mt-1">{candidate.niveau}</Badge>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            Compétences ({candidate.nb_competences})
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {(candidate.competences || []).map(skill => (
                              <Badge key={skill} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2 py-0.5 text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                          Décomposition du score
                          {!hasRealScores && <span className="ml-2 text-amber-500 normal-case font-normal">(estimation)</span>}
                        </h3>
                        {scoreBreakdown.map(item => (
                          <div key={item.label}>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="text-sm text-slate-700 dark:text-slate-300 w-28 shrink-0">{item.label}</span>
                              <Progress value={(item.score / item.max) * 100} className="h-2 flex-1" />
                              <span className="text-sm font-semibold text-slate-800 dark:text-white w-16 text-right">{item.score}/{item.max}</span>
                            </div>
                            <p className="text-xs text-slate-400 ml-28">{item.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  {/* Score détaillé */}
                  <TabsContent value="score" className="space-y-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-4xl font-extrabold text-slate-900 dark:text-white">{candidate.score_global}/100</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Score global de matching</p>
                        {!hasRealScores && (
                          <p className="text-xs text-amber-600 mt-1">⚠️ Candidat importé avant la nouvelle formule — scores estimés</p>
                        )}
                      </div>
                      <ScoreGauge score={candidate.score_global} />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-4">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Barème de scoring</p>
                      <div className="grid grid-cols-5 gap-2 text-center">
                        {[
                          { label: "Compétences", max: 40, color: "bg-indigo-500" },
                          { label: "Expérience",  max: 25, color: "bg-emerald-500" },
                          { label: "École",       max: 15, color: "bg-violet-500" },
                          { label: "Langues",     max: 10, color: "bg-amber-500" },
                          { label: "Soft Skills", max: 10, color: "bg-rose-500" },
                        ].map(b => (
                          <div key={b.label} className="bg-white dark:bg-slate-900 rounded-lg p-2 border border-slate-200 dark:border-slate-700">
                            <div className={`w-3 h-3 rounded-full ${b.color} mx-auto mb-1`} />
                            <p className="text-xs text-slate-600 dark:text-slate-400">{b.label}</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">/{b.max}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {scoreBreakdown.map(item => (
                        <div key={item.label}>
                          <div className="flex justify-between mb-1">
                            <div>
                              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                              <span className="text-xs text-slate-400 ml-2">{item.detail}</span>
                            </div>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">{item.score}/{item.max} pts</span>
                          </div>
                          <Progress value={(item.score / item.max) * 100} className="h-2" />
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Total</span>
                        <span className="text-2xl font-bold text-indigo-600">{candidate.score_global}/100</span>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Soft Skills */}
                  <TabsContent value="softskills" className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                      <Star className="w-4 h-4 text-indigo-500" />Soft Skills détectés
                    </h3>
                    {(candidate.soft_skills || []).length === 0 ? (
                      <p className="text-sm text-slate-400">Aucun soft skill détecté pour ce candidat.</p>
                    ) : (
                      (candidate.soft_skills || []).map((item, i) => {
                        const pct = [85, 90, 80, 75, 70, 88, 82][i % 7];
                        return (
                          <div key={item}>
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item}</span>
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">{pct}%</span>
                            </div>
                            <Progress value={pct} className="h-2" />
                          </div>
                        );
                      })
                    )}
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg">
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        Les scores de soft skills sont estimés — une évaluation comportementale
                        peut être envoyée depuis la page <strong>Évaluations</strong>.
                      </p>
                    </div>
                  </TabsContent>

                  {/* Formation */}
                  <TabsContent value="formation" className="space-y-6">
                    <Card className="border-2 border-slate-200 dark:border-slate-700 dark:bg-slate-800">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">{candidate.niveau || "Formation"}</h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{candidate.etablissement || "Établissement inconnu"}</p>
                          </div>
                          <Award className="w-6 h-6 text-indigo-400" />
                        </div>
                        <Badge className="mt-3 bg-green-100 text-green-700 hover:bg-green-100">{candidate.niveau}</Badge>
                        {candidate.score_ecole === 15
                          ? <p className="text-xs text-green-600 mt-2">✅ Établissement reconnu — +15 pts</p>
                          : <p className="text-xs text-slate-400 mt-2">Établissement non reconnu — 0 pt</p>
                        }
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}