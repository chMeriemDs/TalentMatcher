import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";

const stats = [
  { value: "10x", label: "Plus rapide que le recrutement traditionnel" },
  { value: "94%", label: "Précision du matching IA" },
  { value: "3 min", label: "Pour importer et scorer un CV" },
  { value: "500+", label: "Entreprises font confiance à TalentMatcher" },
];

const features = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
      </svg>
    ),
    title: "Import Intelligent CV",
    desc: "Importez des PDF, images scannées ou profils GitHub. Notre IA extrait automatiquement compétences, expériences et formations.",
    badge: "PDFMiner · Groq Vision · GitHub API",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
      </svg>
    ),
    title: "Scoring IA Unifié",
    desc: "Un score sur 100 pts décomposé : Compétences /40 · Expérience /25 · École /15 · Langues /10 · Soft Skills /10.",
    badge: "Formule transparente & configurable",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
      </svg>
    ),
    title: "Recherche Sémantique RAG",
    desc: "Posez votre besoin en langage naturel. Le pipeline RAG (FAISS + BERT + Groq) retrouve les profils les plus pertinents.",
    badge: "llama-3.3-70b · Sentence-BERT · FAISS",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
      </svg>
    ),
    title: "Métriques & Rapports",
    desc: "Suivez MRR, NDCG@10, Précision@5. Exportez vos rapports KPI en PDF avec graphiques détaillés.",
    badge: "Radar chart · Export PDF · Analytics",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
      </svg>
    ),
    title: "Gestion des Offres",
    desc: "Créez vos offres, définissez vos pondérations RH, lancez le matching automatique et gérez le cycle de vie complet.",
    badge: "CRUD · Matching RAG · Pondérations",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/>
      </svg>
    ),
    title: "Évaluations RH",
    desc: "Notez vos candidats 1 à 5 étoiles, ajoutez des commentaires contextuels, consultez l'historique des évaluations.",
    badge: "Notes · Commentaires · Historique",
  },
];

