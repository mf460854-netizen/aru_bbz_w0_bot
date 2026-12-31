import React, { useState, useEffect, useCallback } from 'react';
import { Key, Plus, Trash2, Copy, Play } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface SafeKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  expiresAt: string;
  revoked: boolean;
  lastUsedAt?: string;
}

export const DeveloperApiView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { token, setIsAuthModalOpen, t } = useApp();
  const [keys, setKeys] = useState<SafeKey[]>([]);
  const [keyName, setKeyName] = useState('');
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [testOutput, setTestOutput] = useState<string>('');

  const loadKeys = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/developer/keys', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setKeys(data.keys || []);
    }
  }, [token]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/developer/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: keyName.trim(),
        scopes: ['read:messages', 'write:messages', 'bot:trigger', 'read:stats'],
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setKeyName('');
      setNewSecret(data.secret);
      await loadKeys();
      onToast('API Key generated — copy it now.');
    } else {
      onToast(data.error || 'Failed to generate key.');
    }
  };

  const handleRevoke = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/developer/keys/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadKeys();
      onToast('API Key revoked');
    }
  };

  const handleTestApi = async () => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch('/api/developer/test', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setTestOutput(JSON.stringify(data, null, 2));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.developerApi}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Generate scoped API credentials to connect bots, webhooks, and external apps.
        </p>
      </div>

      {/* Generate Key */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.apiKeys}</h2>
        <form onSubmit={handleGenerateKey} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Key label (e.g. Community Sync Bot)"
            className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t.generateApiKey}
          </button>
        </form>

        {newSecret && (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
              Save this key now. For security it will not be shown again:
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono bg-white dark:bg-slate-950 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800 break-all">
                {newSecret}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(newSecret);
                  onToast('Secret copied to clipboard');
                }}
                aria-label="Copy API key"
                className="p-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {keys.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              <Key className="w-7 h-7 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              No API keys created yet.
            </div>
          ) : (
            keys.map((k) => (
              <div key={k.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{k.name}</div>
                  <div className="text-xs font-mono text-slate-500">
                    {k.keyPrefix} · {k.revoked ? 'Revoked' : 'Active'} · {k.scopes.join(', ')}
                  </div>
                </div>
                {!k.revoked && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(k.id)}
                    aria-label={`Revoke ${k.name}`}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Interactive Test & Docs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.apiDocs}</h2>
          <div className="space-y-2 text-xs font-mono">
            {[
              ['GET', '/api/groups', 'List all community groups'],
              ['POST', '/api/groups/:id/messages', 'Send message or slash command'],
              ['GET', '/api/posts', 'Fetch social feed posts'],
              ['GET', '/api/leaderboard', 'Get live ranked leaderboard'],
              ['POST', '/api/bots/event', 'Dispatch bot-to-bot event'],
              ['GET', '/api/logs', 'Query audit logs (Admin/Owner)'],
            ].map(([method, path, desc]) => (
              <div key={path} className="flex items-center gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span className="font-semibold text-sky-600 dark:text-sky-400 w-10 shrink-0">{method}</span>
                <span className="text-slate-900 dark:text-slate-100 truncate">{path}</span>
                <span className="text-slate-400 font-sans ml-auto hidden sm:inline truncate">{desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Live Endpoint Tester</h2>
            <button
              type="button"
              onClick={handleTestApi}
              className="px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              Test POST /api/developer/test
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto min-h-[140px]">
            {testOutput || '// Click "Test POST /api/developer/test" to inspect live authenticated response.'}
          </pre>
        </div>
      </section>
    </div>
  );
};
