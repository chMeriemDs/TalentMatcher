import { Send, Bot, User, Sliders, Loader2, ExternalLink, Database, Brain, BarChart2, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router";

const API = "http://127.0.0.1:8000/api";

const POSTE_LABELS: Record<string, string> = {
  stagiaire_pfe:      "Stagiaire PFE",
  developpeur_senior: "Développeur Senior",
  data_scientist:     "Data Scientist",
  chef_projet:        "Chef de Projet",
  default:            "Profil par défaut",
};

const examplePrompts = [
  "Stagiaire PFE développeur Python avec Django",
  "Data Scientist expert Machine Learning et TensorFlow",
  "Ingénieur Full Stack React Node.js senior",
  "Développeur mobile Flutter 2 ans expérience",
];

interface Candidat {
  id: string;
  nom: string;
  prenom: string;
  niveau: string;
  etablissement: string;
  competences: string[];
  soft_skills: string[];
  experience_annees: number;
  score_global: number;
  score_match: number;
  score_semantique: number;
  score_llm: number;
  score_rh: number;
  raison: string;
  source: string;
}

interface SearchResult {
  analyse: string;
  resultats: Candidat[];
  total: number;
  mongo_query: Record<string, unknown>;
  poste_type: string;
  pondérations: Record<string, number>;
}

interface Message {
  role: "user" | "ai";
  text: string;
  result?: SearchResult;
}

type AllWeights = Record<string, Record<string, number>>;

function getMatchColor(score: number) {
  if (score >= 75) return "bg-green-500";
  if (score >= 50) return "bg-yellow-500";
  return "bg-red-400";
}

function getMatchLabel(score: number) {
  if (score >= 80) return { label: "Excellent", color: "text-green-600 bg-green-50" };
  if (score >= 65) return { label: "Bon",       color: "text-blue-600 bg-blue-50" };
  if (score >= 50) return { label: "Moyen",     color: "text-yellow-600 bg-yellow-50" };
  return { label: "Faible", color: "text-red-600 bg-red-50" };
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500 w-20 flex-shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs font-semibold text-slate-700 w-8 text-right">{Math.round(value)}</span>
    </div>
  );
}