const steps = [
  { num: "01", title: "Importez vos CV", desc: "PDF, image, ou GitHub — l'IA extrait tout automatiquement en moins de 3 minutes." },
  { num: "02", title: "L'IA score & classe", desc: "Chaque candidat reçoit un score détaillé sur 100 points selon vos critères configurables." },
  { num: "03", title: "Recherchez en langage naturel", desc: "\"Développeur Python senior avec expérience cloud\" — le RAG trouve les meilleurs profils instantanément." },
  { num: "04", title: "Décidez & exportez", desc: "Évaluez, commentez et exportez vos rapports de recrutement en un clic." },
];

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const { ref, visible } = useInView();
  useEffect(() => {
    if (!visible) return;
    let start = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [visible, target]);
  return <span ref={ref}>{count}{suffix}</span>;
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const heroSection = useInView(0.1);
  const statsSection = useInView(0.1);
  const featuresSection = useInView(0.1);
  const stepsSection = useInView(0.1);
  const ctaSection = useInView(0.1);

  return (
    <div style={{ fontFamily: "'DM Sans', 'Sora', sans-serif", background: "#0d1525", color: "#e8edf5", minHeight: "100vh", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0d1525; }
        ::-webkit-scrollbar-thumb { background: #3d4fd4; border-radius: 3px; }

        .nav-link {
          color: #94a3b8; font-size: 0.9rem; text-decoration: none; font-weight: 500;
          transition: color 0.2s; letter-spacing: 0.01em;
        }
        .nav-link:hover { color: #e8edf5; }

        .btn-primary {
          background: linear-gradient(135deg, #4f5fe8 0%, #7c3aed 100%);
          color: #fff; border: none; border-radius: 10px;
          padding: 0.75rem 1.75rem; font-size: 0.95rem; font-weight: 600;
          cursor: pointer; transition: all 0.25s; letter-spacing: 0.02em;
          font-family: inherit; position: relative; overflow: hidden;
        }
        .btn-primary::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, #6571f0 0%, #9051f5 100%);
          opacity: 0; transition: opacity 0.25s;
        }
        .btn-primary:hover::after { opacity: 1; }
        .btn-primary span { position: relative; z-index: 1; }

        .btn-outline {
          background: transparent; color: #94a3b8; border: 1px solid #2a3550;
          border-radius: 10px; padding: 0.75rem 1.75rem; font-size: 0.95rem; font-weight: 500;
          cursor: pointer; transition: all 0.25s; font-family: inherit;
        }
        .btn-outline:hover { border-color: #4f5fe8; color: #e8edf5; background: rgba(79,95,232,0.05); }

        .feature-card {
          background: linear-gradient(145deg, #141e35 0%, #111827 100%);
          border: 1px solid #1e2d4a; border-radius: 16px; padding: 2rem;
          transition: all 0.3s; position: relative; overflow: hidden;
        }
        .feature-card::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
          background: linear-gradient(90deg, transparent, rgba(79,95,232,0.5), transparent);
          opacity: 0; transition: opacity 0.3s;
        }
        .feature-card:hover { border-color: #2d3f6e; transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
        .feature-card:hover::before { opacity: 1; }

        .step-number {
          font-family: 'Sora', sans-serif; font-size: 4.5rem; font-weight: 800;
          background: linear-gradient(135deg, #1e2d4a, #2a3f70);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          line-height: 1; user-select: none;
        }

        .glow-orb {
          position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none;
        }

        .badge {
          display: inline-block; background: rgba(79,95,232,0.12); border: 1px solid rgba(79,95,232,0.25);
          color: #7c8ef0; font-size: 0.72rem; font-weight: 600; padding: 0.3rem 0.75rem;
          border-radius: 100px; letter-spacing: 0.04em; margin-top: 1.2rem;
        }

        .hero-tag {
          display: inline-flex; align-items: center; gap: 0.5rem;
          background: rgba(79,95,232,0.1); border: 1px solid rgba(79,95,232,0.3);
          color: #7c8ef0; font-size: 0.8rem; font-weight: 600; padding: 0.4rem 1rem;
          border-radius: 100px; letter-spacing: 0.05em; margin-bottom: 2rem;
        }
        .hero-tag-dot { width: 6px; height: 6px; background: #4f5fe8; border-radius: 50%; animation: pulse 2s infinite; }

        @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.8); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(32px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }

        .animate-fadeUp { animation: fadeUp 0.7s ease both; }
        .animate-fadeIn { animation: fadeIn 0.7s ease both; }
        .d1 { animation-delay: 0.1s; }
        .d2 { animation-delay: 0.2s; }
        .d3 { animation-delay: 0.3s; }
        .d4 { animation-delay: 0.4s; }
        .d5 { animation-delay: 0.5s; }
        .d6 { animation-delay: 0.6s; }

        .stat-card {
          background: linear-gradient(145deg, #141e35, #111827);
          border: 1px solid #1e2d4a; border-radius: 14px; padding: 1.75rem;
          text-align: center; transition: border-color 0.3s;
        }
        .stat-card:hover { border-color: #3d4fd4; }

        .cta-card {
          background: linear-gradient(135deg, #1a2340 0%, #141e35 50%, #1a1a3e 100%);
          border: 1px solid #2a3560; border-radius: 24px; padding: 5rem 3rem;
          text-align: center; position: relative; overflow: hidden;
        }

        .grid-lines {
          position: absolute; inset: 0; opacity: 0.04;
          background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px);
          background-size: 60px 60px;
        }

        .nav-scrolled {
          background: rgba(13,21,37,0.92) !important;
          backdrop-filter: blur(20px) !important;
          border-bottom: 1px solid rgba(30,45,74,0.8) !important;
        }

        .logo-icon {
          width: 36px; height: 36px; background: linear-gradient(135deg, #4f5fe8, #7c3aed);
          border-radius: 9px; display: flex; align-items: center; justify-content: center;
        }

        .section-label {
          display: inline-block; color: #4f5fe8; font-size: 0.8rem; font-weight: 700;
          letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem;
        }

        .hero-visual {
          background: linear-gradient(145deg, #141e35, #0f1a2e);
          border: 1px solid #1e2d4a; border-radius: 20px; padding: 1.5rem;
          animation: float 6s ease-in-out infinite;
          box-shadow: 0 40px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(79,95,232,0.1);
        }

        .score-bar-fill {
          height: 6px; border-radius: 3px;
          background: linear-gradient(90deg, #4f5fe8, #7c3aed);
          transition: width 1.5s ease;
        }

        .candidate-row {
          display: flex; align-items: center; gap: 1rem; padding: 0.85rem 1rem;
          border-radius: 10px; margin-bottom: 0.5rem;
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
        }

        .avatar { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 700; flex-shrink: 0; }
      `}</style>

      {/* NAVBAR */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        padding: "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between",
        transition: "all 0.3s", background: "transparent", borderBottom: "1px solid transparent",
      }} className={scrolled ? "nav-scrolled" : ""}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div className="logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
            </svg>
          </div>
          <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: "1.1rem", letterSpacing: "-0.02em" }}>TalentMatcher</span>
        </div>
        <div style={{ display: "flex", gap: "2.5rem", alignItems: "center" }} className="desktop-nav">
          {["Fonctionnalités", "Comment ça marche", "Métriques", "À propos"].map(l => (
            <a key={l} href="#" className="nav-link">{l}</a>
          ))}
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button className="btn-outline" onClick={() => navigate("/login")} style={{ padding: "0.6rem 1.25rem", fontSize: "0.875rem" }}>Se connecter</button>
          <button className="btn-primary" onClick={() => navigate("/login")} style={{ padding: "0.6rem 1.25rem", fontSize: "0.875rem" }}><span>Commencer →</span></button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", position: "relative", padding: "8rem 2rem 4rem", maxWidth: "1280px", margin: "0 auto" }}>
        <div className="glow-orb" style={{ width: 600, height: 600, background: "rgba(79,95,232,0.12)", top: -100, right: -150 }} />
        <div className="glow-orb" style={{ width: 400, height: 400, background: "rgba(124,58,237,0.08)", bottom: 50, left: -100 }} />

        <div style={{ flex: 1, maxWidth: 620 }} ref={heroSection.ref}>
          {heroSection.visible && <>
            <div className="hero-tag animate-fadeUp d1">
              <span className="hero-tag-dot" />
              Plateforme RH Intelligente · Powered by Groq AI
            </div>
            <h1 className="animate-fadeUp d2" style={{ fontFamily: "'Sora', sans-serif", fontSize: "clamp(2.5rem, 5vw, 3.8rem)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em", marginBottom: "1.5rem" }}>
              Trouvez les{" "}
              <span style={{ background: "linear-gradient(135deg, #4f5fe8 30%, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                meilleurs talents
              </span>
              {" "}plus rapidement.
            </h1>
            <p className="animate-fadeUp d3" style={{ fontSize: "1.15rem", color: "#94a3b8", lineHeight: 1.7, marginBottom: "2.5rem", fontWeight: 400 }}>
              TalentMatcher automatise l'analyse de CV, le scoring candidats et la recherche sémantique. Importez, scorez, et matchez en quelques minutes avec la puissance de l'IA.
            </p>
            <div className="animate-fadeUp d4" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "3rem" }}>
              <button className="btn-primary" onClick={() => navigate("/login")} style={{ padding: "0.9rem 2rem", fontSize: "1rem" }}><span>Accéder à la plateforme →</span></button>
              <button className="btn-outline" style={{ padding: "0.9rem 2rem", fontSize: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                Voir la démo
              </button>
            </div>
            <div className="animate-fadeUp d5" style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
              {[["✓ Gratuit pour commencer", ""], ["✓ Aucune carte requise", ""], ["✓ Accès RH réservé", ""]].map(([t]) => (
                <span key={t} style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 500 }}>{t}</span>
              ))}
            </div>
          </>}
        </div>

        {/* Hero Visual */}
        {heroSection.visible && (
          <div className="animate-fadeIn d4" style={{ flex: 1, maxWidth: 480, marginLeft: "4rem", display: "flex", justifyContent: "center" }}>
            <div className="hero-visual" style={{ width: "100%", maxWidth: 420 }}>
              <div style={{ marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: 600 }}>RÉSULTATS RAG · Offre #42</span>
                <span style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", fontSize: "0.72rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "100px" }}>3 matchs</span>
              </div>
              {[
                { name: "Amira B.", score: 91, role: "Senior Dev React", color: "#4f5fe8", initials: "AB" },
                { name: "Karim M.", score: 84, role: "Lead Frontend", color: "#7c3aed", initials: "KM" },
                { name: "Sarra T.", score: 78, role: "Dev TypeScript", color: "#0ea5e9", initials: "ST" },
              ].map((c, i) => (
                <div key={i} className="candidate-row">
                  <div className="avatar" style={{ background: `${c.color}22`, color: c.color }}>{c.initials}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{c.name}</span>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: c.color }}>{c.score}/100</span>
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", marginBottom: "0.4rem" }}>{c.role}</div>
                    <div style={{ height: 6, background: "#1e2d4a", borderRadius: 3 }}>
                      <div className="score-bar-fill" style={{ width: `${c.score}%`, background: `linear-gradient(90deg, ${c.color}, ${c.color}aa)` }} />
                    </div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: "rgba(79,95,232,0.08)", border: "1px solid rgba(79,95,232,0.2)", borderRadius: 10 }}>
                <div style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "0.35rem" }}>Requête IA</div>
                <div style={{ fontSize: "0.82rem", color: "#94a3b8", fontStyle: "italic" }}>"Développeur React senior avec TypeScript et expérience startup"</div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* STATS */}
      <section style={{ padding: "4rem 2rem", maxWidth: "1280px", margin: "0 auto" }} ref={statsSection.ref}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.25rem" }}>
          {statsSection.visible && stats.map((s, i) => (
            <div key={i} className={`stat-card animate-fadeUp d${i + 1}`}>
              <div style={{ fontFamily: "'Sora', sans-serif", fontSize: "2.5rem", fontWeight: 800, background: "linear-gradient(135deg, #e8edf5, #94a3b8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", marginBottom: "0.5rem" }}>
                {s.value}
              </div>
              <div style={{ fontSize: "0.85rem", color: "#64748b", lineHeight: 1.5 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "6rem 2rem", maxWidth: "1280px", margin: "0 auto" }} ref={featuresSection.ref}>
        {featuresSection.visible && (
          <>
            <div className="animate-fadeUp d1" style={{ textAlign: "center", marginBottom: "4rem" }}>
              <div className="section-label">Fonctionnalités</div>
              <h2 style={{ fontFamily: "'Sora', sans-serif", fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)", fontWeight: 700, letterSpacing: "-0.025em", marginBottom: "1rem" }}>
                Tout ce dont vous avez besoin pour recruter avec l'IA
              </h2>
              <p style={{ color: "#64748b", fontSize: "1.05rem", maxWidth: 560, margin: "0 auto" }}>
                De l'import du CV à la décision finale, TalentMatcher automatise chaque étape du processus de recrutement.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.25rem" }}>
              {features.map((f, i) => (
                <div key={i} className={`feature-card animate-fadeUp d${(i % 3) + 1}`}>
                  <div style={{ color: "#4f5fe8", marginBottom: "1.25rem" }}>{f.icon}</div>
                  <h3 style={{ fontFamily: "'Sora', sans-serif", fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.75rem", letterSpacing: "-0.01em" }}>{f.title}</h3>
                  <p style={{ color: "#64748b", fontSize: "0.88rem", lineHeight: 1.7 }}>{f.desc}</p>
                  <div className="badge">{f.badge}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: "6rem 2rem", maxWidth: "1280px", margin: "0 auto", position: "relative" }} ref={stepsSection.ref}>
        <div className="glow-orb" style={{ width: 500, height: 500, background: "rgba(79,95,232,0.07)", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
        {stepsSection.visible && (
          <>
            <div className="animate-fadeUp d1" style={{ textAlign: "center", marginBottom: "4rem" }}>
              <div className="section-label">Comment ça marche</div>
              <h2 style={{ fontFamily: "'Sora', sans-serif", fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)", fontWeight: 700, letterSpacing: "-0.025em" }}>
                Opérationnel en 4 étapes
              </h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "2rem", position: "relative" }}>
              {steps.map((s, i) => (
                <div key={i} className={`animate-fadeUp d${i + 1}`} style={{ position: "relative" }}>
                  <div className="step-number">{s.num}</div>
                  <div style={{ width: 40, height: 2, background: "linear-gradient(90deg, #4f5fe8, transparent)", margin: "1rem 0" }} />
                  <h3 style={{ fontFamily: "'Sora', sans-serif", fontSize: "1rem", fontWeight: 700, marginBottom: "0.65rem", letterSpacing: "-0.01em" }}>{s.title}</h3>
                  <p style={{ color: "#64748b", fontSize: "0.87rem", lineHeight: 1.7 }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* STACK TECHNIQUE */}
      <section style={{ padding: "4rem 2rem", maxWidth: "1280px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div className="section-label">Stack Technique</div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          {["React + TypeScript", "Django 5 + DRF", "MongoDB", "Groq llama-3.3-70b", "Sentence-BERT", "FAISS", "JWT + OAuth2", "TailwindCSS"].map(t => (
            <div key={t} style={{ background: "#141e35", border: "1px solid #1e2d4a", color: "#94a3b8", padding: "0.5rem 1.1rem", borderRadius: 8, fontSize: "0.82rem", fontWeight: 500, letterSpacing: "0.01em" }}>{t}</div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "6rem 2rem", maxWidth: "900px", margin: "0 auto" }} ref={ctaSection.ref}>
        {ctaSection.visible && (
          <div className="cta-card animate-fadeUp d1">
            <div className="grid-lines" />
            <div className="glow-orb" style={{ width: 400, height: 400, background: "rgba(79,95,232,0.15)", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
            <div style={{ position: "relative", zIndex: 1 }}>
              <div className="section-label">Prêt à commencer ?</div>
              <h2 className="animate-fadeUp d2" style={{ fontFamily: "'Sora', sans-serif", fontSize: "clamp(2rem, 4vw, 3rem)", fontWeight: 800, letterSpacing: "-0.03em", marginBottom: "1.25rem" }}>
                Transformez votre processus de recrutement dès aujourd'hui
              </h2>
              <p className="animate-fadeUp d3" style={{ color: "#64748b", fontSize: "1.05rem", marginBottom: "2.5rem", maxWidth: 480, margin: "0 auto 2.5rem" }}>
                Rejoignez les équipes RH qui recrutent plus vite, plus justement, grâce à l'intelligence artificielle.
              </p>
              <div className="animate-fadeUp d4" style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
                <button className="btn-primary" onClick={() => navigate("/login")} style={{ padding: "1rem 2.25rem", fontSize: "1rem" }}><span>Accéder à TalentMatcher →</span></button>
                <button className="btn-outline" style={{ padding: "1rem 2.25rem", fontSize: "1rem" }}>En savoir plus</button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid #1e2d4a", padding: "2.5rem 2rem", maxWidth: "1280px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div className="logo-icon" style={{ width: 30, height: 30 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
            </svg>
          </div>
          <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: "0.95rem" }}>TalentMatcher</span>
          <span style={{ color: "#2a3550", fontSize: "0.85rem" }}>· Accès réservé aux utilisateurs RH</span>
        </div>
        <div style={{ color: "#2a3550", fontSize: "0.82rem" }}>© 2026 TalentMatcher. Tous droits réservés.</div>
      </footer>
    </div>
  );
}