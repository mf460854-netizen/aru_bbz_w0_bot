import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bot, Plus, Trash2, Power, Send, Terminal, Camera, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { BotProfile, CustomCommand, AutoReplyRule } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

export const BotStudioView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { user, token, lang, t } = useApp();
  const [bot, setBot] = useState<BotProfile | null>(null);
  const [commands, setCommands] = useState<CustomCommand[]>([]);

  // New command form
  const [cmdName, setCmdName] = useState('');
  const [description, setDescription] = useState('');
  const [permission, setPermission] = useState<'everyone' | 'moderator' | 'admin' | 'owner'>('everyone');
  const [responseTemplate, setResponseTemplate] = useState('Hello {user}, welcome to {group}!');

  // Bot profile edit
  const [botName, setBotName] = useState('');
  const [botWelcome, setBotWelcome] = useState('');
  const [botDesc, setBotDesc] = useState('');
  const [botAvatarUrl, setBotAvatarUrl] = useState('');
  const [botCoverUrl, setBotCoverUrl] = useState('');
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [autoReplyRules, setAutoReplyRules] = useState<AutoReplyRule[]>([]);
  const [newTrigger, setNewTrigger] = useState('');
  const [newReply, setNewReply] = useState('');
  const botDpRef = useRef<HTMLInputElement | null>(null);
  const botCoverRef = useRef<HTMLInputElement | null>(null);

  // Bot-to-Bot test
  const [targetBotId, setTargetBotId] = useState('bot_stats_worker');
  const [eventType, setEventType] = useState('MEMBER_JOIN');
  const [botEventResult, setBotEventResult] = useState('');

  const isAdmin = user && (user.role === 'owner' || user.role === 'admin');

  const loadData = useCallback(async () => {
    const [bRes, cRes] = await Promise.all([fetch('/api/bots/profile'), fetch('/api/bots/commands')]);
    if (bRes.ok) {
      const bData = await bRes.json();
      setBot(bData.bot);
      setBotName(bData.bot.name || '');
      setBotWelcome(bData.bot.welcomeMessage || '');
      setBotDesc(bData.bot.description || '');
      setBotAvatarUrl(bData.bot.avatarUrl || '');
      setBotCoverUrl(bData.bot.coverUrl || '');
      setAutoReplyEnabled(bData.bot.autoReplyEnabled !== false);
      setAutoReplyRules(bData.bot.autoReplyRules || []);
    }
    if (cRes.ok) {
      const cData = await cRes.json();
      setCommands(cData.commands || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।' : 'Image must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/bots/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: botName.trim(),
        description: botDesc.trim(),
        welcomeMessage: botWelcome.trim(),
        avatarUrl: botAvatarUrl,
        coverUrl: botCoverUrl,
        autoReplyEnabled,
        autoReplyRules,
      }),
    });
    if (res.ok) {
      await loadData();
      onToast(lang === 'bn' ? 'বটের নাম, DP, কভার ও অটো-রিপ্লাই আপডেট হয়েছে' : 'Bot profile & auto-reply updated');
    } else {
      const d = await res.json();
      onToast(d.error || 'Failed to update bot.');
    }
  };

  const saveAutoReplyPatch = async (nextEnabled: boolean, nextRules: AutoReplyRule[], toastMsg: string) => {
    if (!token) return;
    setAutoReplyEnabled(nextEnabled);
    setAutoReplyRules(nextRules);
    const res = await fetch('/api/bots/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ autoReplyEnabled: nextEnabled, autoReplyRules: nextRules }),
    });
    if (res.ok) {
      await loadData();
      onToast(toastMsg);
    } else {
      const d = await res.json();
      onToast(d.error || 'Could not update auto-reply.');
    }
  };

  const handleCreateCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const normalized = cmdName.startsWith('/') ? cmdName.trim() : `/${cmdName.trim()}`;
    const res = await fetch('/api/bots/commands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        command: normalized,
        description: description.trim() || 'Custom automated response',
        permission,
        responseTemplate,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCmdName('');
      setDescription('');
      await loadData();
      onToast(`Command ${normalized} created`);
    } else {
      onToast(data.error || 'Could not create command.');
    }
  };

  const handleToggleCommand = async (cmd: CustomCommand) => {
    if (!token) return;
    const res = await fetch(`/api/bots/commands/${cmd.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ enabled: !cmd.enabled }),
    });
    if (res.ok) await loadData();
  };

  const handleDeleteCommand = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/bots/commands/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadData();
      onToast('Command deleted');
    }
  };

  const handleDispatchBotEvent = async () => {
    if (!token) return;
    const res = await fetch('/api/bots/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sourceBotId: bot?.id || 'bot_housebot_system',
        targetBotId,
        eventType,
        depth: 0,
        visitedBotIds: [bot?.id || 'bot_housebot_system'],
        data: { triggeredBy: user?.username },
      }),
    });
    const data = await res.json();
    setBotEventResult(res.ok ? `Dispatched (${data.eventId})` : `Blocked: ${data.error}`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.botStudio}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {lang === 'bn'
            ? 'অফিসিয়াল বটের নাম, DP, কভার ছবি ও কাস্টম স্ল্যাশ কমান্ড পরিচালনা করুন'
            : 'Configure the official bot DP, cover photo, name, custom slash commands, and bot-to-bot events'}
        </p>
      </div>

      {/* Bot Profile with Cover Photo & DP */}
      {bot && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {/* Cover Photo Banner */}
          <div className="relative h-36 sm:h-44 bg-gradient-to-r from-[#2AABEE] via-sky-500 to-indigo-600">
            {botCoverUrl && (
              <img
                src={botCoverUrl}
                alt="Bot cover"
                className="w-full h-full object-cover"
              />
            )}
            {isAdmin && (
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <input
                  ref={botCoverRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, setBotCoverUrl)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => botCoverRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-medium bg-black/50 hover:bg-black/70 text-white rounded-lg backdrop-blur-xs flex items-center gap-1.5"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {botCoverUrl
                    ? (lang === 'bn' ? 'কভার বদলান' : 'Change Cover')
                    : (lang === 'bn' ? 'কভার দিন' : 'Upload Cover')}
                </button>
                {botCoverUrl && (
                  <button
                    type="button"
                    onClick={() => setBotCoverUrl('')}
                    aria-label="Remove bot cover"
                    className="p-1.5 bg-black/50 hover:bg-rose-600 text-white rounded-lg backdrop-blur-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="px-6 pb-6 relative space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <div className="relative shrink-0 -mt-10">
                  <Avatar
                    src={botAvatarUrl}
                    name={botName || bot.name}
                    size="xl"
                    isBot
                    isOnline={bot.enabled}
                    className="ring-4 ring-white dark:ring-slate-900 rounded-full"
                  />
                  {isAdmin && (
                    <>
                      <input
                        ref={botDpRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImagePick(e, setBotAvatarUrl)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => botDpRef.current?.click()}
                        aria-label={lang === 'bn' ? 'বটের DP বদলান' : 'Change bot DP'}
                        className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow ring-2 ring-white dark:ring-slate-900"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <div className="pt-2.5 min-w-0">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                    <span className="truncate">{botName || bot.name}</span>
                    <span className="text-xs font-normal text-slate-500">@{bot.username}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{botDesc || bot.description}</p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 shrink-0 sm:pt-3">
                  <button
                    type="button"
                    onClick={() => botDpRef.current?.click()}
                    className="px-3 py-1.5 text-xs font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 rounded-lg hover:bg-sky-100"
                  >
                    {lang === 'bn' ? 'বট DP দিন' : 'Upload DP'}
                  </button>
                  {botAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setBotAvatarUrl('')}
                      className="px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      {lang === 'bn' ? 'DP মুছুন' : 'Remove DP'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {isAdmin && (
              <form onSubmit={handleSaveBot} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'bn' ? 'বটের নাম' : 'Bot Name'}
                  </label>
                  <input
                    type="text"
                    value={botName}
                    onChange={(e) => setBotName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'bn' ? 'বিবরণ' : 'Description'}
                  </label>
                  <input
                    type="text"
                    value={botDesc}
                    onChange={(e) => setBotDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'bn' ? 'ওয়েলকাম মেসেজ' : 'Welcome Message'}
                  </label>
                  <input
                    type="text"
                    value={botWelcome}
                    onChange={(e) => setBotWelcome(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" className="px-4 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg">
                    {lang === 'bn' ? 'বট প্রোফাইল সেভ করুন' : 'Save Bot Profile'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Bot Auto-Reply ON/OFF & Keyword Triggers */}
      {bot && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'বট অটো-রিপ্লাই (Auto-Reply)' : 'Bot Auto-Reply'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'নির্দিষ্ট শব্দ লিখলে বট স্বয়ংক্রিয়ভাবে রিপ্লাই দেবে (গ্রুপ ইনফো থেকেও আলাদা করে ON/OFF করা যায়)'
                  : 'Automatically reply when members send trigger phrases (also overridable per group).'}
              </p>
            </div>
            <button
              type="button"
              disabled={!isAdmin}
              onClick={() =>
                saveAutoReplyPatch(
                  !autoReplyEnabled,
                  autoReplyRules,
                  !autoReplyEnabled
                    ? (lang === 'bn' ? 'অটো-রিপ্লাই চালু হয়েছে (ON)' : 'Auto-reply turned ON')
                    : (lang === 'bn' ? 'অটো-রিপ্লাই বন্ধ হয়েছে (OFF)' : 'Auto-reply turned OFF')
                )
              }
              className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                autoReplyEnabled
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              } disabled:opacity-60`}
            >
              <Power className="w-3.5 h-3.5" />
              {autoReplyEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {autoReplyRules.map((rule) => (
              <div key={rule.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 truncate">
                    &ldquo;{rule.trigger}&rdquo;
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate">{rule.response}</div>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const next = autoReplyRules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r));
                        void saveAutoReplyPatch(autoReplyEnabled, next, rule.enabled ? 'Rule paused' : 'Rule enabled');
                      }}
                      className={`px-2 py-1 text-[11px] font-medium rounded-lg border ${
                        rule.enabled
                          ? 'border-emerald-200 text-emerald-600 dark:border-emerald-800 dark:text-emerald-400'
                          : 'border-slate-200 text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      {rule.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = autoReplyRules.filter((r) => r.id !== rule.id);
                        void saveAutoReplyPatch(autoReplyEnabled, next, 'Auto-reply rule deleted');
                      }}
                      aria-label={`Delete trigger ${rule.trigger}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {isAdmin && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTrigger.trim() || !newReply.trim()) return;
                const next: AutoReplyRule[] = [
                  ...autoReplyRules,
                  { id: `ar_${Date.now()}`, trigger: newTrigger.trim(), response: newReply.trim(), enabled: true },
                ];
                setNewTrigger('');
                setNewReply('');
                void saveAutoReplyPatch(autoReplyEnabled, next, lang === 'bn' ? 'নতুন অটো-রিপ্লাই যোগ হয়েছে' : 'Auto-reply rule added');
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <input
                type="text"
                value={newTrigger}
                onChange={(e) => setNewTrigger(e.target.value)}
                placeholder={lang === 'bn' ? 'ট্রিগার শব্দ (যেমন: hi)' : 'Trigger phrase (e.g. good morning)'}
                className="md:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="text"
                value={newReply}
                onChange={(e) => setNewReply(e.target.value)}
                placeholder={lang === 'bn' ? 'বটের রিপ্লাই লিখুন...' : 'Bot reply message...'}
                className="md:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <button
                type="submit"
                className="px-3 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'যোগ করুন' : 'Add'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Custom Command Builder */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">{t.createCommand}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Variables: <code className="font-mono">{'{user}'}</code>, <code className="font-mono">{'{username}'}</code>, <code className="font-mono">{'{group}'}</code>, <code className="font-mono">{'{time}'}</code>
          </p>

          {!isAdmin ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Admin or Owner permission is required to create custom commands.
            </p>
          ) : (
            <form onSubmit={handleCreateCommand} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.commandName}</label>
                <input
                  type="text"
                  required
                  value={cmdName}
                  onChange={(e) => setCmdName(e.target.value)}
                  placeholder="/welcome"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.commandDescription}</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Greets members in chat"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.permissionLevel}</label>
                <select
                  value={permission}
                  onChange={(e) => setPermission(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="everyone">Everyone</option>
                  <option value="moderator">Moderator+</option>
                  <option value="admin">Admin+</option>
                  <option value="owner">Owner Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t.commandResponse}</label>
                <textarea
                  rows={3}
                  required
                  value={responseTemplate}
                  onChange={(e) => setResponseTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <button type="submit" className="w-full py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                {t.createCommand}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-3 min-w-0 overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Active Custom Commands ({commands.length})
            </h2>
          </div>

          {commands.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <Terminal className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              No custom commands yet. Built-in commands like <code className="font-mono">/help</code>, <code className="font-mono">/rules</code>, and <code className="font-mono">/leaderboard</code> are always active.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {commands.map((c) => (
                <div key={c.id} className="py-3 flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="flex items-center gap-2 text-sm flex-wrap">
                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 shrink-0">{c.command}</span>
                      <span className="text-xs text-slate-400">· {c.permission} · {c.executionCount} runs · {c.enabled ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">{c.description}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1 truncate max-w-full">{c.responseTemplate}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleCommand(c)}
                        aria-label={`Toggle ${c.command}`}
                        className={`p-1.5 rounded-lg border ${
                          c.enabled ? 'border-emerald-300 text-emerald-600' : 'border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCommand(c.id)}
                        aria-label={`Delete ${c.command}`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Built-in Commands Reference */}
      <section className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-sky-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? 'বিল্ট-ইন অ্যাক্টিভ কমান্ড তালিকা' : 'Built-in Active Commands'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 text-xs">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
              {lang === 'bn' ? 'সাধারণ কমান্ড' : 'General'}
            </div>
            {[
              ['/menu', 'Bot logo menu card'],
              ['/help', 'Show all commands'],
              ['/ping', 'Check bot latency'],
              ['/time', 'Current server time'],
              ['/id', 'Your user & group ID'],
              ['/profile', 'Your stats & rank'],
              ['/botinfo', 'Rich bot info & logo'],
              ['/groupinfo', 'Current group info'],
              ['/invite', 'Group invite code'],
              ['/admins', 'List group admins'],
              ['/members', 'Total group members'],
              ['/online', 'Online members'],
              ['/leaderboard', 'Top active members'],
              ['/rules', 'Show group rules'],
              ['/stats', 'Group statistics'],
            ].map(([cmd, desc]) => (
              <div key={cmd} className="flex items-baseline justify-between gap-2 py-0.5">
                <code className="font-mono font-semibold text-sky-600 dark:text-sky-400">{cmd}</code>
                <span className="text-slate-500 dark:text-slate-400 text-right truncate">{desc}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
              {lang === 'bn' ? 'মিউজিক, স্মার্ট টুলস ও ফান' : 'Music, Smart Tools & Fun'}
            </div>
            {[
              ['/play <song>', 'Full song (or voice mic)'],
              ['/song <song>', 'Search & play song'],
              ['/music <song>', 'Alias for /play'],
              ['/songs <query>', 'List matching tracks'],
              ['/lyrics a - b', 'Fetch song lyrics'],
              ['/weather <city>', 'Live weather forecast'],
              ['/wiki <topic>', 'Wikipedia summary (EN/BN)'],
              ['/define <word>', 'English dictionary lookup'],
              ['/qr <text>', 'Generate scannable QR'],
              ['/joke', 'Random live joke'],
              ['/remind 5 <m>', 'Scheduled chat reminder'],
              ['/userinfo @u', 'Member profile & stats'],
              ['/calc <expr>', 'Safe math calculator'],
              ['/roll [sides]', 'Roll dice'],
              ['/flip', 'Flip a coin'],
              ['/choose A | B', 'Pick random option'],
              ['/reverse <txt>', 'Reverse text'],
              ['/quote', 'Daily quote'],
              ['/pollrequest', 'Request a group poll'],
              ['/rps <choice>', 'Rock Paper Scissors (+10)'],
              ['/guess [1-100]', 'Number guessing (+15)'],
              ['/trivia', 'Live quiz game (+20)'],
              ['/word', 'Word scramble (+15)'],
              ['/answer <ans>', 'Answer quiz / word'],
              ['/slots', 'Emoji slot machine'],
              ['/8ball <q>', 'Magic 8-Ball'],
            ].map(([cmd, desc]) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  const base = cmd.split(' ')[0];
                  void navigator.clipboard.writeText(base);
                  onToast(lang === 'bn' ? `${base} কপি হয়েছে` : `Copied ${base}`);
                }}
                className="w-full flex items-baseline justify-between gap-2 py-0.5 px-1.5 -mx-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <code className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">{cmd}</code>
                <span className="text-slate-500 dark:text-slate-400 text-right truncate">{desc}</span>
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
              {lang === 'bn' ? 'স্টাফ ও অ্যাডমিন' : 'Staff & Admin'}
            </div>
            {[
              ['/poll Q? | A | B', 'Create instant poll'],
              ['/warn @user', 'Issue a warning'],
              ['/clearwarn @u', 'Clear user warnings'],
              ['/mute @user', 'Mute member'],
              ['/unmute @user', 'Unmute member'],
              ['/ban @user', 'Ban member (Owner)'],
              ['/unban @user', 'Unban member (Owner)'],
              ['/promote @user', 'Promote member'],
              ['/demote @user', 'Demote member'],
              ['/lock', 'Lock group chat'],
              ['/unlock', 'Unlock group chat'],
              ['/slowmode <s>', 'Set slow mode'],
              ['/announce <m>', 'Broadcast notice'],
            ].map(([cmd, desc]) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  const base = cmd.split(' ')[0];
                  void navigator.clipboard.writeText(base);
                  onToast(lang === 'bn' ? `${base} কপি হয়েছে` : `Copied ${base}`);
                }}
                className="w-full flex items-baseline justify-between gap-2 py-0.5 px-1.5 -mx-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <code className="font-mono font-semibold text-amber-600 dark:text-amber-400">{cmd}</code>
                <span className="text-slate-500 dark:text-slate-400 text-right truncate">{desc}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bot-to-Bot Event Dispatcher */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Bot-to-Bot Event Communication</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Events are protected by server-side recursion depth limits and cycle detection to prevent infinite loops.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={targetBotId}
            onChange={(e) => setTargetBotId(e.target.value)}
            placeholder="Target Bot ID"
            className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="MEMBER_JOIN">MEMBER_JOIN</option>
            <option value="STATS_UPDATE">STATS_UPDATE</option>
            <option value="CUSTOM_TRIGGER">CUSTOM_TRIGGER</option>
            <option value="BROADCAST">BROADCAST</option>
          </select>
          <button
            type="button"
            disabled={!token}
            onClick={handleDispatchBotEvent}
            className="px-4 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-lg flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Dispatch Event
          </button>
        </div>
        {botEventResult && (
          <div className="text-xs font-mono text-slate-700 dark:text-slate-300 pt-1">{botEventResult}</div>
        )}
      </section>
    </div>
  );
};