export function AISearch() {
  const [messages, setMessages]           = useState<Message[]>([{
    role: "ai",
    text: "Bonjour ! Je suis votre assistant RAG de recrutement. Je combine FAISS, MongoDB et Groq LLM avec les pondérations RH configurées dans la page Scoring.",
  }]);
  const [input, setInput]                 = useState("");
  const [loading, setLoading]             = useState(false);
  const [selectedCandidat, setSelectedCandidat] = useState<Candidat | null>(null);

  // ── Pondérations depuis l'API ──────────────────
  const [allWeights, setAllWeights]       = useState<AllWeights>({});
  const [selectedPoste, setSelectedPoste] = useState("default");
  const [showWeights, setShowWeights]     = useState(false);
  const [weightsLoading, setWeightsLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Charger les pondérations au démarrage
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    fetch(`${API}/search/weights/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        setAllWeights(data);
        setWeightsLoading(false);
      })
      .catch(() => setWeightsLoading(false));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const currentWeights = allWeights[selectedPoste] || {};

  const handleSend = async () => {
    const query = input.trim();
    if (!query || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: query }]);
    setLoading(true);

    try {
      const token = localStorage.getItem("access_token");

      // ← Envoi des pondérations RH avec la requête
      const body: Record<string, unknown> = { query };
      if (Object.keys(currentWeights).length > 0) {
        body.weights = currentWeights;
      }

      const res = await fetch(`${API}/search/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data: SearchResult = await res.json();

      if (res.ok) {
        const top = data.resultats?.[0];
        setMessages(prev => [...prev, {
          role: "ai",
          text: `✅ ${data.total} candidats analysés. ${data.analyse} Meilleur match : ${top ? `${top.prenom} ${top.nom} (${top.score_match}%)` : "—"}`,
          result: data,
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: "ai",
          text: `❌ Erreur : ${(data as any).error}`,
        }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: "ai", text: "❌ Impossible de contacter le serveur." }]);
    } finally {
      setLoading(false);
    }
  };

  const lastResult = [...messages].reverse().find(m => m.result)?.result;

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Recherche IA — RAG</h1>
            <p className="text-sm text-slate-500 mt-1">FAISS · MongoDB · Groq LLM · Pondérations RH configurables</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100 flex items-center gap-1">
              <Brain className="w-3 h-3" /> Sentence-BERT
            </Badge>
            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 flex items-center gap-1">
              <Database className="w-3 h-3" /> FAISS
            </Badge>
            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 flex items-center gap-1">
              <BarChart2 className="w-3 h-3" /> Groq LLM
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden p-4 gap-4">
        {/* Chat */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Sélecteur de pondérations RH */}
          <div className="mb-3 bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-shrink-0">
              <Settings className="w-4 h-4 text-indigo-500" />
              <span className="text-sm font-medium text-slate-700">Pondérations RH :</span>
            </div>

            {weightsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
            ) : (
              <select
                value={selectedPoste}
                onChange={e => setSelectedPoste(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
              >
                {Object.keys(allWeights).map(key => (
                  <option key={key} value={key}>
                    {POSTE_LABELS[key] || key.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            )}

            {/* Afficher les pondérations actuelles */}
            <button
              onClick={() => setShowWeights(!showWeights)}
              className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
            >
              {showWeights ? "Masquer" : "Voir les poids"}
            </button>

            {Object.keys(currentWeights).length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {Object.entries(currentWeights)
                  .sort(([, a], [, b]) => b - a)
                  .map(([k, v]) => (
                    <span key={k} className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      v >= 5 ? "bg-red-100 text-red-700"
                      : v >= 4 ? "bg-orange-100 text-orange-700"
                      : v >= 3 ? "bg-yellow-100 text-yellow-700"
                      : "bg-slate-100 text-slate-600"
                    }`}>
                      {k} ×{v}
                    </span>
                  ))}
              </div>
            )}

            <Link to="/scoring" className="ml-auto text-xs text-slate-400 hover:text-indigo-600 flex items-center gap-1 transition-colors">
              <Settings className="w-3 h-3" /> Configurer
            </Link>
          </div>

          {/* Pondérations détaillées */}
          {showWeights && Object.keys(currentWeights).length > 0 && (
            <div className="mb-3 bg-indigo-50 border border-indigo-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-indigo-700 mb-2 uppercase tracking-wide">
                Pondérations actives — {POSTE_LABELS[selectedPoste] || selectedPoste}
              </p>
              <div className="grid grid-cols-5 gap-2">
                {Object.entries(currentWeights).sort(([, a], [, b]) => b - a).map(([k, v]) => {
                  const total = Object.values(currentWeights).reduce((a, b) => a + b, 0);
                  const pct = Math.round((v / total) * 100);
                  return (
                    <div key={k} className="bg-white rounded-lg p-2 text-center border border-indigo-100">
                      <p className="text-xs text-slate-500 truncate">{k}</p>
                      <p className="text-lg font-bold text-indigo-600">×{v}</p>
                      <p className="text-xs text-slate-400">{pct}%</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-indigo-600 mt-2">
                ⚡ Ces pondérations seront transmises au LLM Groq pour scorer les candidats
              </p>
            </div>
          )}

          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 1 && (
                <div className="mb-2">
                  <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">Exemples</p>
                  <div className="flex flex-wrap gap-2">
                    {examplePrompts.map(p => (
                      <button key={p} onClick={() => setInput(p)}
                        className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100">
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "ai" && (
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-indigo-600" />
                    </div>
                  )}
                  <div className={`rounded-xl max-w-[85%] ${msg.role === "user"
                    ? "bg-indigo-600 text-white px-4 py-3"
                    : "bg-white border border-slate-200 px-4 py-3 shadow-sm"}`}>
                    <p className="text-sm">{msg.text}</p>

                    {msg.result && (
                      <div className="mt-3 p-2.5 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Pipeline RAG</p>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Database className="w-3 h-3 text-indigo-500" />
                          Query MongoDB : <code className="bg-slate-100 px-1 rounded text-xs">
                            {Object.keys(msg.result.mongo_query).length > 0
                              ? JSON.stringify(msg.result.mongo_query).slice(0, 50) + '...'
                              : 'Tous les candidats'}
                          </code>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Brain className="w-3 h-3 text-green-500" />
                          Poste détecté : <span className="font-medium">{POSTE_LABELS[msg.result.poste_type] || msg.result.poste_type}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Settings className="w-3 h-3 text-purple-500" />
                          Pondérations : {Object.entries(msg.result.pondérations).sort(([,a],[,b])=>b-a).map(([k,v])=>`${k}×${v}`).join(' · ')}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <BarChart2 className="w-3 h-3 text-amber-500" />
                          {msg.result.total} candidats scorés
                        </div>
                      </div>
                    )}

                    {msg.result?.resultats && msg.result.resultats.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Top 5</p>
                        {msg.result.resultats.slice(0, 5).map((c, idx) => {
                          const { label, color } = getMatchLabel(c.score_match);
                          return (
                            <button key={c.id} onClick={() => setSelectedCandidat(c)}
                              className="w-full flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors text-left">
                              <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                                {idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">{c.prenom} {c.nom}</p>
                                <p className="text-xs text-slate-500 truncate">{c.raison}</p>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${color}`}>
                                {c.score_match}% · {label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-slate-600" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />
                      <span className="text-sm text-slate-600 font-medium">Pipeline RAG en cours...</span>
                    </div>
                    <div className="space-y-1 text-xs text-slate-400">
                      <p>① LLM génère query MongoDB...</p>
                      <p>② Filtrage MongoDB + Embeddings BERT...</p>
                      <p>③ Recherche sémantique FAISS...</p>
                      <p>④ LLM score avec pondérations RH ({POSTE_LABELS[selectedPoste]})...</p>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </CardContent>

            <div className="p-4 border-t border-slate-100">
              <div className="flex gap-2">
                <Input placeholder="Décrivez le profil recherché en langage naturel..."
                  value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSend()}
                  disabled={loading} className="flex-1" />
                <Button onClick={handleSend} disabled={loading || !input.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Pondérations <strong>{POSTE_LABELS[selectedPoste] || selectedPoste}</strong> actives · Entrée pour envoyer
              </p>
            </div>
          </Card>
        </div>

        {/* Panneau droit */}
        <div className="w-80 flex-shrink-0 flex flex-col gap-4 overflow-y-auto">
          {selectedCandidat && (
            <Card className="border-indigo-200">
              <CardHeader className="py-3 px-4 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Détail candidat</CardTitle>
                  <button onClick={() => setSelectedCandidat(null)} className="text-slate-400 hover:text-slate-600 text-xs">✕</button>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="font-semibold text-slate-900">{selectedCandidat.prenom} {selectedCandidat.nom}</p>
                  <p className="text-xs text-slate-500">{selectedCandidat.niveau} · {selectedCandidat.etablissement}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Décomposition du score</p>
                  <ScoreBar label="Sémantique" value={selectedCandidat.score_semantique} color="bg-indigo-500" />
                  <ScoreBar label="LLM Groq"   value={selectedCandidat.score_llm}        color="bg-amber-500" />
                  <ScoreBar label="Pondérations" value={selectedCandidat.score_rh}        color="bg-green-500" />
                  <div className="pt-1 border-t border-slate-100">
                    <ScoreBar label="Score final" value={selectedCandidat.score_match}    color="bg-indigo-600" />
                  </div>
                </div>
                {selectedCandidat.raison && (
                  <p className="text-xs text-slate-600 italic bg-slate-50 p-2 rounded">"{selectedCandidat.raison}"</p>
                )}
                <div className="flex flex-wrap gap-1">
                  {(selectedCandidat.competences || []).slice(0, 5).map(s => (
                    <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                  ))}
                </div>
                <Link to={`/candidats/${selectedCandidat.id}`}
                  className="flex items-center gap-1 text-xs text-indigo-600 hover:underline">
                  Voir profil complet <ExternalLink className="w-3 h-3" />
                </Link>
              </CardContent>
            </Card>
          )}

          {lastResult && (
            <Card>
              <CardHeader className="py-3 px-4 border-b border-slate-100">
                <CardTitle className="text-sm">Classement — {lastResult.total} candidats</CardTitle>
                <p className="text-xs text-slate-500 mt-1">
                  {POSTE_LABELS[lastResult.poste_type] || lastResult.poste_type}
                </p>
              </CardHeader>
              <CardContent className="p-3 space-y-2">
                {lastResult.resultats.map((c, idx) => {
                  const { label, color } = getMatchLabel(c.score_match);
                  return (
                    <button key={c.id} onClick={() => setSelectedCandidat(c)}
                      className={`w-full p-2.5 border rounded-lg hover:border-indigo-200 transition-colors text-left ${selectedCandidat?.id === c.id ? 'border-indigo-300 bg-indigo-50' : 'border-slate-100'}`}>
                      <div className="flex items-start gap-2 mb-1.5">
                        <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{c.prenom} {c.nom}</p>
                          <p className="text-xs text-slate-500 truncate">{c.niveau}</p>
                        </div>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${color}`}>
                          {c.score_match}%
                        </span>
                      </div>
                      <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${getMatchColor(c.score_match)}`}
                          style={{ width: `${c.score_match}%` }} />
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {!lastResult && (
            <Card>
              <CardContent className="py-12 flex flex-col items-center text-slate-400">
                <Sliders className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">Lance une recherche</p>
                <p className="text-xs mt-1 text-center">Le classement RAG apparaîtra ici</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}