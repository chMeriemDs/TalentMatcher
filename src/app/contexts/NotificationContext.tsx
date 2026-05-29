import { createContext, useContext, useState, ReactNode } from 'react';
import { UserPlus, Camera, Github, LucideIcon } from 'lucide-react';

export interface AppNotification {
  id: string;
  icon: LucideIcon;
  label: string;
  desc: string;
  time: string;
  color: string;
  read: boolean;
}

interface NotificationContextType {
  notifications: AppNotification[];
  pushNotif: (notif: Omit<AppNotification, 'id' | 'time' | 'read'>) => void;
  dismiss: (id: string) => void;
  dismissAll: () => void;
  unreadCount: number;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const pushNotif = (notif: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: Date.now().toString(),
      time: 'À l\'instant',
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 19)]); // max 20
  };

  const dismiss = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const dismissAll = () => setNotifications([]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, pushNotif, dismiss, dismissAll, unreadCount }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}

// Helpers prêts à l'emploi pour chaque type d'import
export const notifTemplates = {
  pdf: (name: string) => ({
    icon: UserPlus,
    label: 'Nouveau candidat (PDF)',
    desc: `${name} importé avec succès`,
    color: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-950',
  }),
  ocr: (name: string) => ({
    icon: Camera,
    label: 'Nouveau candidat (OCR)',
    desc: `${name} extrait par OCR`,
    color: 'text-green-600 bg-green-50 dark:bg-green-950',
  }),
  github: (username: string) => ({
    icon: Github,
    label: 'Nouveau candidat (GitHub)',
    desc: `Profil @${username} importé`,
    color: 'text-slate-700 bg-slate-100 dark:bg-slate-800',
  }),
};