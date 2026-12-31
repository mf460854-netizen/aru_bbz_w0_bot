import React, { useMemo, useState } from 'react';
import {
  X,
  Link2,
  Copy,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Users,
  Check,
  UserX,
  Image as ImageIcon,
  FileText,
  ExternalLink,
  Bot,
  Camera,
  Lock,
  MessageSquare,
} from 'lucide-react';
import { Group, Message, User } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';
import { buildInviteUrl } from '../utils/core.ts';

interface GroupInfoDrawerProps {
  group: Group;
  messages: Message[];
  currentUser: User | null;
  token: string | null;
  lang: 'en' | 'bn';
  onClose: () => void;
  onRefreshGroups: () => Promise<void>;
  onOpenMemberProfile: (userId: string) => void;
  onLeftGroup: () => void;
  onToast: (msg: string) => void;
}

export const GroupInfoDrawer: React.FC<GroupInfoDrawerProps> = ({
  group,
  messages,
  currentUser,
  token,
  lang,
  onClose,
  onRefreshGroups,
  onOpenMemberProfile,
  onLeftGroup,
  onToast,
}) => {
  const [drawerTab, setDrawerTab] = useState<'members' | 'media' | 'files' | 'links'>('members');
  const [busy, setBusy] = useState(false);

  const actorMember = group.members.find((m) => m.userId === currentUser?.id);
  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'owner' ||
        group.ownerId === currentUser.id ||
        actorMember?.role === 'admin' ||
        actorMember?.role === 'owner')
  );
  const isStaff = Boolean(isAdmin || actorMember?.role === 'moderator');
  const isMember = Boolean(actorMember);

  const inviteUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return buildInviteUrl(origin, group.inviteCode);
  }, [group.inviteCode]);

  const sharedMedia = useMemo(
    () => messages.filter((m) => !m.deletedForEveryone && (m.type === 'image' || m.type === 'video') && m.mediaUrl),
    [messages]
  );
  const sharedFiles = useMemo(
    () => messages.filter((m) => !m.deletedForEveryone && m.type === 'document' && m.mediaUrl),
    [messages]
  );
  const sharedLinks = useMemo(() => {
    const out: Array<{ id: string; url: string; sender: string }> = [];
    const rx = /https?:\/\/[^\s]+/gi;
    for (const m of messages) {
      if (m.deletedForEveryone || !m.content) continue;
      const found = m.content.match(rx);
      if (found) {
        for (const u of found) out.push({ id: `${m.id}_${u}`, url: u, sender: m.senderName });
      }
    }
    return out.slice(-30).reverse();
  }, [messages]);

  const updateSetting = async (patch: Partial<Group>, msg: string) => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok) {
        await onRefreshGroups();
        onToast(msg);
      } else {
        onToast(data.error || 'Could not update setting.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInvite = () => {
    void navigator.clipboard.writeText(inviteUrl);
    onToast(lang === 'bn' ? 'ইনভাইট লিংক কপি হয়েছে!' : 'Invite link copied!');
  };

  const handleResetInvite = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/invite/reset`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefreshGroups();
        onToast(lang === 'bn' ? 'নতুন ইনভাইট লিংক তৈরি হয়েছে' : 'Invite link regenerated');
      } else {
        const d = await res.json();
        onToast(d.error || 'Permission denied.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRequestAction = async (targetUserId: string, action: 'approve' | 'reject') => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/requests/${targetUserId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefreshGroups();
        onToast(
          action === 'approve'
            ? (lang === 'bn' ? 'রিকোয়েস্ট অ্যাপ্রুভ করা হয়েছে' : 'Join request approved')
            : (lang === 'bn' ? 'রিকোয়েস্ট বাতিল করা হয়েছে' : 'Join request rejected')
        );
      } else {
        const d = await res.json();
        onToast(d.error || 'Action failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/leave`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await onRefreshGroups();
        onToast(lang === 'bn' ? 'আপনি গ্রুপ থেকে বের হয়ে গেছেন' : 'You left the group');
        onLeftGroup();
        onClose();
      } else {
        const d = await res.json();
        onToast(d.error || 'Could not leave group.');
      }
    } finally {
      setBusy(false);
    }
  };

  const pendingRequests = group.pendingRequests || [];
  const storyMode = group.storyMode || 'all';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm h-full bg-white dark:bg-[#17212b] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cover & Header */}
        <div className="relative h-28 bg-gradient-to-r from-[#2AABEE] to-indigo-600 shrink-0">
          {group.coverUrl && (
            <img src={group.coverUrl} alt={`${group.name} cover`} className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
          <div className="absolute top-3 left-4 right-3 flex items-center justify-between text-white">
            <span className="text-sm font-semibold drop-shadow">
              {lang === 'bn' ? 'গ্রুপ ইনফো' : 'Group Info'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close group info"
              className="p-1.5 rounded-full bg-black/35 hover:bg-black/55"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {/* Identity */}
          <div className="px-5 pb-4 -mt-9 relative">
            <Avatar
              src={group.logoUrl}
              name={group.name}
              size="xl"
              className="ring-4 ring-white dark:ring-[#17212b] rounded-full"
            />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-2 leading-tight">
              {group.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {lang === 'bn' ? `গ্রুপ · ${group.members.length} সদস্য` : `Group · ${group.members.length} members`}
            </p>
            {group.description && (
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                {group.description}
              </p>
            )}
          </div>

          {/* Invite Link Section */}
          <div className="px-5 py-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Link2 className="w-3.5 h-3.5 text-[#2AABEE]" />
                {lang === 'bn' ? 'গ্রুপ ইনভাইট লিংক' : 'Invite Link'}
              </div>
              {isAdmin && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResetInvite}
                  className="text-[11px] text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] font-mono bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg truncate text-slate-600 dark:text-slate-300">
                {inviteUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="px-2.5 py-1.5 text-xs font-medium bg-[#2AABEE] hover:bg-sky-600 text-white rounded-lg flex items-center gap-1 shrink-0"
              >
                <Copy className="w-3 h-3" />
                {lang === 'bn' ? 'কপি' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Admin WhatsApp-style Group Settings Toggles */}
          {isAdmin && (
            <div className="px-5 py-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {lang === 'bn' ? 'গ্রুপ পারমিশন ও কন্ট্রোল' : 'Group Permissions'}
              </div>

              <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'জয়েন অ্যাপ্রুভাল রিকোয়েস্ট' : 'Approve new members'}
                </span>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={Boolean(group.requireJoinApproval)}
                  onChange={(e) =>
                    updateSetting(
                      { requireJoinApproval: e.target.checked },
                      e.target.checked
                        ? (lang === 'bn' ? 'জয়েন অ্যাপ্রুভাল চালু হয়েছে' : 'Join approval turned ON')
                        : (lang === 'bn' ? 'জয়েন অ্যাপ্রুভাল বন্ধ হয়েছে' : 'Join approval turned OFF')
                    )
                  }
                  className="accent-[#2AABEE] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-slate-400" />
                  {lang === 'bn' ? 'শুধু অ্যাডমিন সেটিংস এডিট করবে' : 'Only admins edit settings'}
                </span>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={group.onlyAdminsEditSettings !== false}
                  onChange={(e) =>
                    updateSetting(
                      { onlyAdminsEditSettings: e.target.checked },
                      e.target.checked
                        ? (lang === 'bn' ? 'শুধু অ্যাডমিন সেটিংস এডিট করতে পারবে' : 'Only admins can edit settings')
                        : (lang === 'bn' ? 'সব সদস্য গ্রুপ ইনফো এডিট করতে পারবে' : 'All members can edit info')
                    )
                  }
                  className="accent-[#2AABEE] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <MessageSquare className="w-3 h-3 text-slate-400" />
                  {lang === 'bn' ? 'শুধু অ্যাডমিন মেসেজ পাঠাবে' : 'Only admins send messages'}
                </span>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={Boolean(group.onlyAdminsSendMessages || group.isAnnouncementMode)}
                  onChange={(e) =>
                    updateSetting(
                      { onlyAdminsSendMessages: e.target.checked, isAnnouncementMode: e.target.checked },
                      e.target.checked
                        ? (lang === 'bn' ? 'শুধু অ্যাডমিন মেসেজ মোড চালু' : 'Only admins can message')
                        : (lang === 'bn' ? 'সবাই মেসেজ পাঠাতে পারবে' : 'Everyone can message')
                    )
                  }
                  className="accent-[#2AABEE] w-4 h-4"
                />
              </label>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Camera className="w-3 h-3 text-slate-400" />
                  {lang === 'bn' ? 'গ্রুপ স্টোরি' : 'Group Story'}
                </span>
                <select
                  disabled={busy}
                  value={storyMode}
                  onChange={(e) =>
                    updateSetting(
                      { storyMode: e.target.value as 'all' | 'admins' | 'off' },
                      lang === 'bn' ? `স্টোরি মোড: ${e.target.value}` : `Story mode: ${e.target.value}`
                    )
                  }
                  className="px-2 py-1 text-xs bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="all">{lang === 'bn' ? 'সবাই (All)' : 'All Members'}</option>
                  <option value="admins">{lang === 'bn' ? 'শুধু অ্যাডমিন' : 'Admins Only'}</option>
                  <option value="off">{lang === 'bn' ? 'বন্ধ (Off)' : 'Off'}</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Bot className="w-3 h-3 text-slate-400" />
                  {lang === 'bn' ? 'বট অটো-রিপ্লাই' : 'Bot Auto-Reply'}
                </span>
                <select
                  disabled={busy}
                  value={group.autoReplyEnabled === true ? 'on' : group.autoReplyEnabled === false ? 'off' : 'global'}
                  onChange={(e) => {
                    const val = e.target.value === 'on' ? true : e.target.value === 'off' ? false : null;
                    void updateSetting(
                      { autoReplyEnabled: val },
                      lang === 'bn' ? `বট অটো-রিপ্লাই: ${e.target.value.toUpperCase()}` : `Auto-reply: ${e.target.value.toUpperCase()}`
                    );
                  }}
                  className="px-2 py-1 text-xs bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="global">{lang === 'bn' ? 'ডিফল্ট (Global)' : 'Global Default'}</option>
                  <option value="on">{lang === 'bn' ? 'চালু (ON)' : 'ON'}</option>
                  <option value="off">{lang === 'bn' ? 'বন্ধ (OFF)' : 'OFF'}</option>
                </select>
              </div>
            </div>
          )}

          {/* Pending Join Requests (Staff only) */}
          {isStaff && pendingRequests.length > 0 && (
            <div className="px-5 py-3.5 space-y-2.5 bg-amber-50/40 dark:bg-amber-950/15">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {lang === 'bn' ? `পেন্ডিং জয়েন রিকোয়েস্ট (${pendingRequests.length})` : `Pending Join Requests (${pendingRequests.length})`}
              </div>
              <div className="space-y-2">
                {pendingRequests.map((req) => (
                  <div key={req.userId} className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenMemberProfile(req.userId)}
                      className="flex items-center gap-2 min-w-0 text-left"
                    >
                      <Avatar src={req.avatarUrl} name={req.displayName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{req.displayName}</div>
                        <div className="text-[11px] text-slate-500 truncate">@{req.username}</div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRequestAction(req.userId, 'approve')}
                        aria-label={`Approve ${req.username}`}
                        className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRequestAction(req.userId, 'reject')}
                        aria-label={`Reject ${req.username}`}
                        className="p-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white"
                      >
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Drawer Tabs: Members / Media / Files / Links */}
          <div>
            <div className="flex border-b border-slate-100 dark:border-slate-800 px-3 pt-2 gap-1 text-xs font-medium">
              {([
                ['members', lang === 'bn' ? 'সদস্য' : 'Members'],
                ['media', lang === 'bn' ? 'মিডিয়া' : 'Media'],
                ['files', lang === 'bn' ? 'ফাইল' : 'Files'],
                ['links', lang === 'bn' ? 'লিংক' : 'Links'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDrawerTab(key)}
                  className={`flex-1 py-2 border-b-2 transition-colors ${
                    drawerTab === key
                      ? 'border-[#2AABEE] text-[#2AABEE]'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {drawerTab === 'members' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {group.members.map((m) => (
                  <button
                    key={m.userId}
                    type="button"
                    onClick={() => onOpenMemberProfile(m.userId)}
                    className="w-full px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={m.avatarUrl} name={m.displayName} size="sm" isBot={m.role === 'bot'} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {m.displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">@{m.username}</div>
                      </div>
                    </div>
                    <span className={`text-[11px] font-medium capitalize shrink-0 ${
                      m.userId === group.ownerId || m.role === 'owner'
                        ? 'text-amber-600 dark:text-amber-400'
                        : m.role === 'admin'
                        ? 'text-sky-600 dark:text-sky-400'
                        : m.role === 'bot'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}>
                      {m.userId === group.ownerId ? 'owner' : m.role}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {drawerTab === 'media' && (
              <div className="p-4">
                {sharedMedia.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 flex flex-col items-center gap-1">
                    <ImageIcon className="w-6 h-6 text-slate-300" />
                    {lang === 'bn' ? 'কোনো ছবি বা ভিডিও নেই' : 'No shared media yet'}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {sharedMedia.slice(-24).reverse().map((m) => (
                      <a
                        key={m.id}
                        href={m.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 block"
                      >
                        {m.type === 'video' ? (
                          <video src={m.mediaUrl} className="w-full h-full object-cover" />
                        ) : (
                          <img src={m.mediaUrl} alt={m.mediaName || 'Media'} className="w-full h-full object-cover" />
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'files' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sharedFiles.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 flex flex-col items-center gap-1">
                    <FileText className="w-6 h-6 text-slate-300" />
                    {lang === 'bn' ? 'কোনো শেয়ার্ড ফাইল নেই' : 'No shared files yet'}
                  </p>
                ) : (
                  sharedFiles.slice(-20).reverse().map((m) => (
                    <a
                      key={m.id}
                      href={m.mediaUrl}
                      download={m.mediaName || 'file'}
                      className="px-5 py-2.5 flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                    >
                      <FileText className="w-4 h-4 text-[#2AABEE] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-slate-800 dark:text-slate-200">{m.mediaName || 'Document'}</div>
                        <div className="text-[10px] text-slate-400">{m.senderName}</div>
                      </div>
                    </a>
                  ))
                )}
              </div>
            )}

            {drawerTab === 'links' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sharedLinks.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 flex flex-col items-center gap-1">
                    <Users className="w-6 h-6 text-slate-300" />
                    {lang === 'bn' ? 'কোনো শেয়ার্ড লিংক নেই' : 'No shared links yet'}
                  </p>
                ) : (
                  sharedLinks.map((lnk) => (
                    <a
                      key={lnk.id}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#2AABEE] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sky-600 dark:text-sky-400">{lnk.url}</div>
                        <div className="text-[10px] text-slate-400">{lnk.sender}</div>
                      </div>
                    </a>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Leave Group ("Lift") */}
        {isMember && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleLeave}
              className="w-full py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              {lang === 'bn' ? 'গ্রুপ থেকে বের হন (Leave)' : 'Leave Group'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
