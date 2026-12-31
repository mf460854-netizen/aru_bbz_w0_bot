import React, { useState } from 'react';
import { AlertTriangle, Copy, Check, ExternalLink } from 'lucide-react';
import { WORKSPACE_PROJECT_ID } from '../firebase.ts';

interface UnauthorizedDomainNoticeProps {
  lang: 'en' | 'bn';
  showEmailFallbackNote?: boolean;
}

export const UnauthorizedDomainNotice: React.FC<UnauthorizedDomainNoticeProps> = ({
  lang,
  showEmailFallbackNote = false,
}) => {
  const [copied, setCopied] = useState(false);
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const consoleUrl = `https://console.firebase.google.com/project/${WORKSPACE_PROJECT_ID}/authentication/settings`;
  const bn = lang === 'bn';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hostname);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted browsers
    }
  };

  return (
    <div className="px-3.5 py-3 text-left text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2.5">
      <div className="flex items-start gap-2 font-semibold">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <span>
          {bn
            ? 'এই ডোমেইনটি এখনো Firebase Auth-এ অনুমোদিত নয়'
            : 'This domain is not yet authorized in Firebase Auth'}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
        {bn
          ? 'Google Sign-In চালু করতে নিচের ডোমেইনটি কপি করে Firebase Console → Authentication → Settings → Authorized domains-এ যোগ করুন:'
          : 'To enable Google Sign-In on this site, copy this domain and add it under Firebase Console → Authentication → Settings → Authorized domains:'}
      </p>

      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-lg">
        <code className="text-[11px] font-mono text-slate-800 dark:text-slate-100 truncate">
          {hostname || 'your-domain'}
        </code>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-900 rounded-md shrink-0 transition-colors"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? (bn ? 'কপি হয়েছে' : 'Copied') : (bn ? 'কপি' : 'Copy')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <a
          href={consoleUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-400 hover:underline"
        >
          {bn ? 'Firebase Auth সেটিংস খুলুন' : 'Open Firebase Auth Settings'}
          <ExternalLink className="w-3 h-3" />
        </a>
        {showEmailFallbackNote && (
          <span className="text-[10px] text-amber-700 dark:text-amber-300/90">
            {bn ? 'এখন নিচের ইমেইল ফর্ম দিয়েও ঢুকতে পারবেন' : 'You can still sign in below with email'}
          </span>
        )}
      </div>
    </div>
  );
};
