import React from 'react';
import { X, CheckCheck, BellOff } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({ open, onClose }) => {
  const { notifications, token, refreshNotifications, lang } = useApp();

  if (!open) return null;

  const markAllRead = async () => {
    if (!token) return;
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    await refreshNotifications();
  };

  const markOneRead = async (id: string) => {
    if (!token) return;
    await fetch(`/api/notifications/${id}/read`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    await refreshNotifications();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40" onClick={onClose}>
      <div
        className="w-full max-w-sm h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Notifications"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}
          </h2>
          <div className="flex items-center gap-2">
            {notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'সব পড়া হয়েছে' : 'Mark all read'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center px-6">
              <BellOff className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {lang === 'bn' ? 'এখনো কোনো নোটিফিকেশন নেই' : 'No notifications yet'}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'মেনশন, লাইক, কমেন্ট এবং অ্যাডমিন আপডেট এখানে দেখা যাবে।'
                  : 'Mentions, likes, comments, and admin alerts will appear here.'}
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => markOneRead(n.id)}
                className={`w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                  !n.isRead ? 'bg-sky-50/60 dark:bg-sky-950/20' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{n.title}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
