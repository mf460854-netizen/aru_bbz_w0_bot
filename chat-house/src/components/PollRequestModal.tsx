import React, { useState } from 'react';
import { X, Plus, Trash2, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const PollRequestModal: React.FC<{ onSubmitted?: (msg: string) => void }> = ({ onSubmitted }) => {
  const { isPollRequestModalOpen, setIsPollRequestModalOpen, token, activeGroupId, groups, lang } = useApp();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [isMultiChoice, setIsMultiChoice] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedGroupId, setSelectedGroupId] = useState(activeGroupId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isPollRequestModalOpen) return null;

  const targetGroup = selectedGroupId || activeGroupId || groups[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const validOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!targetGroup || !question.trim() || validOptions.length < 2) {
      setError(lang === 'bn' ? 'প্রশ্ন এবং কমপক্ষে ২টি অপশন দিন।' : 'Provide a group, question, and at least 2 options.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/polls/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          groupId: targetGroup,
          question: question.trim(),
          options: validOptions,
          isMultiChoice,
          durationMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit poll request.');
      } else {
        setQuestion('');
        setOptions(['', '']);
        setIsPollRequestModalOpen(false);
        onSubmitted?.(
          lang === 'bn'
            ? 'পোল তৈরির অনুরোধ অ্যাডমিন অনুমোদনের জন্য পাঠানো হয়েছে।'
            : 'Poll request submitted for admin approval.'
        );
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="poll-req-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="poll-req-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? 'পোল তৈরির অনুরোধ' : 'Request Poll Creation'}
          </h2>
          <button
            type="button"
            onClick={() => setIsPollRequestModalOpen(false)}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'bn' ? 'গ্রুপ নির্বাচন করুন' : 'Target Group'}
            </label>
            <select
              value={targetGroup}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'bn' ? 'পোলের প্রশ্ন' : 'Poll Question'}
            </label>
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার প্রশ্ন লিখুন...' : 'Ask the community something...'}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'বিকল্পসমূহ' : 'Options'}
            </label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const next = [...options];
                    next[idx] = e.target.value;
                    setOptions(next);
                  }}
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove option ${idx + 1}`}
                    onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {options.length < 6 && (
              <button
                type="button"
                onClick={() => setOptions([...options, ''])}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 pt-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'আরও অপশন যোগ করুন' : 'Add option'}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isMultiChoice}
                onChange={(e) => setIsMultiChoice(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              {lang === 'bn' ? 'একাধিক নির্বাচন' : 'Allow multiple choices'}
            </label>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">{lang === 'bn' ? 'মিনিট:' : 'Duration (m):'}</label>
              <input
                type="number"
                min={5}
                max={10080}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
                className="w-20 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsPollRequestModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {lang === 'bn' ? 'অনুরোধ জমা দিন' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
