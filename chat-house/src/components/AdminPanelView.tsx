import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Crown,
  Check,
  X,
  ShieldAlert,
  VolumeX,
  Volume2,
  Ban,
  BarChart3,
  Flag,
  Trash2,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { MessageReport, PollRequest, User, UserRole } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

export const AdminPanelView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { user, token, groups, activeGroupId, refreshGroups, settings, fetchSettings, lang } = useApp();
  const [members, setMembers] = useState<User[]>([]);
  const [requests, setRequests] = useState<PollRequest[]>([]);
  const [reports, setReports] = useState<MessageReport[]>([]);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('Option A\nOption B');
  const [pollGroupId, setPollGroupId] = useState(activeGroupId || '');
  const [appNameInput, setAppNameInput] = useState(settings?.appName || 'Chat House');

  const isOwner = user?.role === 'owner';
  const managedGroups = groups.filter(
    (g) =>
      isOwner ||
      (user && (g.ownerId === user.id || g.members.some((m) => m.userId === user.id && ['owner', 'admin', 'moderator'].includes(m.role))))
  );
  const canAccessPanel = Boolean(isOwner || (user && ['admin', 'moderator'].includes(user.role)) || managedGroups.length > 0);

  const loadData = useCallback(async () => {
    if (!token) return;
    const [uRes, rRes, repRes] = await Promise.all([
      fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/polls/requests', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/reports', { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (uRes.ok) {
      const uData = await uRes.json();
      setMembers(uData.users || []);
    }
    if (rRes.ok) {
      const rData = await rRes.json();
      setRequests(rData.requests || []);
    }
    if (repRes.ok) {
      const repData = await repRes.json();
      setReports(repData.reports || []);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (settings?.appName) setAppNameInput(settings.appName);
  }, [settings?.appName]);

  const handleReviewPollRequest = async (id: string, status: 'approved' | 'rejected') => {
    if (!token) return;
    const res = await fetch(`/api/polls/requests/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadData();
      onToast(status === 'approved' ? (lang === 'bn' ? 'পোল অনুমোদিত হয়েছে' : 'Approved!') : (lang === 'bn' ? 'পোল বাতিল হয়েছে' : 'Rejected.'));
    } else {
      const d = await res.json();
      onToast(d.error || 'Action failed.');
    }
  };

  const handleResolveReport = async (id: string, action: 'dismiss' | 'delete' | 'delete_and_warn') => {
    if (!token) return;
    const res = await fetch(`/api/reports/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      await loadData();
      if (action === 'dismiss') onToast(lang === 'bn' ? 'রিপোর্ট বাতিল করা হয়েছে' : 'Report dismissed');
      else if (action === 'delete') onToast(lang === 'bn' ? 'মেসেজ রিজেক্ট ও ডিলিট করা হয়েছে' : 'Message rejected & deleted');
      else onToast(lang === 'bn' ? 'মেসেজ ডিলিট ও সতর্কতা পাঠানো হয়েছে' : 'Message deleted & sender warned');
    } else {
      const d = await res.json();
      onToast(d.error || 'Action failed.');
    }
  };

  const handleLaunchPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const targetGroup = pollGroupId || managedGroups[0]?.id;
    const options = pollOptionsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!targetGroup || !pollQuestion.trim() || options.length < 2) {
      onToast('Select a group, question, and at least 2 options.');
      return;
    }
    const res = await fetch('/api/polls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        groupId: targetGroup,
        question: pollQuestion.trim(),
        options,
        durationMinutes: 60,
      }),
    });
    if (res.ok) {
      setPollQuestion('');
      onToast(lang === 'bn' ? 'লাইভ পোল গ্রুপে পাঠানো হয়েছে!' : 'Live poll launched in chat!');
    } else {
      const d = await res.json();
      onToast(d.error || 'Failed to launch poll.');
    }
  };

  const modAction = async (endpoint: string, body: Record<string, any>, msg: string) => {
    if (!token) return;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      await loadData();
      onToast(msg);
    } else {
      const d = await res.json();
      onToast(d.error || 'Action failed.');
    }
  };

  const handleSaveGlobalName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !isOwner) return;
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ appName: appNameInput.trim() || 'Chat House' }),
    });
    if (res.ok) {
      await fetchSettings();
      onToast(lang === 'bn' ? 'অ্যাপের নাম আপডেট হয়েছে' : 'Global app name updated');
    } else {
      const d = await res.json();
      onToast(d.error || 'Owner permission required.');
    }
  };

  const handleDeleteAnyGroup = async (groupId: string, groupName: string) => {
    if (!token || !isOwner) return;
    const res = await fetch(`/api/groups/${groupId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshGroups();
      onToast(lang === 'bn' ? `"${groupName}" ডিলিট করা হয়েছে` : `Deleted "${groupName}"`);
    } else {
      const d = await res.json();
      onToast(d.error || 'Failed to delete group.');
    }
  };

  if (!canAccessPanel) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <ShieldCheck className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {lang === 'bn' ? 'অ্যাডমিন অ্যাক্সেস প্রয়োজন' : 'Admin Access Required'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {lang === 'bn'
            ? 'শুধুমাত্র প্ল্যাটফর্ম ওনার বা কোনো গ্রুপের অ্যাডমিন এই প্যানেল ব্যবহার করতে পারবেন।'
            : 'Only the Platform Owner or group admins/moderators can access moderation controls.'}
        </p>
      </div>
    );
  }

  const pendingReports = reports.filter((r) => r.status === 'pending');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {isOwner ? <Crown className="w-6 h-6 text-amber-500" /> : <ShieldCheck className="w-6 h-6 text-sky-500" />}
            {isOwner
              ? (lang === 'bn' ? 'ওনার কন্ট্রোল প্যানেল (পুরো অ্যাপ)' : 'Owner Control Center (Full App)')
              : (lang === 'bn' ? 'গ্রুপ মডারেশন প্যানেল' : 'Group Moderation Panel')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isOwner
              ? (lang === 'bn' ? 'পুরো প্ল্যাটফর্ম, সব গ্রুপ, মেম্বার রোল এবং রিপোর্ট পরিচালনা করুন' : 'Full server-side authority over app settings, all groups, roles, bans, and reported messages')
              : (lang === 'bn' ? 'শুধুমাত্র আপনার পরিচালিত গ্রুপের মেসেজ রিপোর্ট ও পোল নিয়ন্ত্রণ করুন' : 'Scoped strictly to groups where you are owner, admin, or moderator')}
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          {managedGroups.length} groups · {pendingReports.length} pending reports
        </div>
      </div>

      {/* Reported Messages — Reject / Delete / Warn Queue */}
      <section className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? `রিপোর্টেড মেসেজ কিউ (${pendingReports.length})` : `Reported Messages Queue (${pendingReports.length})`}
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {lang === 'bn' ? 'মোট রিপোর্ট' : 'Total'}: {reports.length}
          </span>
        </div>

        {reports.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            {lang === 'bn' ? 'কোনো মেসেজ রিপোর্ট করা হয়নি।' : 'No reported messages in your scope.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((rep) => (
              <div key={rep.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {rep.groupName} · {lang === 'bn' ? 'প্রেরক' : 'Sender'}: <span className="text-slate-900 dark:text-slate-100">{rep.messageSenderName}</span> · {lang === 'bn' ? 'রিপোর্টার' : 'By'}: {rep.reporterName}
                  </div>
                  <p className="text-sm text-slate-900 dark:text-slate-100 mt-1 break-words bg-slate-50 dark:bg-[#0e1621] px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800">
                    {rep.messageSnippet || '[Media Attachment]'}
                  </p>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {lang === 'bn' ? 'কারণ' : 'Reason'}: {rep.reason} · <span className="capitalize font-medium">{rep.status}</span>
                  </div>
                </div>
                {rep.status === 'pending' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'dismiss')}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Dismiss'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'delete')}
                      className="px-2.5 py-1.5 text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'রিজেক্ট ও ডিলিট' : 'Reject & Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'delete_and_warn')}
                      className="px-2.5 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'ডিলিট + সতর্ক' : 'Delete + Warn'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Poll Requests Queue & Direct Poll Launch */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? `পোল অনুরোধ (${requests.length})` : `Poll Requests (${requests.length})`}
          </h2>
          {requests.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No poll creation requests yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {requests.map((req) => (
                <div key={req.id} className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{req.question}</div>
                      <div className="text-xs text-slate-500">
                        by {req.requesterName} · {req.groupName} · <span className="capitalize">{req.status}</span>
                      </div>
                    </div>
                    {req.status === 'pending' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleReviewPollRequest(req.id, 'approved')}
                          aria-label="Approve poll request"
                          className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewPollRequest(req.id, 'rejected')}
                          aria-label="Reject poll request"
                          className="p-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-slate-400">{req.options.join(' / ')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleLaunchPoll}
          className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'bn' ? 'লাইভ পোল চালু করুন' : 'Launch Live Poll'}
            </h2>
          </div>
          <select
            value={pollGroupId || managedGroups[0]?.id || ''}
            onChange={(e) => setPollGroupId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            {managedGroups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <input
            type="text"
            required
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Poll question..."
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <textarea
            rows={3}
            value={pollOptionsText}
            onChange={(e) => setPollOptionsText(e.target.value)}
            placeholder="One option per line"
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            disabled={managedGroups.length === 0}
            className="w-full py-2 text-xs font-medium bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white rounded-lg"
          >
            {lang === 'bn' ? 'গ্রুপে পোল প্রকাশ করুন' : 'Publish Poll to Group'}
          </button>
        </form>
      </section>

      {/* Owner-Only Full App Controls */}
      {isOwner && (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveGlobalName}
              className="bg-white dark:bg-[#17212b] border border-amber-300/60 dark:border-amber-700/40 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? 'গ্লোবাল অ্যাপ সেটিংস (শুধুমাত্র ওনার)' : 'Global App Settings (Owner Only)'}
                </h2>
              </div>
              <input
                type="text"
                value={appNameInput}
                onChange={(e) => setAppNameInput(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <button type="submit" className="px-4 py-2 text-xs font-medium bg-amber-500 hover:bg-amber-600 text-white rounded-lg">
                {lang === 'bn' ? 'সেভ করুন' : 'Update App Name'}
              </button>
            </form>

            <div className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? `সব গ্রুপ (${groups.length})` : `All Groups (${groups.length})`}
                </h2>
              </div>
              {groups.length === 0 ? (
                <p className="text-xs text-slate-400">No groups created yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                  {groups.map((g) => (
                    <div key={g.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar src={g.logoUrl} name={g.name} size="xs" />
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{g.name}</span>
                        <span className="text-[11px] text-slate-400 tabular-nums">({g.members.length})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnyGroup(g.id, g.name)}
                        className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                        title="Delete group"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Global Registered Members & Promote / Demote / Ban */}
          <section className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? `সব রেজিস্টার্ড সদস্য ও রোল (${members.length})` : `Global Members & Roles (${members.length})`}
              </h2>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Owner Control</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#0e1621] border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Global Role</th>
                    <th className="py-3 px-4 text-right">Warnings</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={m.avatarUrl} name={m.displayName} size="sm" isOnline={m.online} />
                          <div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">{m.displayName}</div>
                            <div className="text-slate-500">@{m.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {m.role === 'owner' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <Crown className="w-3.5 h-3.5" /> Owner
                          </span>
                        ) : (
                          <select
                            value={m.role}
                            onChange={(e) =>
                              modAction(
                                '/api/moderation/role',
                                { targetUserId: m.id, newRole: e.target.value as UserRole },
                                `Updated @${m.username} to ${e.target.value}`
                              )
                            }
                            aria-label={`Global role for ${m.username}`}
                            className="px-2 py-1 text-xs bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg capitalize"
                          >
                            <option value="member">Member</option>
                            <option value="moderator">Moderator</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">{m.warningsCount}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {m.isBanned ? 'Banned' : m.isMuted ? 'Muted' : 'Active'}
                      </td>
                      <td className="py-3 px-4">
                        {m.id !== user?.id && m.role !== 'owner' && (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => modAction('/api/moderation/warn', { targetUserId: m.id, reason: 'Owner warning' }, `Warned @${m.username}`)}
                              title="Warn"
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                modAction(
                                  m.isMuted ? '/api/moderation/unmute' : '/api/moderation/mute',
                                  m.isMuted ? { targetUserId: m.id } : { targetUserId: m.id, durationMinutes: 15 },
                                  m.isMuted ? `Unmuted @${m.username}` : `Muted @${m.username}`
                                )
                              }
                              title={m.isMuted ? 'Unmute' : 'Mute'}
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {m.isMuted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                modAction(
                                  m.isBanned ? '/api/moderation/unban' : '/api/moderation/ban',
                                  m.isBanned ? { targetUserId: m.id } : { targetUserId: m.id, reason: 'Banned by Owner' },
                                  m.isBanned ? `Unbanned @${m.username}` : `Banned @${m.username}`
                                )
                              }
                              title={m.isBanned ? 'Unban' : 'Ban'}
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
