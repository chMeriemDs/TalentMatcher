import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  company: string;
  poste?: string;
  notif_nouveaux_candidats?: boolean;
  notif_candidats_selectionnes?: boolean;
  notif_questionnaires?: boolean;
  deux_facteurs?: boolean;
  is_admin?: boolean;
}

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, company: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // ← Recharge toujours depuis le backend au démarrage
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    api.get('/auth/me/', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        localStorage.setItem('talentmatcher_user', JSON.stringify(res.data));
        setUser(res.data);
      })
      .catch(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('talentmatcher_user');
        setUser(null);
      });
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await api.post('/auth/login/', { email, password });
      const { access, refresh } = response.data;

      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);

      // ← Récupère les données fraîches du bon user
      const meResponse = await api.get('/auth/me/', {
        headers: { Authorization: `Bearer ${access}` }
      });
      const freshUser = meResponse.data;

      localStorage.setItem('talentmatcher_user', JSON.stringify(freshUser));
      setUser(freshUser);

      return true;
    } catch (error) {
      return false;
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    company: string
  ): Promise<boolean> => {
    try {
      await api.post('/auth/register/', {
        name,
        email,
        password,
        password2: password,
        company,
      });
      return true;
    } catch (error) {
      return false;
    }
  };

  // ← logout envoie le refresh token au backend pour vider la session Django
  const logout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    const access  = localStorage.getItem('access_token');

    try {
      await api.post('/auth/logout/',
        { refresh },
        { headers: { Authorization: `Bearer ${access}` } }
      );
    } catch {}

    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('talentmatcher_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      setUser,
      isAuthenticated: !!user,
      login,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}