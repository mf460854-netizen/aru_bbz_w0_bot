import React, { useState, useRef } from 'react';
import {
  Plus,
  Lock,
  Unlock,
  Users,
  Trash2,
  Settings2,
  Search,
  Camera,
  Image as ImageIcon,
  X,
  UserMinus,
  MessageSquare,
  Link2,
} from 'lucide-react';
import { buildInviteUrl } from '../utils/core.ts';
import { useApp } from '../context/AppContext.tsx';
import { Avatar } from './Avatar.tsx';
import { Group, UserRole } from '../types/index.ts';

export const GroupsView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const {
    groups,
    user,
    token,
    refreshGroups,
    setActiveGroupId,
    setActiveTab,
    openDmWithUser,
    setIsCreateGroupModalOpen,
    setIsAuthModalOpen,
    lang,
    t,
  } = useApp();

  const [query, setQuery] = useState('');
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editCoverUrl, setEditCoverUrl] = useState('');
  const [slowMode, setSlowMode] = useState(0);
  const [allowedDomains, setAllowedDomains] = useState('');
  const [blockedDomains, setBlockedDomains] = useState('');
  const [announcementMode, setAnnouncementMode] = useState(false);

  const [membersGroup, setMembersGroup] = useState<Group | null>(null);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const dpInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = groups.filter(
    (g) =>
      g.name.toLowerCase().includes(query.toLowerCase()) ||
      g.description.toLowerCase().includes(query.toLowerCase())
  );

  const openSettings = (g: Group) => {
    setEditingGroup(g);
    setEditName(g.name);
    setEditDesc(g.description);
    setEditLogoUrl(g.logoUrl || '');
    setEditCoverUrl(g.coverUrl || '');
    setSlowMode(g.slowModeSeconds);
    setAnnouncementMode(Boolean(g.isAnnouncementMode));
    setAllowedDomains(g.linkModeration.allowedDomains.join(', '));
    setBlockedDomains(g.linkModeration.blockedDomains.join(', '));
  };

  const handleImageFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ছবির সাইজ সর্বোচ্চ ৫MB।' : 'Image must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleLock = async (g: Group) => {
    if (!token) return;
    const res = await fetch(`/api/groups/${g.id}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isLocked: !g.isLocked }),
    });
    if (res.ok) {
      await refreshGroups();
      onToast(g.isLocked ? (lang === 'bn' ? 'গ্রুপ আনলক হয়েছে' : 'Group unlocked') : (lang === 'bn' ? 'গ্রুপ লক হয়েছে' : 'Group locked'));
    } else {
      const d = await res.json();
      onToast(d.error || 'Permission denied.');
    }
  };

  const handleSaveSettings = async () => {
    if (!token || !editingGroup) return;
    const res = await fetch(`/api/groups/${editingGroup.id}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: editName.trim() || editingGroup.name,
        description: editDesc.trim(),
        logoUrl: editLogoUrl,
        coverUrl: editCoverUrl,
        isAnnouncementMode: announcementMode,
        slowModeSeconds: Number(slowMode) || 0,
        linkModeration: {
          enabled: true,
          allowedDomains: allowedDomains.split(',').map((s) => s.trim()).filter(Boolean),
          blockedDomains: blockedDomains.split(',').map((s) => s.trim()).filter(Boolean),
        },
      }),
    });
    if (res.ok) {
      await refreshGroups();
      setEditingGroup(null);
      onToast(lang === 'bn' ? 'গ্রুপের তথ্য, DP ও কভার আপডেট হয়েছে' : 'Group settings, DP & cover updated');
    } else {
      const d = await res.json();
      onToast(d.error || 'Failed to update settings.');
    }
  };

  const handleDeleteGroup = async (g: Group) => {
    if (!token) return;
    const res = await fetch(`/api/groups/${g.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshGroups();
      onToast(lang === 'bn' ? `"${g.name}" গ্রুপ ডিলিট হয়েছে` : `Deleted group "${g.name}"`);
    } else {
      const d = await res.json();
      onToast(d.error || 'Could not delete group.');
    }
  };

  const handleJoin = async (g: Group) => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/groups/${g.id}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      await refreshGroups();
      if (data.pending) {
        onToast(lang === 'bn' ? 'জয়েন রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন অ্যাপ্রুভাল বাকি।' : data.message || 'Join request sent!');
      } else {
        setActiveGroupId(g.id);
        setActiveTab('chats');
      }
    } else {
      onToast(data.error || 'Could not join group.');
    }
  };

  const handleChangeMemberRole = async (groupId: string, targetUserId: string, role: UserRole) => {
    if (!token) return;
    setBusyMemberId(targetUserId);
    try {
      const res = await fetch(`/api/groups/${groupId}/members/${targetUserId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshGroups();
        setMembersGroup(data.group);
        onToast(lang === 'bn' ? `রোল আপডেট হয়ে ${role} হয়েছে` : `Role updated to ${role}`);
      } else {
        onToast(data.error || 'Could not update role.');
      }
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemoveMember = async (groupId: string, targetUserId: string, name: string) => {
    if (!token) return;
    setBusyMemberId(targetUserId);
    try {
      const res = await fetch(`/api/groups/${groupId}/members/${targetUserId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        await refreshGroups();
        setMembersGroup(data.group || null);
        onToast(lang === 'bn' ? `${name}-কে গ্রুপ থেকে সরানো হয়েছে` : `Removed ${name}`);
      } else {
        onToast(data.error || 'Could not remove member.');
      }
    } finally {
      setBusyMemberId(null);
    }
  };

  const liveMembersGroup = membersGroup ? groups.find((g) => g.id === membersGroup.id) || membersGroup : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.groups}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'bn' ? 'কমিউনিটি গ্রুপ তৈরি, DP পরিবর্তন, সদস্য ও রোল পরিচালনা করুন' : 'Create, customize group photos, manage roles, and chat live'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'bn' ? 'গ্রুপ খুঁজুন...' : 'Search groups...'}
              className="pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 w-48 sm:w-60"
            />
          </div>
          <button
            type="button"
            onClick={() => (token ? setIsCreateGroupModalOpen(true) : setIsAuthModalOpen(true))}
            className="px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-xl flex items-center gap-1.5 whitespace-nowrap shadow-xs"
          >
            <Plus className="w-4 h-4" />
            {t.createGroup}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t.noGroups}</p>
          <button
            type="button"
            onClick={() => (token ? setIsCreateGroupModalOpen(true) : setIsAuthModalOpen(true))}
            className="mt-4 px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-xl"
          >
            {t.createGroup}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((g) => {
            const member = g.members.find((m) => m.userId === user?.id);
            const canManage = Boolean(user && (user.role === 'owner' || g.ownerId === user.id || member?.role === 'admin'));
            return (
              <div
                key={g.id}
                className="bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-sky-300 dark:hover:border-sky-700/60 transition-colors"
              >
                <div>
                  <div className="h-20 bg-gradient-to-r from-[#2AABEE] to-indigo-600 relative overflow-hidden">
                    {g.coverUrl && (
                      <img src={g.coverUrl} alt={`${g.name} cover`} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="px-5 pb-4 relative">
                    <div className="flex items-start gap-3">
                      <div className="-mt-6 shrink-0">
                        <Avatar
                          src={g.logoUrl}
                          name={g.name}
                          size="md"
                          className="ring-4 ring-white dark:ring-[#17212b] rounded-full"
                        />
                      </div>
                      <div className="min-w-0 pt-2">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {g.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {g.members.length} {t.members} · {g.isLocked ? (lang === 'bn' ? 'লকড' : 'Locked') : (lang === 'bn' ? 'ওপেন' : 'Open')}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-2 leading-relaxed">
                      {g.description || 'Community group room with built-in automation.'}
                    </p>
                    <div className="mt-3 text-[11px] text-slate-400 font-mono truncate">
                      Invite: {g.inviteCode} · Slow: {g.slowModeSeconds}s
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-5 py-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => (member || user?.role === 'owner' ? (setActiveGroupId(g.id), setActiveTab('chats')) : handleJoin(g))}
                    className="flex-1 py-1.5 px-3 text-xs font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-lg"
                  >
                    {member
                      ? (lang === 'bn' ? 'চ্যাট খুলুন' : 'Open Chat')
                      : g.pendingRequests?.some((r) => r.userId === user?.id)
                      ? (lang === 'bn' ? 'পেন্ডিং...' : 'Pending')
                      : g.requireJoinApproval
                      ? (lang === 'bn' ? 'রিকোয়েস্ট পাঠান' : 'Request Join')
                      : (lang === 'bn' ? 'যোগ দিন' : 'Join')}
                  </button>
                  <button
                    type="button"
                    aria-label="Copy invite link"
                    title={lang === 'bn' ? 'ইনভাইট লিংক কপি করুন' : 'Copy Invite Link'}
                    onClick={() => {
                      const url = buildInviteUrl(window.location.origin, g.inviteCode);
                      void navigator.clipboard.writeText(url);
                      onToast(lang === 'bn' ? 'ইনভাইট লিংক কপি হয়েছে!' : 'Invite link copied!');
                    }}
                    className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="View group members"
                    title={lang === 'bn' ? 'সদস্য ও রোল' : 'Members & Roles'}
                    onClick={() => setMembersGroup(g)}
                    className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Users className="w-4 h-4" />
                  </button>
                  {canManage && (
                    <>
                      <button
                        type="button"
                        aria-label={g.isLocked ? 'Unlock group' : 'Lock group'}
                        onClick={() => handleToggleLock(g)}
                        className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {g.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        aria-label="Configure group settings"
                        onClick={() => openSettings(g)}
                        className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                      >
                        <Settings2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete group"
                        onClick={() => handleDeleteGroup(g)}
                        className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Group Settings & DP Modal */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'গ্রুপ সেটিংস ও ছবি' : 'Group Settings & DP'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cover Photo upload */}
            <div className="relative h-28 rounded-xl overflow-hidden bg-gradient-to-r from-[#2AABEE] to-indigo-600">
              {editCoverUrl && <img src={editCoverUrl} alt="Group cover" className="w-full h-full object-cover" />}
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                <input ref={coverInputRef} type="file" accept="image/*" onChange={(e) => handleImageFile(e, setEditCoverUrl)} className="hidden" />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-medium bg-black/50 hover:bg-black/70 text-white rounded-md backdrop-blur-xs flex items-center gap-1"
                >
                  <ImageIcon className="w-3 h-3" />
                  {editCoverUrl ? (lang === 'bn' ? 'কভার বদলান' : 'Change Cover') : (lang === 'bn' ? 'কভার দিন' : 'Upload Cover')}
                </button>
                {editCoverUrl && (
                  <button
                    type="button"
                    onClick={() => setEditCoverUrl('')}
                    aria-label="Remove group cover"
                    className="p-1 bg-black/50 hover:bg-rose-600 text-white rounded-md backdrop-blur-xs"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* DP upload */}
            <div className="flex items-center gap-4 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Avatar src={editLogoUrl} name={editName || editingGroup.name} size="lg" />
                <button
                  type="button"
                  onClick={() => dpInputRef.current?.click()}
                  aria-label="Change group DP"
                  className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow ring-2 ring-white dark:ring-[#17212b]"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <input ref={dpInputRef} type="file" accept="image/*" onChange={(e) => handleImageFile(e, setEditLogoUrl)} className="hidden" />
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {lang === 'bn' ? 'গ্রুপ প্রোফাইল ছবি (DP)' : 'Group Display Picture'}
                </p>
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => dpInputRef.current?.click()}
                    className="px-2.5 py-1 text-[11px] font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 rounded-md hover:bg-sky-100"
                  >
                    {lang === 'bn' ? 'নতুন ছবি দিন' : 'Upload DP'}
                  </button>
                  {editLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setEditLogoUrl('')}
                      className="px-2.5 py-1 text-[11px] font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md"
                    >
                      {lang === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'bn' ? 'গ্রুপের নাম' : 'Group Name'}
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'bn' ? 'বিবরণ' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Slow Mode (sec)
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={slowMode}
                  onChange={(e) => setSlowMode(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={announcementMode}
                  onChange={(e) => setAnnouncementMode(e.target.checked)}
                />
                Announcement Only
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Allowed Domains (comma separated)
              </label>
              <input
                type="text"
                value={allowedDomains}
                onChange={(e) => setAllowedDomains(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Blocked Domains (comma separated)
              </label>
              <input
                type="text"
                value={blockedDomains}
                onChange={(e) => setBlockedDomains(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-lg"
              >
                {lang === 'bn' ? 'সেভ করুন' : 'Save Settings'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Members & Per-Group Promote / Demote Modal */}
      {liveMembersGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setMembersGroup(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={liveMembersGroup.logoUrl} name={liveMembersGroup.name} size="sm" />
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {liveMembersGroup.name}
                  </h2>
                  <p className="text-xs text-slate-500">{liveMembersGroup.members.length} {t.members}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMembersGroup(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto flex-1">
              {liveMembersGroup.members.map((m) => {
                const actorMember = liveMembersGroup.members.find((x) => x.userId === user?.id);
                const canManage = Boolean(
                  user && (user.role === 'owner' || liveMembersGroup.ownerId === user.id || actorMember?.role === 'admin')
                );
                const isGroupOwner = m.userId === liveMembersGroup.ownerId;
                const isBot = m.role === 'bot';
                const isSelf = m.userId === user?.id;

                return (
                  <div key={m.userId} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={m.avatarUrl} name={m.displayName} size="sm" isBot={isBot} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {m.displayName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          @{m.username} · <span className="capitalize">{isGroupOwner ? 'owner' : m.role}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isSelf && !isBot && user && (
                        <button
                          type="button"
                          onClick={() => {
                            setMembersGroup(null);
                            openDmWithUser(m.userId);
                          }}
                          title={lang === 'bn' ? 'পার্সোনাল মেসেজ' : 'Direct Message'}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canManage && !isGroupOwner && !isBot && !isSelf && (
                        <>
                          <select
                            disabled={busyMemberId === m.userId}
                            value={m.role === 'owner' ? 'admin' : m.role}
                            onChange={(e) => handleChangeMemberRole(liveMembersGroup.id, m.userId, e.target.value as UserRole)}
                            aria-label={`Change role for ${m.username}`}
                            className="px-2 py-1 text-xs bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg capitalize"
                          >
                            <option value="member">Member</option>
                            <option value="moderator">Moderator</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button
                            type="button"
                            disabled={busyMemberId === m.userId}
                            onClick={() => handleRemoveMember(liveMembersGroup.id, m.userId, m.displayName)}
                            title={lang === 'bn' ? 'গ্রুপ থেকে সরান' : 'Remove from group'}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
