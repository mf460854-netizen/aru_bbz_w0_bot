import React, { useState, useRef, useEffect } from 'react';
import { Camera, LogOut, Save, Download, Palette, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useApp, ChatThemeId } from '../context/AppContext.tsx';
import { Avatar } from './Avatar.tsx';

const CHAT_THEMES: { id: ChatThemeId; label: string; labelBn: string; swatch: string }[] = [
  { id: 'telegram', label: 'Telegram Blue', labelBn: 'টেলিগ্রাম ব্লু', swatch: 'bg-sky-500' },
  { id: 'ocean', label: 'Ocean', labelBn: 'ওশান', swatch: 'bg-cyan-600' },
  { id: 'forest', label: 'Forest', labelBn: 'ফরেস্ট', swatch: 'bg-emerald-600' },
  { id: 'warm', label: 'Sunset', labelBn: 'সানসেট', swatch: 'bg-amber-600' },
  { id: 'slate', label: 'Slate', labelBn: 'স্লেট', swatch: 'bg-slate-600' },
];

export const ProfileSettingsView: React.FC<{
  mode: 'profile' | 'settings';
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToast: (msg: string) => void;
}> = ({ mode, darkMode, onToggleDarkMode, onToast }) => {
  const {
    user,
    token,
    updateUser,
    logout,
    settings,
    fetchSettings,
    lang,
    setLang,
    chatTheme,
    setChatTheme,
    chatWallpaper,
    setChatWallpaper,
    setIsAuthModalOpen,
    t,
  } = useApp();
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [coverUrl, setCoverUrl] = useState(user?.coverUrl || '');
  const [showOnline, setShowOnline] = useState(user?.privacy?.showOnlineStatus !== false);
  const [showLastSeen, setShowLastSeen] = useState(user?.privacy?.showLastSeen !== false);

  const [appName, setAppName] = useState(settings?.appName || 'Chat House');
  const [msgPts, setMsgPts] = useState(settings?.pointsConfig?.messageSent ?? 2);
  const [postPts, setPostPts] = useState(settings?.pointsConfig?.postCreated ?? 10);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatarUrl || '');
      setCoverUrl(user.coverUrl || '');
    }
  }, [user?.id]);

  if (!user && mode === 'profile') {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Sign in to view your profile</h1>
        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true)}
          className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।' : 'Image must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(reader.result as string);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'কভার ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।' : 'Cover photo must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCoverUrl(reader.result as string);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        displayName,
        bio,
        avatarUrl,
        coverUrl,
        privacy: { showOnlineStatus: showOnline, showLastSeen },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      updateUser(data.user);
      onToast(lang === 'bn' ? 'প্রোফাইল ও কভার ছবি আপডেট হয়েছে' : 'Profile & cover photo saved');
    } else {
      const d = await res.json();
      onToast(d.error || 'Could not update profile.');
    }
  };

  const handleSaveAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        appName,
        pointsConfig: { messageSent: Number(msgPts), postCreated: Number(postPts) },
      }),
    });
    if (res.ok) {
      await fetchSettings();
      onToast('Platform settings saved');
    } else {
      const d = await res.json();
      onToast(d.error || 'Owner permission required.');
    }
  };

  if (mode === 'profile' && user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.profile}</h1>
          <button
            type="button"
            onClick={logout}
            className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-800 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.logout}
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {/* Cover Photo Banner */}
          <div className="relative h-36 sm:h-44 bg-gradient-to-r from-[#2AABEE] to-[#1d6f9e]">
            {coverUrl && (
              <img src={coverUrl} alt="Profile cover" className="w-full h-full object-cover" />
            )}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <input ref={coverRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium bg-black/50 hover:bg-black/70 text-white rounded-lg backdrop-blur-xs flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {coverUrl
                  ? (lang === 'bn' ? 'কভার বদলান' : 'Change Cover')
                  : (lang === 'bn' ? 'কভার ছবি দিন' : 'Upload Cover')}
              </button>
              {coverUrl && (
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  aria-label="Remove cover photo"
                  className="p-1.5 bg-black/50 hover:bg-rose-600 text-white rounded-lg backdrop-blur-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="px-6 pb-6 relative space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="relative w-fit -mt-10 shrink-0">
                <Avatar
                  src={avatarUrl}
                  name={displayName || user.displayName}
                  size="xl"
                  isOnline={user.online}
                  className="ring-4 ring-white dark:ring-slate-900 rounded-full"
                />
                <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change profile photo"
                  className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow ring-2 ring-white dark:ring-slate-900"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="pt-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'প্রোফাইল ছবি বদলান' : 'Change Photo'}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      {lang === 'bn' ? 'মুছুন' : 'Remove'}
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 font-mono">@{user.username} · {user.role} · {user.id}</p>
              </div>
            </div>

          <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-100 dark:border-slate-800 text-center">
            <div>
              <div className="text-lg font-semibold tabular-nums">{user.points}</div>
              <div className="text-xs text-slate-500">{t.points}</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums">{user.messagesCount}</div>
              <div className="text-xs text-slate-500">{t.messagesSent}</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums">{user.postsCount}</div>
              <div className="text-xs text-slate-500">Posts</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.displayName}</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.bio}</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showOnline} onChange={(e) => setShowOnline(e.target.checked)} />
              Show Online Status
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showLastSeen} onChange={(e) => setShowLastSeen(e.target.checked)} />
              Show Last Seen
            </label>
          </div>

          <button type="submit" className="px-4 py-2 text-sm font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center gap-2">
            <Save className="w-4 h-4" />
            {t.saveProfile}
          </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.settings}</h1>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Preferences</h2>
        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium">Appearance</div>
            <div className="text-xs text-slate-500">Switch between Light and Dark theme</div>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium">Language / ভাষা</div>
            <div className="text-xs text-slate-500">Switch interface between English and Bangla</div>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
        </div>

        <div className="py-2 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-sky-500" />
            <div>
              <div className="text-sm font-medium">{lang === 'bn' ? 'চ্যাট থিম' : 'Chat Theme'}</div>
              <div className="text-xs text-slate-500">
                {lang === 'bn' ? 'চ্যাট বাবল ও ব্যাকগ্রাউন্ডের রঙ নির্বাচন করুন' : 'Choose your chat bubble & wallpaper theme'}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {CHAT_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  setChatTheme(th.id);
                  onToast(lang === 'bn' ? `চ্যাট থিম: ${th.labelBn}` : `Chat theme: ${th.label}`);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-2 transition-colors ${
                  chatTheme === th.id
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${th.swatch}`} />
                {lang === 'bn' ? th.labelBn : th.label}
              </button>
            ))}
          </div>

          {/* Custom Chat Background Wallpaper Image */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {chatWallpaper && (
                <img
                  src={chatWallpaper}
                  alt="Chat wallpaper preview"
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {lang === 'bn' ? 'চ্যাট ব্যাকগ্রাউন্ড ছবি (Wallpaper)' : 'Chat Background Photo (Wallpaper)'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {lang === 'bn'
                    ? 'আপনার গ্যালারি থেকে যেকোনো ছবি চ্যাট থিম ব্যাকগ্রাউন্ডে দিন'
                    : 'Upload any image from your device behind your messages'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 4 * 1024 * 1024) {
                    onToast(lang === 'bn' ? 'ছবির সাইজ ৪MB এর কম হতে হবে।' : 'Wallpaper must be under 4 MB.');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    setChatWallpaper(reader.result as string);
                    onToast(lang === 'bn' ? 'চ্যাট ওয়ালপেপার সেট হয়েছে' : 'Chat wallpaper updated');
                  };
                  reader.readAsDataURL(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => wallpaperInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 rounded-lg hover:bg-sky-100"
              >
                {chatWallpaper
                  ? (lang === 'bn' ? 'ছবি বদলান' : 'Change Photo')
                  : (lang === 'bn' ? 'ছবি দিন' : 'Upload Photo')}
              </button>
              {chatWallpaper && (
                <button
                  type="button"
                  onClick={() => {
                    setChatWallpaper('');
                    onToast(lang === 'bn' ? 'ওয়ালপেপার মুছে ফেলা হয়েছে' : 'Wallpaper removed');
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                >
                  {lang === 'bn' ? 'মুছুন' : 'Remove'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <div className="text-sm font-medium">{lang === 'bn' ? 'অ্যাপ ইনস্টল করুন (PWA)' : 'Install App (Mobile / Desktop)'}</div>
            <div className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'ফোনে অ্যাপের মতো হোম স্ক্রিনে যোগ করুন। APK বিল্ড গাইড android/BUILD_APK_GUIDE.md ফাইলে আছে।'
                : 'Install Chat House like a native app. Android APK build instructions are in android/BUILD_APK_GUIDE.md.'}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (installPrompt) {
                installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              } else {
                onToast(
                  lang === 'bn'
                    ? 'ব্রাউজার মেনু থেকে "Add to Home Screen" / "Install App" সিলেক্ট করুন।'
                    : 'Use your browser menu → "Add to Home Screen" / "Install App".'
                );
              }
            }}
            className="px-3 py-1.5 text-xs font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'ইনস্টল' : 'Install'}
          </button>
        </div>
      </section>

      {user?.role === 'owner' && (
        <form onSubmit={handleSaveAppSettings} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Central Platform Control (Owner)</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">App Name</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Points per Message</label>
              <input
                type="number"
                value={msgPts}
                onChange={(e) => setMsgPts(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Points per Post</label>
              <input
                type="number"
                value={postPts}
                onChange={(e) => setPostPts(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg">
            Save Platform Settings
          </button>
        </form>
      )}
    </div>
  );
};
