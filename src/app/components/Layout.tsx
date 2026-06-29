import { Outlet, Link, useLocation, useNavigate } from "react-router";
import {
  LayoutDashboard, Users, Briefcase, Search, ClipboardCheck,
  BarChart3, Settings, Upload, LogOut, BarChart2,
  Sun, Moon, Bell, X, Shield, FileBarChart, UserCog
} from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useNotifications } from "../contexts/NotificationContext";
import { useState, useRef, useEffect } from "react";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard",       path: "/app" },
  { icon: Users,           label: "Candidats",       path: "/app/candidats" },
  { icon: Briefcase,       label: "Offres d'emploi", path: "/app/offres" },
  { icon: Search,          label: "Recherche IA",    path: "/app/recherche" },
  { icon: ClipboardCheck,  label: "Évaluations",     path: "/app/evaluations" },
  { icon: BarChart3,       label: "Résultats Éval.", path: "/app/evaluations/resultats" },
  { icon: Upload,          label: "Import",          path: "/app/import" },
  { icon: BarChart3,       label: "Scoring",         path: "/app/scoring" },
  { icon: BarChart3,       label: "Rapports",        path: "/app/rapports" },
  { icon: Settings,        label: "Paramètres",      path: "/app/parametres" },
  { icon: BarChart2,       label: "Métriques RAG",   path: "/app/metriques" },
];

const adminNavItems = [
  { icon: UserCog,      label: "Utilisateurs",    path: "/app/admin/utilisateurs" },
  { icon: Shield,       label: "Dashboard Admin", path: "/app/admin/dashboard" },
  { icon: FileBarChart, label: "Rapports Admin",  path: "/app/admin/rapports" },
];

export function Layout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, logout }                         = useAuth();
  const { isDark, toggleTheme }                  = useTheme();
  const { notifications, dismiss, dismissAll, unreadCount } = useNotifications();

  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="flex h-screen bg-[#F9FAFB] dark:bg-slate-950 transition-colors duration-300">

      {/* ── Sidebar ─────────────────────────────────── */}
      <aside className="w-60 bg-[#1E293B] dark:bg-slate-900 text-white flex flex-col fixed h-full transition-colors duration-300">
        <div className="p-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg">TalentMatcher</span>
          </div>
        </div>

        <nav className="flex-1 px-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-colors ${
                  isActive ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-700 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-sm">{item.label}</span>
              </Link>
            );
          })}
          {user?.is_admin && (
            <>
              <div className="px-3 pt-4 pb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Administration
              </div>
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.path} to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-colors ${
                      isActive ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-700 hover:text-white"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-indigo-500 text-white font-semibold">
                {user?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'TM'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user?.name || 'Utilisateur'}</div>
              <div className="text-xs text-slate-400 truncate">{user?.poste || user?.role || 'RH Manager'}</div>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded-lg transition-colors text-sm">
            <LogOut className="w-4 h-4" /><span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────── */}
      <div className="flex-1 ml-60 flex flex-col min-h-0">

        {/* Header */}
        <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/60 flex items-center justify-end gap-3 px-6 sticky top-0 z-30 transition-colors duration-300">

          {/* Dark mode toggle */}
          <button onClick={toggleTheme}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all"
            title={isDark ? 'Mode clair' : 'Mode sombre'}>
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Cloche */}
          <div className="relative" ref={bellRef}>
            <button onClick={() => setBellOpen(v => !v)}
              className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all"
              title="Notifications">
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 ring-2 ring-white dark:ring-slate-900 animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">

                {/* Header dropdown */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
                    {unreadCount > 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <button onClick={dismissAll} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
                      Tout effacer
                    </button>
                  )}
                </div>

                {/* Liste */}
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-400 dark:text-slate-600">
                      <Bell className="w-8 h-8 mb-2 opacity-40" />
                      <p className="text-sm">Aucune notification</p>
                      <p className="text-xs mt-1 text-center px-4">Les imports apparaîtront ici en temps réel</p>
                    </div>
                  ) : (
                    notifications.map(n => {
                      const Icon = n.icon;
                      return (
                        <div key={n.id} className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 group transition-colors">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${n.color}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{n.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{n.desc}</p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-600 mt-1">{n.time}</p>
                          </div>
                          <button onClick={() => dismiss(n.id)}
                            className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-slate-500 dark:hover:text-slate-300 transition-all mt-0.5">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <Link to="app/parametres" onClick={() => setBellOpen(false)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
                    Gérer les préférences →
                  </Link>
                  {!user?.notif_nouveaux_candidats && (
                    <span className="text-xs text-amber-600 dark:text-amber-400">Notifs désactivées</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Contenu */}
        <div className="flex-1 overflow-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}