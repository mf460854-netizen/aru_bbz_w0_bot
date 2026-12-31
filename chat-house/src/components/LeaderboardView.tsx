import React, { useState, useEffect } from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { User } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

export const LeaderboardView: React.FC = () => {
  const { openMiniProfileByIdentifier, lang, t } = useApp();
  const [ranked, setRanked] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard');
      if (res.ok) {
        const data = await res.json();
        setRanked(data.leaderboard || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.leaderboardTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.leaderboardSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={loadLeaderboard}
          className="px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
        </button>
      </div>

      {!loading && ranked.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t.noLeaderboardData}</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 w-16">{t.rank}</th>
                  <th className="py-3 px-4">{t.user}</th>
                  <th className="py-3 px-4 text-right">{t.messagesSent}</th>
                  <th className="py-3 px-4 text-right">{t.likesEarned}</th>
                  <th className="py-3 px-4 text-right">{t.points}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ranked.map((member, idx) => {
                  const ringClass =
                    idx === 0
                      ? 'ring-2 ring-amber-400 rounded-full'
                      : idx === 1
                      ? 'ring-2 ring-slate-400 rounded-full'
                      : idx === 2
                      ? 'ring-2 ring-orange-400 rounded-full'
                      : '';
                  return (
                    <tr
                      key={member.id}
                      onClick={() => openMiniProfileByIdentifier(member.id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {idx === 0 ? '1st' : idx === 1 ? '2nd' : idx === 2 ? '3rd' : `#${idx + 1}`}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar src={member.avatarUrl} name={member.displayName} size="sm" isOnline={member.online} className={ringClass} />
                          <div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">{member.displayName}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              @{member.username} · {member.role}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {member.messagesCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {member.likesReceivedCount}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                        {member.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
