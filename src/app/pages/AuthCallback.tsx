import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';

export function AuthCallback() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    const params  = new URLSearchParams(window.location.search);
    const access  = params.get('access');
    const refresh = params.get('refresh');
    const error   = params.get('error');

    if (error || !access || !refresh) {
      navigate('/login?error=auth_failed', { replace: true });
      return;
    }

    // Stocke les tokens
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);

    // Récupère les infos du user connecté
    fetch('http://127.0.0.1:8000/api/auth/me/', {
      headers: { Authorization: `Bearer ${access}` }
    })
      .then(r => {
        if (!r.ok) throw new Error('Token invalide');
        return r.json();
      })
      .then(user => {
        localStorage.setItem('talentmatcher_user', JSON.stringify(user));
        setUser(user);  // ← met à jour le contexte immédiatement
        navigate('/app', { replace: true });
      })
      .catch(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login?error=auth_failed', { replace: true });
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-white text-lg">Connexion en cours...</p>
        <p className="text-slate-400 text-sm mt-2">Veuillez patienter...</p>
      </div>
    </div>
  );
}