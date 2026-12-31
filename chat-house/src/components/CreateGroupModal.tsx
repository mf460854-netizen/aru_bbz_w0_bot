import React, { useState, useRef } from 'react';
import { X, Loader2, Camera, Trash2, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Avatar } from './Avatar.tsx';

export const CreateGroupModal: React.FC<{ onCreated?: (msg: string) => void }> = ({ onCreated }) => {
  const { isCreateGroupModalOpen, setIsCreateGroupModalOpen, token, refreshGroups, setActiveGroupId, setActiveTab, lang } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [rulesText, setRulesText] = useState(
    'Be respectful to all members.\nNo spam or malicious links.\nFollow admin announcements.'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  if (!isCreateGroupModalOpen) return null;

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError(lang === 'bn' ? 'ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।' : 'Group photo must be under 5 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      const rules = rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, description, logoUrl, coverUrl, rules }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create group.');
      } else {
        await refreshGroups();
        setActiveGroupId(data.group.id);
        setActiveTab('chats');
        setName('');
        setDescription('');
        setLogoUrl('');
        setCoverUrl('');
        setIsCreateGroupModalOpen(false);
        onCreated?.(lang === 'bn' ? `"${data.group.name}" গ্রুপ তৈরি হয়েছে` : `Group "${data.group.name}" created`);
      }
    } catch {
      setError('Network error while creating group.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 id="create-group-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'bn' ? 'নতুন গ্রুপ তৈরি করুন' : 'Create New Group'}
          </h2>
          <button
            type="button"
            onClick={() => setIsCreateGroupModalOpen(false)}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          {/* Group Cover Photo upload */}
          <div className="relative h-24 rounded-xl overflow-hidden bg-gradient-to-r from-[#2AABEE] to-indigo-600">
            {coverUrl && <img src={coverUrl} alt="Group cover preview" className="w-full h-full object-cover" />}
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <input ref={coverRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setCoverUrl)} className="hidden" />
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="px-2.5 py-1 text-[11px] font-medium bg-black/50 hover:bg-black/70 text-white rounded-md backdrop-blur-xs flex items-center gap-1"
              >
                <ImageIcon className="w-3 h-3" />
                {coverUrl ? (lang === 'bn' ? 'কভার বদলান' : 'Change Cover') : (lang === 'bn' ? 'কভার ছবি' : 'Add Cover')}
              </button>
              {coverUrl && (
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  aria-label="Remove group cover"
                  className="p-1 bg-black/50 hover:bg-rose-600 text-white rounded-md backdrop-blur-xs"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Group DP upload */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar src={logoUrl} name={name || 'G'} size="lg" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={lang === 'bn' ? 'গ্রুপ ছবি আপলোড করুন' : 'Upload group photo'}
                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-md ring-2 ring-white dark:ring-[#17212b]"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setLogoUrl)} className="hidden" />
              <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {lang === 'bn' ? 'গ্রুপের ছবি (DP)' : 'Group Photo (DP)'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'bn' ? 'JPG, PNG বা WebP · সর্বোচ্চ ৫MB' : 'JPG, PNG or WebP · Max 5 MB'}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 rounded-md hover:bg-sky-100 dark:hover:bg-sky-500/25"
                >
                  {logoUrl ? (lang === 'bn' ? 'ছবি পরিবর্তন' : 'Change Photo') : (lang === 'bn' ? 'ছবি যোগ করুন' : 'Upload Photo')}
                </button>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md"
                    aria-label="Remove group photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'bn' ? 'গ্রুপের নাম' : 'Group Name'}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: বাংলাদেশ ডেভেলপারস' : 'e.g. Community Lounge'}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'bn' ? 'বিবরণ' : 'Description'}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={lang === 'bn' ? 'এই গ্রুপের উদ্দেশ্য লিখুন...' : 'What is this community about?'}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === 'bn' ? 'গ্রুপের নিয়মাবলী (প্রতি লাইনে একটি)' : 'Group Rules (one per line)'}
            </label>
            <textarea
              rows={3}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateGroupModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white rounded-lg flex items-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {lang === 'bn' ? 'গ্রুপ তৈরি করুন' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
