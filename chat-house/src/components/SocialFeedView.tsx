import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Heart, MessageCircle, Bookmark, Image, Camera, Trash2, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SocialPost, PostComment } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';

export const SocialFeedView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { user, token, setIsAuthModalOpen, openMiniProfileByIdentifier, lang, t } = useApp();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'selfie'>('image');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const loadPosts = useCallback(async () => {
    const res = await fetch('/api/posts');
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts || []);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const loadComments = async (postId: string) => {
    setActiveCommentPostId(postId);
    const res = await fetch(`/api/posts/${postId}/comments`);
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!content.trim() && !mediaUrl) return;
    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(/[\s,]+/)
        .map((s) => s.replace(/^#/, '').trim())
        .filter(Boolean);

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          content: content.trim(),
          mediaUrl: mediaUrl || undefined,
          mediaType: mediaUrl ? mediaType : undefined,
          tags,
        }),
      });
      if (res.ok) {
        setContent('');
        setTagsInput('');
        setMediaUrl(null);
        await loadPosts();
        onToast(lang === 'bn' ? 'পোস্ট প্রকাশিত হয়েছে!' : 'Post published! (+10 pts)');
      } else {
        const d = await res.json();
        onToast(d.error || 'Could not publish post.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadPosts();
  };

  const handleBookmark = async (postId: string) => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/posts/${postId}/bookmark`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadPosts();
  };

  const handleDeletePost = async (postId: string) => {
    if (!token) return;
    const res = await fetch(`/api/posts/${postId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadPosts();
      onToast('Post deleted');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeCommentPostId || !commentText.trim()) return;
    const res = await fetch(`/api/posts/${activeCommentPostId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content: commentText.trim() }),
    });
    if (res.ok) {
      setCommentText('');
      await loadComments(activeCommentPostId);
      await loadPosts();
    }
  };

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      onToast('Camera unavailable or permission denied.');
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const takeSelfieSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    setMediaUrl(canvas.toDataURL('image/jpeg', 0.85));
    setMediaType('selfie');
    closeCamera();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setMediaUrl(reader.result as string);
      setMediaType('image');
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.socialFeed}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {lang === 'bn' ? 'পোস্ট, সেলফি এবং কমিউনিটি আপডেট শেয়ার করুন' : 'Share updates, selfies, and discussions with the community'}
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleCreatePost}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
      >
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t.postPlaceholder}
          className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 resize-none"
        />

        {mediaUrl && (
          <div className="relative inline-block">
            <img src={mediaUrl} alt="Selected preview" className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700" />
            <button
              type="button"
              onClick={() => setMediaUrl(null)}
              aria-label="Remove image"
              className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder={lang === 'bn' ? 'হ্যাশট্যাগ (যেমন: dhaka, tech)' : 'Tags (comma separated, e.g. tech, meetup)'}
          className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300"
        />

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5"
            >
              <Image className="w-4 h-4" />
              {t.uploadPhoto}
            </button>
            <button
              type="button"
              onClick={openCamera}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4" />
              {t.takeSelfie}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || (!content.trim() && !mediaUrl)}
            className="px-4 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-lg"
          >
            {t.postNow}
          </button>
        </div>
      </form>

      {/* Camera modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-4 space-y-3 border border-slate-700">
            <video ref={videoRef} autoPlay playsInline className="w-full rounded-xl bg-black aspect-video object-cover" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeCamera} className="px-4 py-2 text-xs text-slate-600 dark:text-slate-300">
                Cancel
              </button>
              <button type="button" onClick={takeSelfieSnapshot} className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg">
                Capture Selfie
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feed */}
      {posts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {t.noPosts}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const liked = Boolean(user && post.likes.includes(user.id));
            const bookmarked = Boolean(user && post.bookmarks.includes(user.id));
            const canDelete = Boolean(user && (post.authorId === user.id || ['owner', 'admin', 'moderator'].includes(user.role)));

            return (
              <article
                key={post.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openMiniProfileByIdentifier(post.authorId)}
                    className="flex items-center gap-3 text-left"
                  >
                    <Avatar src={post.authorAvatar} name={post.authorName} size="md" />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:underline">
                        {post.authorName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        @{post.authorUsername} · {new Date(post.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      aria-label="Delete post"
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {post.content && (
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </p>
                )}

                {post.mediaUrl && (
                  <img
                    src={post.mediaUrl}
                    alt={post.content || 'Community post media'}
                    className="w-full max-h-[420px] object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                  />
                )}

                {post.tags && post.tags.length > 0 && (
                  <div className="text-xs text-sky-600 dark:text-sky-400">
                    {post.tags.map((tag) => `#${tag}`).join('  ')}
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-1.5 text-xs font-medium tabular-nums ${
                        liked ? 'text-rose-600' : 'text-slate-500 dark:text-slate-400 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                      {post.likes.length}
                    </button>
                    <button
                      type="button"
                      onClick={() => (activeCommentPostId === post.id ? setActiveCommentPostId(null) : loadComments(post.id))}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-sky-600 tabular-nums"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {post.commentsCount}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookmark(post.id)}
                    aria-label="Bookmark post"
                    className={`text-xs ${bookmarked ? 'text-sky-600' : 'text-slate-400 hover:text-sky-600'}`}
                  >
                    <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {activeCommentPostId === post.id && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-400">{t.noComments}</p>
                    ) : (
                      <div className="space-y-2.5">
                        {comments.map((c) => (
                          <div key={c.id} className="flex items-start gap-2.5">
                            <Avatar src={c.authorAvatar} name={c.authorName} size="xs" />
                            <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3 py-2 text-xs flex-1">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">{c.authorName}</span>
                              <span className="text-slate-400 ml-1.5">@{c.authorUsername}</span>
                              <p className="text-slate-700 dark:text-slate-300 mt-0.5">{c.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {token && (
                      <form onSubmit={handleAddComment} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder={t.writeComment}
                          className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        />
                        <button type="submit" aria-label="Post comment" className="p-1.5 bg-sky-600 text-white rounded-lg">
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
