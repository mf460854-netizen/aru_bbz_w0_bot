import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  VolumeX,
  Volume2,
  Ban,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  MessageSquare,
  Copy,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Avatar } from './Avatar.tsx';

export const MiniProfileModal: React.FC<{ onAction?: (msg: string) => void }> = ({ onAction }) => {
  const {
    miniProfileUser,
    setMiniProfileUser,
    user: currentUser,
    token,
    activeGroupId,
    openDmWithUser,
    updateUser,
    lang,
  } = useApp();
  const [busy, setBusy] = useState(false);

  if (!miniProfileUser) return null;

  const isOwner = currentUser?.role === 'owner';
  const isStaff = currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin' || currentUser.role === 'moderator');
  const isSelf = currentUser?.id === miniProfileUser.id;
  const isTargetBot = miniProfileUser.role === 'bot';
  const isTargetOwner = miniProfileUser.role === 'owner';
  const isBlocked = Boolean(currentUser?.blockedUserIds?.includes(miniProfileUser.id));

  const handleToggleBlock = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${miniProfileUser.id}/block`, {
        method: isBlocked ? 'DELETE' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.user) {
        updateUser(data.user);
        onAction?.(
          isBlocked
            ? (lang === 'bn' ? `@${miniProfileUser.username}-কে আনব্লক করা হয়েছে` : `Unblocked @${miniProfileUser.username}`)
            : (lang === 'bn' ? `@${miniProfileUser.username}-কে ব্লক করা হয়েছে` : `Blocked @${miniProfileUser.username}`)
        );
      } else {
        onAction?.(data.error || 'Action failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const runModAction = async (endpoint: string, body: Record<string, any>, successMsg: string) => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.target) setMiniProfileUser(data.target);
        onAction?.(successMsg);
      } else {
        onAction?.(data.error || 'Action failed.');
      }
    } catch {
      onAction?.('Network error.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onClick={() => setMiniProfileUser(null)}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-24 bg-gradient-to-r from-[#2AABEE] to-[#1d6f9e] relative overflow-hidden">
          {miniProfileUser.coverUrl && (
            <img
              src={miniProfileUser.coverUrl}
              alt={`${miniProfileUser.displayName} cover`}
              className="w-full h-full object-cover"
            />
          )}
          <button
            type="button"
            onClick={() => setMiniProfileUser(null)}
            aria-label="Close profile"
            className="absolute top-3 right-3 p-1.5 rounded-full bg-black/35 text-white hover:bg-black/55"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 -mt-10 relative">
          <div className="flex items-end justify-between mb-3">
            <Avatar
              src={miniProfileUser.avatarUrl}
              name={miniProfileUser.displayName}
              size="xl"
              isBot={isTargetBot}
              isOnline={miniProfileUser.online}
              className="ring-4 ring-white dark:ring-[#17212b] rounded-full"
            />
            <span className="text-xs font-medium text-sky-600 dark:text-sky-400 capitalize pb-1">
              {miniProfileUser.role}
            </span>
          </div>

          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-tight">
            {miniProfileUser.displayName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5 flex-wrap">
            <span>@{miniProfileUser.username} · {miniProfileUser.id}</span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(miniProfileUser.id);
                onAction?.(lang === 'bn' ? 'User ID কপি হয়েছে' : 'User ID copied');
              }}
              aria-label="Copy user ID"
              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-[#2AABEE]"
            >
              <Copy className="w-3 h-3" />
            </button>
          </p>

          {miniProfileUser.bio && (
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-3 leading-relaxed">
              {miniProfileUser.bio}
            </p>
          )}

          {!isSelf && !isTargetBot && currentUser && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetId = miniProfileUser.id;
                  setMiniProfileUser(null);
                  openDmWithUser(targetId);
                }}
                className="flex-1 py-2 text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded-xl flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'মেসেজ পাঠান' : 'Message'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleToggleBlock}
                className={`px-3 py-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 ${
                  isBlocked
                    ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    : 'border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                }`}
              >
                {isBlocked ? <UserCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                {isBlocked ? (lang === 'bn' ? 'আনব্লক' : 'Unblock') : (lang === 'bn' ? 'ব্লক' : 'Block')}
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 mt-4 py-3 border-y border-slate-200 dark:border-slate-800 text-center">
            <div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {miniProfileUser.points}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'পয়েন্ট' : 'Points'}
              </div>
            </div>
            <div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {miniProfileUser.messagesCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'বার্তা' : 'Messages'}
              </div>
            </div>
            <div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {miniProfileUser.warningsCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'সতর্কতা' : 'Warnings'}
              </div>
            </div>
          </div>

          {(miniProfileUser.isMuted || miniProfileUser.isBanned) && (
            <div className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">
              {miniProfileUser.isBanned ? 'Status: Banned' : 'Status: Muted'}
            </div>
          )}

          {isStaff && !isSelf && !isTargetBot && !isTargetOwner && (
            <div className="mt-4 space-y-2">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'মডারেশন অ্যাকশন' : 'Moderation Controls'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runModAction(
                      '/api/moderation/warn',
                      { targetUserId: miniProfileUser.id, reason: 'Staff warning', groupId: activeGroupId },
                      `Warned @${miniProfileUser.username}`
                    )
                  }
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'সতর্ক' : 'Warn'}
                </button>

                {miniProfileUser.isMuted ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runModAction('/api/moderation/unmute', { targetUserId: miniProfileUser.id }, `Unmuted @${miniProfileUser.username}`)
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'আনমিউট' : 'Unmute'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runModAction('/api/moderation/mute', { targetUserId: miniProfileUser.id, durationMinutes: 15 }, `Muted @${miniProfileUser.username} (15m)`)
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'মিউট (১৫মি)' : 'Mute 15m'}
                  </button>
                )}

                {isOwner && (miniProfileUser.isBanned ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runModAction('/api/moderation/unban', { targetUserId: miniProfileUser.id }, `Unbanned @${miniProfileUser.username}`)
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'আনব্যান' : 'Unban'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runModAction('/api/moderation/ban', { targetUserId: miniProfileUser.id, reason: 'Banned by owner' }, `Banned @${miniProfileUser.username}`)
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'ব্যান' : 'Ban'}
                  </button>
                ))}

                {isOwner && (
                  miniProfileUser.role === 'member' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runModAction('/api/moderation/role', { targetUserId: miniProfileUser.id, newRole: 'moderator' }, `Promoted @${miniProfileUser.username} to Moderator`)
                      }
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/50 flex items-center justify-center gap-1.5"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'প্রমোট' : 'Promote'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runModAction('/api/moderation/role', { targetUserId: miniProfileUser.id, newRole: 'member' }, `Demoted @${miniProfileUser.username} to Member`)
                      }
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
                    >
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'ডিমোট' : 'Demote'}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
