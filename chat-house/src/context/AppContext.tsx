import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Group, AppNotification, AppSettings } from '../types/index.ts';
import { translations, Language } from '../utils/i18n.ts';
import { signOutFirebase } from '../firebase.ts';

export type NavTab = 
  | 'chats' 
  | 'groups' 
  | 'social' 
  | 'leaderboard' 
  | 'bot' 
  | 'admin' 
  | 'logs' 
  | 'developer' 
  | 'workspace'
  | 'profile' 
  | 'settings';

export type ChatThemeId = 'telegram' | 'ocean' | 'forest' | 'warm' | 'slate';

interface AppContextType {
  user: User | null;
  token: string | null;
  lang: Language;
  t: typeof translations['en'];
  activeTab: NavTab;
  activeGroupId: string | null;
  activeDmUserId: string | null;
  chatTheme: ChatThemeId;
  chatWallpaper: string;
  chatWallpaperDim: number;
  groups: Group[];
  notifications: AppNotification[];
  settings: AppSettings | null;
  unreadNotifsCount: number;
  miniProfileUser: User | null;
  isAuthModalOpen: boolean;
  isPollRequestModalOpen: boolean;
  isCreateGroupModalOpen: boolean;
  setLang: (l: Language) => void;
  setActiveTab: (tab: NavTab) => void;
  setActiveGroupId: (id: string | null) => void;
  setActiveDmUserId: (id: string | null) => void;
  setChatTheme: (theme: ChatThemeId) => void;
  setChatWallpaper: (dataUrl: string) => void;
  setChatWallpaperDim: (dim: number) => void;
  openDmWithUser: (userId: string) => void;
  setMiniProfileUser: (u: User | null) => void;
  setIsAuthModalOpen: (open: boolean) => void;
  setIsPollRequestModalOpen: (open: boolean) => void;
  setIsCreateGroupModalOpen: (open: boolean) => void;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  refreshGroups: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  fetchSettings: () => Promise<void>;
  openMiniProfileByIdentifier: (identifier: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('ch_token'));
  const [user, setUser] = useState<User | null>(null);
  const [lang, setLangState] = useState<Language>(() => (localStorage.getItem('ch_lang') as Language) || 'en');
  const [activeTab, setActiveTab] = useState<NavTab>('chats');
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeDmUserId, setActiveDmUserId] = useState<string | null>(null);
  const [chatTheme, setChatThemeState] = useState<ChatThemeId>(
    () => (localStorage.getItem('ch_chat_theme') as ChatThemeId) || 'telegram'
  );
  const [chatWallpaper, setChatWallpaperState] = useState<string>(
    () => localStorage.getItem('ch_chat_wallpaper') || ''
  );
  const [chatWallpaperDim, setChatWallpaperDimState] = useState<number>(() => {
    const raw = Number(localStorage.getItem('ch_chat_wallpaper_dim'));
    return Number.isFinite(raw) && raw >= 0 && raw <= 0.85 ? raw : 0.35;
  });
  const [groups, setGroups] = useState<Group[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [miniProfileUser, setMiniProfileUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isPollRequestModalOpen, setIsPollRequestModalOpen] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);

  const t = translations[lang];

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('ch_lang', newLang);
  };

  const setChatTheme = (theme: ChatThemeId) => {
    setChatThemeState(theme);
    localStorage.setItem('ch_chat_theme', theme);
  };

  const setChatWallpaper = (dataUrl: string) => {
    setChatWallpaperState(dataUrl);
    try {
      if (dataUrl) localStorage.setItem('ch_chat_wallpaper', dataUrl);
      else localStorage.removeItem('ch_chat_wallpaper');
    } catch {
      // Ignore quota exceeded gracefully while keeping in-memory wallpaper active
    }
  };

  const setChatWallpaperDim = (dim: number) => {
    const clamped = Math.max(0, Math.min(0.85, dim));
    setChatWallpaperDimState(clamped);
    localStorage.setItem('ch_chat_wallpaper_dim', String(clamped));
  };

  const openDmWithUser = (userId: string) => {
    setActiveDmUserId(userId);
    setActiveTab('chats');
    setMiniProfileUser(null);
  };

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('ch_token', newToken);
    setIsAuthModalOpen(false);
  };

  const logout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
    await signOutFirebase();
    setToken(null);
    setUser(null);
    localStorage.removeItem('ch_token');
  };

  const updateUser = (updated: User) => {
    setUser(updated);
  };

  // Fetch current user from session token
  const fetchMe = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        // Session invalid
        setToken(null);
        setUser(null);
        localStorage.removeItem('ch_token');
      }
    } catch (err) {
      console.error('fetchMe error:', err);
    }
  }, [token]);

  // Fetch groups
  const refreshGroups = useCallback(async () => {
    try {
      const res = await fetch('/api/groups');
      if (res.ok) {
        const data = await res.json();
        setGroups(data.groups || []);
        if (!activeGroupId && data.groups && data.groups.length > 0) {
          setActiveGroupId(data.groups[0].id);
        }
      }
    } catch (err) {
      console.error('fetchGroups error:', err);
    }
  }, [activeGroupId]);

  // Fetch notifications
  const refreshNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('fetchNotifs error:', err);
    }
  }, [token]);

  // Fetch central settings
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
      }
    } catch (err) {
      console.error('fetchSettings error:', err);
    }
  }, []);

  // Open Mini Profile by ID or username
  const openMiniProfileByIdentifier = async (identifier: string) => {
    try {
      const res = await fetch(`/api/users/${identifier}`);
      if (res.ok) {
        const data = await res.json();
        setMiniProfileUser(data.user);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  useEffect(() => {
    fetchMe();
    refreshGroups();
    fetchSettings();
  }, [fetchMe, refreshGroups, fetchSettings]);

  useEffect(() => {
    if (token) {
      refreshNotifications();
      const interval = setInterval(() => {
        refreshNotifications();
        refreshGroups();
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [token, refreshNotifications, refreshGroups]);

  const unreadNotifsCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        lang,
        t,
        activeTab,
        activeGroupId,
        activeDmUserId,
        chatTheme,
        chatWallpaper,
        chatWallpaperDim,
        groups,
        notifications,
        settings,
        unreadNotifsCount,
        miniProfileUser,
        isAuthModalOpen,
        isPollRequestModalOpen,
        isCreateGroupModalOpen,
        setLang,
        setActiveTab,
        setActiveGroupId,
        setActiveDmUserId,
        setChatTheme,
        setChatWallpaper,
        setChatWallpaperDim,
        openDmWithUser,
        setMiniProfileUser,
        setIsAuthModalOpen,
        setIsPollRequestModalOpen,
        setIsCreateGroupModalOpen,
        login,
        logout,
        updateUser,
        refreshGroups,
        refreshNotifications,
        fetchSettings,
        openMiniProfileByIdentifier,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
