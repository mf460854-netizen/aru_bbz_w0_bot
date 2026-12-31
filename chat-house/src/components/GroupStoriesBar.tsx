import React, { useEffect, useRef, useState } from 'react';
import { Plus, X, ChevronLeft, ChevronRight, Eye, Trash2, Image as ImageIcon } from 'lucide-react';
import { Group, GroupStory, User } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

interface GroupStoriesBarProps {
  group: Group;
  currentUser: User | null;
  token: string | null;
  lang: 'en' | 'bn';
  onToast: (msg: string) => void;
}

const STORY_COLORS = ['#0284c7', '#4f46e5', '#059669', '#e11d48', '#d97706', '#0f172a'];

export const GroupStoriesBar: React.FC<GroupStoriesBarProps> = ({
  group,
  currentUser,
  token,
  lang,
  onToast,
}) => {
  const [stories, setStories] = useState<GroupStory[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [storyType, setStoryType] = useState<'text' | 'image'>('text');
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [bgColor, setBgColor] = useState(STORY_COLORS[0]);
  const [posting, setPosting] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const storyMode = group.storyMode || 'all';
  const member = group.members.find((m) => m.userId === currentUser?.id);
  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'owner' ||
        group.ownerId === currentUser.id ||
        member?.role === 'admin' ||
        member?.role === 'owner')
  );
  const canPost = Boolean(
    token &&
      storyMode !== 'off' &&
      (storyMode === 'all' ? (member || isAdmin) : isAdmin)
  );

  const loadStories = async () => {
    try {
      const res = await fetch(`/api/groups/${group.id}/stories`);
      if (res.ok) {
        const data = await res.json();
        setStories(data.stories || []);
      }
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    if (storyMode === 'off') {
      setStories([]);
      return;
    }
    void loadStories();
    const timer = window.setInterval(loadStories, 15000);
    return () => clearInterval(timer);
  }, [group.id, storyMode]);

  useEffect(() => {
    if (viewerIndex === null) return;
    const active = stories[viewerIndex];
    if (active && token && !active.viewers.includes(currentUser?.id || '')) {
      void fetch(`/api/stories/${active.id}/view`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).then(() => loadStories());
    }
    const autoNext = window.setTimeout(() => {
      if (viewerIndex < stories.length - 1) setViewerIndex(viewerIndex + 1);
      else setViewerIndex(null);
    }, 5500);
    return () => clearTimeout(autoNext);
  }, [viewerIndex, stories.length]);

  if (storyMode === 'off') return null;
  if (stories.length === 0 && !canPost) return null;

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ছবি সর্বোচ্চ ৫MB হতে হবে' : 'Image must be under 5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMediaUrl(reader.result as string);
      setStoryType('image');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/groups/${group.id}/stories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: storyType,
          mediaUrl: storyType === 'image' ? mediaUrl : undefined,
          caption: caption.trim(),
          bgColor,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCaption('');
        setMediaUrl('');
        setComposerOpen(false);
        await loadStories();
        onToast(lang === 'bn' ? 'গ্রুপ স্টোরি পোস্ট হয়েছে (২৪ ঘণ্টা)' : 'Group story posted (24h)');
      } else {
        onToast(data.error || 'Could not post story.');
      }
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    if (!token) return;
    const res = await fetch(`/api/stories/${storyId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setViewerIndex(null);
      await loadStories();
      onToast(lang === 'bn' ? 'স্টোরি মুছে ফেলা হয়েছে' : 'Story deleted');
    }
  };

  const activeStory = viewerIndex !== null ? stories[viewerIndex] : null;

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-2 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800 overflow-x-auto shrink-0">
        {canPost && (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex flex-col items-center gap-1 shrink-0 group"
          >
            <div className="w-11 h-11 rounded-full bg-sky-50 dark:bg-sky-950/60 border-2 border-dashed border-[#2AABEE] flex items-center justify-center text-[#2AABEE] group-hover:bg-sky-100 transition-colors">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">
              {lang === 'bn' ? 'স্টোরি দিন' : 'Add Story'}
            </span>
          </button>
        )}

        {stories.map((st, idx) => {
          const seen = currentUser ? st.viewers.includes(currentUser.id) : false;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setViewerIndex(idx)}
              className="flex flex-col items-center gap-1 shrink-0"
            >
              <div
                className={`p-[2px] rounded-full ${
                  seen
                    ? 'bg-slate-300 dark:bg-slate-700'
                    : 'bg-gradient-to-tr from-[#2AABEE] via-sky-400 to-emerald-400'
                }`}
              >
                <div className="p-[2px] bg-white dark:bg-slate-900 rounded-full">
                  <Avatar src={st.authorAvatar} name={st.authorName} size="sm" />
                </div>
              </div>
              <span className="text-[10px] text-slate-700 dark:text-slate-300 max-w-[56px] truncate">
                {st.authorName.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Add Story Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handlePublish}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'নতুন গ্রুপ স্টোরি' : 'New Group Story'}
              </h3>
              <button type="button" onClick={() => setComposerOpen(false)} className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setStoryType('text')}
                className={`py-1.5 rounded-lg ${storyType === 'text' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                {lang === 'bn' ? 'টেক্সট স্টোরি' : 'Text Story'}
              </button>
              <button
                type="button"
                onClick={() => setStoryType('image')}
                className={`py-1.5 rounded-lg ${storyType === 'image' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                {lang === 'bn' ? 'ছবির স্টোরি' : 'Photo Story'}
              </button>
            </div>

            {storyType === 'text' ? (
              <>
                <div
                  style={{ backgroundColor: bgColor }}
                  className="h-44 rounded-2xl p-4 flex items-center justify-center text-white text-center text-base font-semibold"
                >
                  {caption || (lang === 'bn' ? 'আপনার স্টোরি লিখুন...' : 'Write your story...')}
                </div>
                <div className="flex items-center gap-2 justify-center">
                  {STORY_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBgColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full ${bgColor === c ? 'ring-2 ring-offset-2 ring-[#2AABEE]' : ''}`}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                {mediaUrl ? (
                  <img src={mediaUrl} alt="Story preview" className="w-full h-44 object-cover rounded-2xl" />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full h-44 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-1.5 text-slate-500 text-xs hover:border-[#2AABEE]"
                  >
                    <ImageIcon className="w-6 h-6" />
                    {lang === 'bn' ? 'ছবি সিলেক্ট করুন' : 'Choose a photo'}
                  </button>
                )}
              </div>
            )}

            <input
              type="text"
              maxLength={280}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={storyType === 'image' ? (lang === 'bn' ? 'ক্যাপশন (ঐচ্ছিক)' : 'Caption (optional)') : (lang === 'bn' ? 'স্টোরি টেক্সট লিখুন...' : 'Story message...')}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0e1621] border border-slate-200 dark:border-slate-700 rounded-xl"
            />

            <button
              type="submit"
              disabled={posting || (storyType === 'text' ? !caption.trim() : !mediaUrl)}
              className="w-full py-2.5 bg-[#2AABEE] hover:bg-sky-600 disabled:opacity-50 text-white text-sm font-medium rounded-xl"
            >
              {posting ? '...' : (lang === 'bn' ? 'স্টোরি শেয়ার করুন' : 'Share Story (24h)')}
            </button>
          </form>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {activeStory && viewerIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewerIndex(null)}
        >
          <div
            className="relative w-full max-w-sm h-[80vh] max-h-[680px] rounded-3xl overflow-hidden flex flex-col shadow-2xl"
            style={{ backgroundColor: activeStory.type === 'text' ? (activeStory.bgColor || '#0284c7') : '#0f172a' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Progress bars */}
            <div className="absolute top-3 left-3 right-3 z-20 flex gap-1">
              {stories.map((s, i) => (
                <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                  <div className={`h-full bg-white ${i <= viewerIndex ? 'w-full' : 'w-0'}`} />
                </div>
              ))}
            </div>

            {/* Author header */}
            <div className="absolute top-6 left-3 right-3 z-20 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar src={activeStory.authorAvatar} name={activeStory.authorName} size="sm" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{activeStory.authorName}</div>
                  <div className="text-[10px] text-white/75">
                    {new Date(activeStory.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {(activeStory.authorId === currentUser?.id || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => handleDeleteStory(activeStory.id)}
                    aria-label="Delete story"
                    className="p-1.5 rounded-full bg-black/40 hover:bg-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewerIndex(null)}
                  aria-label="Close story"
                  className="p-1.5 rounded-full bg-black/40 hover:bg-black/65"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 flex items-center justify-center relative">
              {activeStory.type === 'image' && activeStory.mediaUrl ? (
                <img src={activeStory.mediaUrl} alt={activeStory.caption || 'Story'} className="w-full h-full object-contain" />
              ) : (
                <p className="px-8 text-center text-white text-xl font-semibold leading-relaxed">
                  {activeStory.caption}
                </p>
              )}

              {viewerIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setViewerIndex(viewerIndex - 1)}
                  aria-label="Previous story"
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/35 text-white hover:bg-black/60"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {viewerIndex < stories.length - 1 && (
                <button
                  type="button"
                  onClick={() => setViewerIndex(viewerIndex + 1)}
                  aria-label="Next story"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/35 text-white hover:bg-black/60"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Caption + Views */}
            <div className="p-4 bg-gradient-to-t from-black/70 to-transparent text-white space-y-1.5 z-20">
              {activeStory.type === 'image' && activeStory.caption && (
                <p className="text-sm text-center">{activeStory.caption}</p>
              )}
              <div className="flex items-center justify-center gap-1 text-[11px] text-white/80">
                <Eye className="w-3.5 h-3.5" />
                {activeStory.viewers.length} {lang === 'bn' ? 'ভিউ' : 'views'}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
