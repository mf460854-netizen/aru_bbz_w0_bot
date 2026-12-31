/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Users,
  Newspaper,
  Trophy,
  Bot,
  ShieldCheck,
  FileText,
  Code2,
  User as UserIcon,
  Settings,
  Bell,
  Sun,
  Moon,
  Languages,
  Menu,
  X,
  LogIn,
  LayoutGrid,
} from 'lucide-react';
import { AppProvider, useApp, NavTab } from './context/AppContext.tsx';
import { Avatar } from './components/Avatar.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CreateGroupModal } from './components/CreateGroupModal.tsx';
import { PollRequestModal } from './components/PollRequestModal.tsx';
import { MiniProfileModal } from './components/MiniProfileModal.tsx';
import { NotificationsDrawer } from './components/NotificationsDrawer.tsx';
import { ChatView } from './components/ChatView.tsx';
import { GroupsView } from './components/GroupsView.tsx';
import { SocialFeedView } from './components/SocialFeedView.tsx';
import { LeaderboardView } from './components/LeaderboardView.tsx';
import { BotStudioView } from './components/BotStudioView.tsx';
import { AdminPanelView } from './components/AdminPanelView.tsx';
import { AuditLogsView } from './components/AuditLogsView.tsx';
import { DeveloperApiView } from './components/DeveloperApiView.tsx';
import { WorkspaceView } from './components/WorkspaceView.tsx';
import { ProfileSettingsView } from './components/ProfileSettingsView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { subscribeFirebaseAuth } from './firebase.ts';



const Shell: React.FC = () => {
  const {
    user,
    token,
    activeTab,
    setActiveTab,
    setActiveGroupId,
    refreshGroups,
    lang,
    setLang,
    t,
    unreadNotifsCount,
    setIsAuthModalOpen,
  } = useApp();

  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('ch_theme') === 'dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('ch_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ch_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = subscribeFirebaseAuth(() => {});
    return () => unsubscribe();
  }, []);

  // Auto-handle shareable group invite links: /?join=<inviteCode>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('join')?.trim();
    if (urlCode) {
      sessionStorage.setItem('ch_pending_invite', urlCode);
      window.history.replaceState({}, '', window.location.pathname);
    }
    const pendingCode = urlCode || sessionStorage.getItem('ch_pending_invite');
    if (!pendingCode) return;
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    sessionStorage.removeItem('ch_pending_invite');
    void fetch('/api/groups/join-by-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ inviteCode: pendingCode }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(async ({ ok, d }) => {
        if (ok) {
          await refreshGroups();
          if (d.pending) {
            showToast(lang === 'bn' ? 'জয়েন রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন অ্যাপ্রুভাল বাকি।' : d.message || 'Join request sent for approval!');
          } else if (d.group?.id) {
            setActiveGroupId(d.group.id);
            setActiveTab('chats');
            showToast(lang === 'bn' ? `"${d.group.name}" গ্রুপে যোগ দিয়েছেন!` : `Joined "${d.group.name}"!`);
          }
        } else {
          showToast(d.error || 'Invalid invite link.');
        }
      })
      .catch(() => showToast('Could not join invite link.'));
  }, [token]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chats', label: t.chats, icon: MessageSquare },
    { id: 'groups', label: t.groups, icon: Users },
    { id: 'social', label: t.socialFeed, icon: Newspaper },
    { id: 'leaderboard', label: t.leaderboard, icon: Trophy },
    { id: 'bot', label: t.botStudio, icon: Bot },
    { id: 'admin', label: t.adminPanel, icon: ShieldCheck },
    { id: 'logs', label: t.auditLogs, icon: FileText },
    { id: 'developer', label: t.apiPlatform, icon: Code2 },
    { id: 'workspace', label: t.workspace, icon: LayoutGrid },
    { id: 'profile', label: t.profile, icon: UserIcon },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  const handleSelectTab = (id: NavTab) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleSelectTab('chats')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            {t.appName}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          {user ? (
            <button
              type="button"
              onClick={() => handleSelectTab('profile')}
              className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
            >
              <Avatar src={user.avatarUrl} name={user.displayName} size="sm" isOnline={user.online} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{user.displayName}</div>
                <div className="text-[11px] text-slate-500 capitalize truncate">
                  {user.role} · {user.points} pts
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="w-full py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t.login} / {t.signUp}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50" onClick={() => setSidebarOpen(false)}>
          <aside
            className="w-64 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-lg font-bold tracking-tight">{t.appName}</span>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="p-1.5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {navItems.find((i) => i.id === activeTab)?.label || t.appName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Toggle language"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <Languages className="w-4 h-4" />
              <span>{t.switchLanguage}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Notifications"
                className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
            )}

            {!user && (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap transition-colors"
              >
                {t.login}
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 overflow-y-auto">
          {activeTab === 'chats' && <ChatView onToast={showToast} />}
          {activeTab === 'groups' && <GroupsView onToast={showToast} />}
          {activeTab === 'social' && <SocialFeedView onToast={showToast} />}
          {activeTab === 'leaderboard' && <LeaderboardView />}
          {activeTab === 'bot' && <BotStudioView onToast={showToast} />}
          {activeTab === 'admin' && <AdminPanelView onToast={showToast} />}
          {activeTab === 'logs' && <AuditLogsView />}
          {activeTab === 'developer' && <DeveloperApiView onToast={showToast} />}
          {activeTab === 'workspace' && <WorkspaceView onToast={showToast} />}
          {activeTab === 'profile' && (
            <ProfileSettingsView mode="profile" darkMode={darkMode} onToggleDarkMode={() => setDarkMode((d) => !d)} onToast={showToast} />
          )}
          {activeTab === 'settings' && (
            <ProfileSettingsView mode="settings" darkMode={darkMode} onToggleDarkMode={() => setDarkMode((d) => !d)} onToast={showToast} />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <AuthModal
        onSuccess={(name) => {
          setWelcomeName(name);
          setTimeout(() => setWelcomeName(null), 2600);
        }}
      />
      <CreateGroupModal onCreated={showToast} />
      <PollRequestModal onSubmitted={showToast} />
      <MiniProfileModal onAction={showToast} />
      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />

      {/* Welcome Banner */}
      {welcomeName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs pointer-events-none">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-8 py-6 text-center shadow-xl">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? `স্বাগতম, ${welcomeName}!` : `Welcome, ${welcomeName}!`}
            </h2>
            <p className="text-xs text-slate-500 mt-1">{t.welcomeBack}</p>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Shell />
      </AppProvider>
    </ErrorBoundary>
  );
}
