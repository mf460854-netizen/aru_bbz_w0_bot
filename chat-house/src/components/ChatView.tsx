import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  Video,
  Mic,
  Square,
  Search,
  Pin,
  Reply,
  Edit3,
  Trash2,
  Lock,
  Plus,
  X,
  BarChart3,
  MessageSquare,
  ChevronLeft,
  Check,
  CheckCheck,
  Terminal,
  LogIn,
  Palette,
  Flag,
  Copy,
  FileText,
  User as UserIcon,
  Music,
  MoreVertical,
  ExternalLink,
  ShieldX,
  AlertTriangle,
  Bookmark,
  Forward,
  Smile,
  ArrowDown,
  Clock,
  AudioLines,
  Ban,
  UserCheck,
  Info,
  Eraser,
} from 'lucide-react';
import { useApp, ChatThemeId } from '../context/AppContext.tsx';
import { Message, DirectMessage, Poll, CustomCommand } from '../types/index.ts';
import { Avatar } from './Avatar.tsx';
import { VoiceMessagePlayer } from './VoiceMessagePlayer.tsx';
import { GroupInfoDrawer } from './GroupInfoDrawer.tsx';
import { GroupStoriesBar } from './GroupStoriesBar.tsx';
import { formatDuration } from '../utils/core.ts';

const BUILTIN_COMMANDS = [
  { cmd: '/play', desc: 'Play real song preview inline' },
  { cmd: '/song', desc: 'Search & play song' },
  { cmd: '/music', desc: 'Alias for /play <song>' },
  { cmd: '/songs', desc: 'List up to 5 matching songs' },
  { cmd: '/lyrics', desc: 'Fetch lyrics: /lyrics artist - title' },
  { cmd: '/help', desc: 'Show all available commands' },
  { cmd: '/profile', desc: 'View your points & activity stats' },
  { cmd: '/id', desc: 'Show your User ID & Group ID' },
  { cmd: '/leaderboard top10', desc: 'Top 10 ranked members' },
  { cmd: '/rules', desc: 'Display current group rules' },
  { cmd: '/groupinfo', desc: 'Show group info & invite code' },
  { cmd: '/admins', desc: 'List group staff' },
  { cmd: '/members', desc: 'List group members' },
  { cmd: '/online', desc: 'List currently online members' },
  { cmd: '/stats', desc: 'Show group statistics' },
  { cmd: '/invite', desc: 'Show group invite code' },
  { cmd: '/botinfo', desc: 'HouseBot status & version' },
  { cmd: '/ping', desc: 'Check bot uptime & response' },
  { cmd: '/time', desc: 'Show current server time' },
  { cmd: '/calc', desc: 'Safe math: /calc 25*4+10' },
  { cmd: '/roll', desc: 'Roll dice: /roll [sides]' },
  { cmd: '/flip', desc: 'Flip a coin (Heads/Tails)' },
  { cmd: '/choose', desc: 'Pick randomly: /choose A | B | C' },
  { cmd: '/reverse', desc: 'Reverse any text' },
  { cmd: '/quote', desc: 'Get a random quote' },
  { cmd: '/pollrequest', desc: 'Usage: /pollrequest Question? | A | B' },
  { cmd: '/warn', desc: 'Staff: /warn @username [reason]' },
  { cmd: '/clearwarn', desc: 'Admin: /clearwarn @username' },
  { cmd: '/mute', desc: 'Staff: /mute @username [minutes]' },
  { cmd: '/unmute', desc: 'Staff: /unmute @username' },
  { cmd: '/ban', desc: 'Admin: /ban @username [reason]' },
  { cmd: '/unban', desc: 'Admin: /unban @username' },
  { cmd: '/promote', desc: 'Admin: /promote @username' },
  { cmd: '/demote', desc: 'Admin: /demote @username' },
  { cmd: '/lock', desc: 'Staff: Lock chat room' },
  { cmd: '/unlock', desc: 'Staff: Unlock chat room' },
  { cmd: '/slowmode', desc: 'Admin: /slowmode <seconds>' },
  { cmd: '/announce', desc: 'Staff: /announce <message>' },
  { cmd: '/weather', desc: 'Live weather: /weather Dhaka' },
  { cmd: '/wiki', desc: 'Wikipedia summary (EN/BN)' },
  { cmd: '/define', desc: 'Dictionary: /define <word>' },
  { cmd: '/qr', desc: 'Generate QR code: /qr <text>' },
  { cmd: '/joke', desc: 'Get a random live joke' },
  { cmd: '/remind', desc: 'Reminder: /remind 5 <message>' },
  { cmd: '/poll', desc: 'Staff: /poll Q? | A | B' },
  { cmd: '/userinfo', desc: 'Member stats: /userinfo [@user]' },
  { cmd: '/menu', desc: 'Rich bot command menu with logo' },
  { cmd: '/rps', desc: 'Play RPS: /rps rock|paper|scissors' },
  { cmd: '/guess', desc: 'Number guessing game (1-100)' },
  { cmd: '/trivia', desc: 'Live quiz game (+20 pts)' },
  { cmd: '/word', desc: 'Word scramble game (+15 pts)' },
  { cmd: '/answer', desc: 'Submit answer for quiz/word' },
  { cmd: '/slots', desc: 'Spin emoji slot machine' },
  { cmd: '/8ball', desc: 'Ask Magic 8-Ball a question' },
];

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '😂', '👏', '🎉'];
const COMPOSER_EMOJIS = [
  '😀', '😂', '😍', '🥰', '😎', '🤔', '😭', '😡',
  '👍', '👎', '❤️', '🔥', '🎉', '👏', '🙏', '✨',
  '🎵', '🎧', '💯', '🤝', '🫡', '🚀', '💬', '⭐',
  '🇧🇩', '☀️', '🌙', '☕', '✅', '⚠️', '📌', '🎤',
];

function getDateLabel(iso: string, lang: 'en' | 'bn'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return lang === 'bn' ? 'আজ' : 'Today';
  if (d.toDateString() === yesterday.toDateString()) return lang === 'bn' ? 'গতকাল' : 'Yesterday';
  return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : undefined, {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

const CHAT_THEMES: Record<
  ChatThemeId,
  { label: string; swatch: string; canvas: string; ownBubble: string; ownMeta: string }
> = {
  telegram: {
    label: 'Telegram',
    swatch: 'bg-[#2AABEE]',
    canvas:
      'bg-gradient-to-br from-[#dceef8] via-[#e7f2f8] to-[#d9e8dc] dark:from-[#0e1621] dark:via-[#121d2b] dark:to-[#0f1722]',
    ownBubble: 'bg-[#2AABEE] text-white dark:bg-[#2b5278] dark:text-slate-50',
    ownMeta: 'text-sky-100/90 dark:text-sky-200/75',
  },
  ocean: {
    label: 'Ocean',
    swatch: 'bg-sky-600',
    canvas:
      'bg-gradient-to-br from-sky-100 via-blue-50 to-cyan-100 dark:from-slate-950 dark:via-sky-950/60 dark:to-slate-900',
    ownBubble: 'bg-sky-600 text-white dark:bg-sky-700',
    ownMeta: 'text-sky-100',
  },
  forest: {
    label: 'Forest',
    swatch: 'bg-emerald-600',
    canvas:
      'bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-100 dark:from-[#0c1a17] dark:via-[#10221d] dark:to-slate-950',
    ownBubble: 'bg-emerald-600 text-white dark:bg-emerald-700',
    ownMeta: 'text-emerald-100',
  },
  warm: {
    label: 'Warm',
    swatch: 'bg-amber-600',
    canvas:
      'bg-gradient-to-br from-amber-50 via-orange-50/70 to-stone-100 dark:from-[#1d1712] dark:via-[#1a1512] dark:to-slate-950',
    ownBubble: 'bg-amber-600 text-white dark:bg-amber-700',
    ownMeta: 'text-amber-100',
  },
  slate: {
    label: 'Minimal',
    swatch: 'bg-slate-700',
    canvas: 'bg-slate-100 dark:bg-slate-950',
    ownBubble: 'bg-slate-800 text-white dark:bg-slate-700',
    ownMeta: 'text-slate-300',
  },
};

interface DmConversation {
  user: { id: string; username: string; displayName: string; avatarUrl: string; role: string; online: boolean };
  lastMessage: { content: string; createdAt: string; senderId: string } | null;
  count: number;
}

const PollCard: React.FC<{ pollId: string; token: string | null; userId?: string; onToast: (m: string) => void }> = ({
  pollId,
  token,
  userId,
  onToast,
}) => {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [voting, setVoting] = useState(false);

  const loadPoll = useCallback(async () => {
    try {
      const res = await fetch(`/api/polls/${pollId}`);
      if (res.ok) {
        const data = await res.json();
        setPoll(data.poll);
      }
    } catch {
      // ignore transient error
    }
  }, [pollId]);

  useEffect(() => {
    loadPoll();
  }, [loadPoll]);

  const handleVote = async (optionId: string) => {
    if (!token) {
      onToast('Sign in to vote.');
      return;
    }
    setVoting(true);
    try {
      const res = await fetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ optionId }),
      });
      const data = await res.json();
      if (res.ok) setPoll(data.poll);
      else onToast(data.error || 'Could not record vote.');
    } finally {
      setVoting(false);
    }
  };

  if (!poll) return null;

  return (
    <div className="mt-2 p-3.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 w-full max-w-sm shadow-xs">
      <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1">
        <BarChart3 className="w-3.5 h-3.5" />
        <span>{poll.isClosed ? 'Poll Closed' : poll.isMultiChoice ? 'Multi-choice Poll' : 'Live Poll'}</span>
      </div>
      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2.5">{poll.question}</div>
      <div className="space-y-1.5">
        {poll.options.map((opt) => {
          const pct = poll.totalVotes > 0 ? Math.round((opt.votes.length / poll.totalVotes) * 100) : 0;
          const voted = userId ? opt.votes.includes(userId) : false;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={voting || poll.isClosed}
              onClick={() => handleVote(opt.id)}
              className={`relative w-full text-left px-3 py-2 rounded-lg border text-xs overflow-hidden transition-colors ${
                voted
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-400'
              }`}
            >
              <div className="absolute inset-y-0 left-0 bg-sky-500/15 transition-all" style={{ width: `${pct}%` }} />
              <div className="relative flex items-center justify-between gap-2">
                <span className="font-medium flex items-center gap-1.5">
                  {voted && <Check className="w-3.5 h-3.5 text-sky-600" />}
                  {opt.text}
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {pct}% ({opt.votes.length})
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-2 text-[11px] text-slate-500 tabular-nums">
        {poll.totalVotes} votes · {poll.creatorName}
      </div>
    </div>
  );
};

export const ChatView: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const {
    user,
    token,
    groups,
    activeGroupId,
    activeDmUserId,
    chatTheme,
    setChatTheme,
    chatWallpaper,
    setChatWallpaper,
    setActiveGroupId,
    setActiveDmUserId,
    setIsAuthModalOpen,
    setIsCreateGroupModalOpen,
    setIsPollRequestModalOpen,
    openMiniProfileByIdentifier,
    refreshGroups,
    updateUser,
    lang,
    t,
  } = useApp();

  const [sidebarFilter, setSidebarFilter] = useState<'all' | 'groups' | 'direct'>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [dmConvos, setDmConvos] = useState<DmConversation[]>([]);
  const [groupMessages, setGroupMessages] = useState<Message[]>([]);
  const [dmMessages, setDmMessages] = useState<DirectMessage[]>([]);
  const [customCommands, setCustomCommands] = useState<CustomCommand[]>([]);
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceLang, setVoiceLang] = useState<'bn-BD' | 'en-US'>(lang === 'bn' ? 'bn-BD' : 'en-US');
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<any>(null);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; senderName: string; content: string } | null>(null);
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [contextMsg, setContextMsg] = useState<(Message | DirectMessage) | null>(null);
  const [forwardMsg, setForwardMsg] = useState<(Message | DirectMessage) | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  // Media & Voice state
  const [pendingMedia, setPendingMedia] = useState<{
    url: string;
    name: string;
    type: 'image' | 'video' | 'audio' | 'document';
    size: number;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<Record<string, number>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const isDmMode = Boolean(activeDmUserId);
  const isSavedMessages = Boolean(isDmMode && user && activeDmUserId === user.id);
  const activeGroup = !isDmMode ? groups.find((g) => g.id === activeGroupId) || null : null;
  const activeDmPeer = isDmMode && !isSavedMessages
    ? dmConvos.find((c) => c.user.id === activeDmUserId)?.user || null
    : null;

  const memberEntry = activeGroup?.members.find((m) => m.userId === user?.id);
  const isStaff = Boolean(
    user && (user.role === 'owner' || activeGroup?.ownerId === user.id || (memberEntry && ['owner', 'admin', 'moderator'].includes(memberEntry.role)))
  );
  const isMember = Boolean(user && (memberEntry || user.role === 'owner'));
  const theme = CHAT_THEMES[chatTheme] || CHAT_THEMES.telegram;

  const loadDmConvos = useCallback(async () => {
    if (!token) {
      setDmConvos([]);
      return;
    }
    try {
      const res = await fetch('/api/dms/conversations', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setDmConvos(data.conversations || []);
      }
    } catch {
      // ignore
    }
  }, [token]);

  const loadMessages = useCallback(async () => {
    if (!token) {
      setGroupMessages([]);
      setDmMessages([]);
      return;
    }
    try {
      if (isDmMode && activeDmUserId) {
        const res = await fetch(`/api/dms/${activeDmUserId}`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setDmMessages(data.messages || []);
        }
      } else if (activeGroupId) {
        const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setGroupMessages(data.messages || []);
        }
      }
    } catch {
      // ignore polling errors
    }
  }, [activeGroupId, activeDmUserId, isDmMode, token]);

  useEffect(() => {
    loadMessages();
    loadDmConvos();
    if (!token) return;

    // Instant real-time updates via Server-Sent Events (SSE)
    const es = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
    const onGroupMsg = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data);
        const incoming = data?.message as Message | undefined;
        if (data?.groupId === activeGroupId && incoming && !isDmMode) {
          setGroupMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            const cleaned = prev.filter(
              (m) =>
                !(
                  m.id.startsWith('tmp_') &&
                  m.senderId === incoming.senderId &&
                  m.content.trim() === incoming.content.trim()
                )
            );
            return [...cleaned, incoming];
          });
        }
      } catch {
        // ignore malformed event
      }
    };
    const onGroupMsgUpdate = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data);
        const updated = data?.message as Message | undefined;
        if (data?.groupId === activeGroupId && updated && !isDmMode) {
          setGroupMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
          );
        }
      } catch {
        // ignore malformed event
      }
    };
    const onDmMsg = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data);
        const msg = data?.message as DirectMessage | undefined;
        if (!msg) return;
        const belongsHere =
          isDmMode &&
          activeDmUserId &&
          ((msg.senderId === user?.id && msg.receiverId === activeDmUserId) ||
            (msg.senderId === activeDmUserId && msg.receiverId === user?.id));
        if (belongsHere) {
          setDmMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            const cleaned = prev.filter(
              (m) =>
                !(
                  m.id.startsWith('tmp_') &&
                  m.senderId === msg.senderId &&
                  m.content.trim() === msg.content.trim()
                )
            );
            return [...cleaned, msg];
          });
        }
        void loadDmConvos();
      } catch {
        // ignore malformed event
      }
    };
    es.addEventListener('group_message', onGroupMsg);
    es.addEventListener('group_message_update', onGroupMsgUpdate);
    es.addEventListener('dm_message', onDmMsg);

    // Light safety fallback poll (12s)
    const interval = setInterval(() => {
      loadMessages();
      loadDmConvos();
    }, 12000);

    return () => {
      es.close();
      clearInterval(interval);
    };
  }, [loadMessages, loadDmConvos, token, activeGroupId, activeDmUserId, isDmMode, user?.id]);

  useEffect(() => {
    fetch('/api/bots/commands')
      .then((r) => (r.ok ? r.json() : { commands: [] }))
      .then((d) => setCustomCommands((d.commands || []).filter((c: CustomCommand) => c.enabled)))
      .catch(() => {});
  }, [activeGroupId]);

  const activeList = isDmMode ? dmMessages : groupMessages;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeList.length, activeGroupId, activeDmUserId]);

  const handleJoinGroup = async (groupId: string) => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/groups/${groupId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshGroups();
      await loadMessages();
      onToast(lang === 'bn' ? 'গ্রুপে যোগ দিয়েছেন' : 'Joined group');
    }
  };

  const stopVoiceSongSearch = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore stop error
    }
    setVoiceListening(false);
  };

  const startVoiceSongSearch = (targetLang?: 'bn-BD' | 'en-US') => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(
        lang === 'bn'
          ? 'আপনার ব্রাউজারে ভয়েস সার্চ সাপোর্ট নেই (Chrome/Edge ব্যবহার করুন)।'
          : 'Voice search is not supported in this browser. Try Chrome or Edge.'
      );
      return;
    }
    stopVoiceSongSearch();
    setVoiceError('');
    const rec = new SpeechRec();
    rec.lang = targetLang || voiceLang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onstart = () => setVoiceListening(true);
    rec.onerror = (ev: any) => {
      setVoiceListening(false);
      if (ev?.error === 'not-allowed') {
        setVoiceError(lang === 'bn' ? 'মাইক্রোফোন অনুমতি দেওয়া হয়নি।' : 'Microphone permission denied.');
      } else if (ev?.error !== 'aborted') {
        setVoiceError(lang === 'bn' ? 'কথা স্পষ্টভাবে শোনা যায়নি, আবার চেষ্টা করুন।' : 'Could not hear clearly. Please try again.');
      }
    };
    rec.onresult = (ev: any) => {
      let text = '';
      for (let i = 0; i < ev.results.length; i++) {
        text += ev.results[i][0]?.transcript || '';
      }
      setVoiceTranscript(text.trim());
    };
    rec.onend = () => setVoiceListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setVoiceListening(false);
    }
  };

  const sendDirectCommandText = async (commandText: string) => {
    if (!token || !activeGroupId || !commandText.trim()) return;
    setVoiceModalOpen(false);
    stopVoiceSongSearch();
    const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type: 'text', content: commandText.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onToast(data.error || 'Could not send command.');
    } else {
      setGroupMessages((prev) => {
        let next = [...prev];
        if (data.commandMessage && !next.some((m) => m.id === data.commandMessage.id)) next.push(data.commandMessage);
        if (data.message && !next.some((m) => m.id === data.message.id)) next.push(data.message);
        return next;
      });
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }

    if (editingMsg && !isDmMode) {
      if (!input.trim()) return;
      const res = await fetch(`/api/messages/${editingMsg.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: input.trim() }),
      });
      if (res.ok) {
        setEditingMsg(null);
        setInput('');
        await loadMessages();
      } else {
        const d = await res.json();
        onToast(d.error || 'Could not edit message.');
      }
      return;
    }

    if (!input.trim() && !pendingMedia) return;
    const draftText = input.trim();
    const draftMedia = pendingMedia;
    const draftReply = replyTo;
    const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    // Instant optimistic UI: clear composer & show bubble immediately (0ms!)
    setInput('');
    setReplyTo(null);
    setPendingMedia(null);
    setShowEmojiPicker(false);

    if (user) {
      if (isDmMode && activeDmUserId) {
        const tempDm: DirectMessage = {
          id: tempId,
          senderId: user.id,
          senderName: user.displayName,
          senderUsername: user.username,
          senderAvatar: user.avatarUrl,
          receiverId: activeDmUserId,
          type: draftMedia ? draftMedia.type : 'text',
          content: draftText,
          mediaUrl: draftMedia?.url,
          mediaName: draftMedia?.name,
          mediaSize: draftMedia?.size,
          replyToId: draftReply?.id,
          replyToSnippet: draftReply?.content?.slice(0, 80),
          replyToSender: draftReply?.senderName,
          reactions: [],
          createdAt: nowIso,
        };
        setDmMessages((prev) => [...prev, tempDm]);
      } else if (activeGroupId) {
        const tempMsg: Message = {
          id: tempId,
          groupId: activeGroupId,
          senderId: user.id,
          senderName: user.displayName,
          senderUsername: user.username,
          senderAvatar: user.avatarUrl,
          senderRole: memberEntry ? memberEntry.role : user.role,
          type: draftMedia ? draftMedia.type : 'text',
          content: draftText,
          mediaUrl: draftMedia?.url,
          mediaName: draftMedia?.name,
          mediaSize: draftMedia?.size,
          replyToId: draftReply?.id,
          replyToSnippet: draftReply?.content?.slice(0, 80),
          replyToSender: draftReply?.senderName,
          reactions: [],
          createdAt: nowIso,
        };
        setGroupMessages((prev) => [...prev, tempMsg]);
      }
    }

    setSending(true);
    try {
      const payload: Record<string, any> = {
        type: draftMedia ? draftMedia.type : 'text',
        content: draftText,
        replyToId: draftReply?.id,
      };
      if (draftMedia) {
        payload.mediaUrl = draftMedia.url;
        payload.mediaName = draftMedia.name;
        payload.mediaSize = draftMedia.size;
      }

      const endpoint = isDmMode && activeDmUserId ? `/api/dms/${activeDmUserId}` : `/api/groups/${activeGroupId}/messages`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        // Rollback optimistic message on error
        if (isDmMode) setDmMessages((prev) => prev.filter((m) => m.id !== tempId));
        else setGroupMessages((prev) => prev.filter((m) => m.id !== tempId));
        setInput(draftText);
        if (draftMedia) setPendingMedia(draftMedia);
        onToast(data.error || 'Failed to send message.');
      } else if (isDmMode && data.message) {
        setDmMessages((prev) => {
          const withoutTemp = prev.filter((m) => m.id !== tempId);
          if (withoutTemp.some((m) => m.id === data.message.id)) return withoutTemp;
          return [...withoutTemp, data.message];
        });
        void loadDmConvos();
      } else {
        // Group message or slash command reply — replace temp cleanly without duplicate
        setGroupMessages((prev) => {
          let next = prev.filter((m) => m.id !== tempId);
          if (data.commandMessage && !next.some((m) => m.id === data.commandMessage.id)) {
            next = [...next, data.commandMessage];
          }
          if (data.message && !next.some((m) => m.id === data.message.id)) {
            next = [...next, data.message];
          }
          return next;
        });
      }
    } catch {
      if (isDmMode) setDmMessages((prev) => prev.filter((m) => m.id !== tempId));
      else setGroupMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(draftText);
      if (draftMedia) setPendingMedia(draftMedia);
      onToast('Network error sending message.');
    } finally {
      setSending(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, forcedType?: 'image' | 'video' | 'document') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ফাইল সাইজ ২৫ এমবির কম হতে হবে।' : 'File must be under 25 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const inferred: 'image' | 'video' | 'audio' | 'document' =
        forcedType ||
        (file.type.startsWith('image/')
          ? 'image'
          : file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
          ? 'audio'
          : 'document');
      setPendingMedia({ url: dataUrl, name: file.name, type: inferred, size: file.size });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startRecording = async () => {
    if (!token) {
      setIsAuthModalOpen(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime =
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
      const startedAt = Date.now();
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const mime = recorder.mimeType || 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size === 0) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const url = reader.result as string;
          const endpoint = isDmMode && activeDmUserId ? `/api/dms/${activeDmUserId}` : `/api/groups/${activeGroupId}/messages`;
          if (!token || (!activeGroupId && !activeDmUserId)) return;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              type: 'voice',
              content: '',
              mediaUrl: url,
              mediaName: `voice_${Date.now()}.${ext}`,
              mediaDuration: elapsedSec,
            }),
          });
          if (res.ok) await loadMessages();
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      onToast(lang === 'bn' ? 'মাইক্রোফোন অ্যাক্সেস পাওয়া যায়নি।' : 'Microphone access denied or unavailable.');
    }
  };

  const stopRecording = (send: boolean) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      if (!send) {
        rec.onstop = () => rec.stream.getTracks().forEach((tr) => tr.stop());
      }
      rec.stop();
    }
    setIsRecording(false);
    if (!send) setRecordSeconds(0);
  };

  const handleReact = async (msgId: string, emoji: string) => {
    if (!token) return;
    const url = isDmMode ? `/api/dms/messages/${msgId}/react` : `/api/messages/${msgId}/react`;
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ emoji }),
    });
    setContextMsg(null);
    await loadMessages();
  };

  const handleDeleteForMe = async (msgId: string) => {
    if (!token) return;
    const url = isDmMode ? `/api/dms/messages/${msgId}?scope=me` : `/api/messages/${msgId}/for-me`;
    await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setContextMsg(null);
    await loadMessages();
  };

  const handleDeleteForEveryone = async (msgId: string) => {
    if (!token) return;
    const url = isDmMode ? `/api/dms/messages/${msgId}?scope=everyone` : `/api/messages/${msgId}/for-everyone`;
    const res = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setContextMsg(null);
    if (res.ok) {
      await loadMessages();
      onToast(lang === 'bn' ? 'সবার জন্য মুছে ফেলা হয়েছে' : 'Deleted for everyone');
    } else {
      const d = await res.json();
      onToast(d.error || 'Could not delete message.');
    }
  };

  const handleRejectMessage = async (msgId: string, warn: boolean) => {
    if (!token || isDmMode) return;
    const res = await fetch(`/api/messages/${msgId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ warn, reason: warn ? 'Rejected & warned by staff' : 'Rejected by moderation' }),
    });
    setContextMsg(null);
    if (res.ok) {
      await loadMessages();
      onToast(
        warn
          ? (lang === 'bn' ? 'মেসেজ রিজেক্ট, ডিলিট ও সতর্কতা পাঠানো হয়েছে' : 'Message rejected, deleted & warned')
          : (lang === 'bn' ? 'মেসেজ রিজেক্ট ও ডিলিট করা হয়েছে' : 'Message rejected & deleted')
      );
    } else {
      const d = await res.json();
      onToast(d.error || 'Permission denied.');
    }
  };

  const handleReport = async (msgId: string) => {
    if (!token || isDmMode) return;
    const res = await fetch(`/api/messages/${msgId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reason: 'Flagged from chat for review' }),
    });
    setContextMsg(null);
    if (res.ok) onToast(lang === 'bn' ? 'রিপোর্ট অ্যাডমিন রিভিউতে পাঠানো হয়েছে' : 'Reported for admin review');
  };

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onToast(lang === 'bn' ? 'ছবির সাইজ ৪MB এর কম হতে হবে।' : 'Wallpaper must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setChatWallpaper(reader.result as string);
      setShowThemePicker(false);
      onToast(lang === 'bn' ? 'চ্যাট ব্যাকগ্রাউন্ড ছবি সেট হয়েছে' : 'Chat wallpaper updated');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startLongPress = (msg: Message | DirectMessage) => {
    if (msg.deletedForEveryone) return;
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      setContextMsg(msg);
      if (navigator.vibrate) navigator.vibrate(15);
    }, 420);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePin = async (msgId: string) => {
    if (!token || !activeGroupId) return;
    const res = await fetch(`/api/groups/${activeGroupId}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messageId: msgId }),
    });
    if (res.ok) {
      await refreshGroups();
      onToast('Message pinned');
    }
  };

  const handleUnpin = async () => {
    if (!token || !activeGroupId) return;
    const res = await fetch(`/api/groups/${activeGroupId}/unpin`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshGroups();
      onToast('Message unpinned');
    }
  };

  const handleForwardMessage = async (targetType: 'group' | 'dm', targetId: string, label: string) => {
    if (!token || !forwardMsg) return;
    const res = await fetch(`/api/messages/${forwardMsg.id}/forward`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sourceType: isDmMode ? 'dm' : 'group',
        targetType,
        targetId,
      }),
    });
    setForwardMsg(null);
    if (res.ok) {
      onToast(lang === 'bn' ? `"${label}"-এ ফরওয়ার্ড করা হয়েছে` : `Forwarded to ${label}`);
      if ((targetType === 'group' && targetId === activeGroupId) || (targetType === 'dm' && targetId === activeDmUserId)) {
        await loadMessages();
      }
      await loadDmConvos();
    } else {
      const d = await res.json();
      onToast(d.error || 'Could not forward message.');
    }
  };

  const handleScrollMessages = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 180);
  };

  // Slash command suggestions (only in groups)
  const showCmdSuggestions = !isDmMode && input.startsWith('/') && !input.includes(' ');
  const allSuggestions = [
    ...BUILTIN_COMMANDS,
    ...customCommands.map((c) => ({ cmd: c.command, desc: `Custom: ${c.description}` })),
  ].filter((item) => item.cmd.toLowerCase().startsWith(input.toLowerCase()));

  const renderMessageText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(@[a-zA-Z0-9_]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        const handle = part.slice(1);
        return (
          <button
            key={i}
            type="button"
            onClick={() => openMiniProfileByIdentifier(handle)}
            className="font-semibold underline decoration-dotted hover:decoration-solid"
          >
            {part}
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  const pinnedMessage = activeGroup?.pinnedMessageId
    ? groupMessages.find((m) => m.id === activeGroup.pinnedMessageId)
    : null;

  const displayedMessages = searchQuery.trim()
    ? activeList.filter((m) => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
    : activeList;

  const filteredGroups = groups.filter((g) => g.name.toLowerCase().includes(sidebarSearch.toLowerCase()));
  const filteredDms = dmConvos.filter(
    (c) =>
      c.user.displayName.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
      c.user.username.toLowerCase().includes(sidebarSearch.toLowerCase())
  );

  const hasActiveThread = Boolean(activeGroup || activeDmUserId);
  const showGroupsListMobile = Boolean(token && hasActiveThread && !mobileShowChat);

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-white dark:bg-slate-900 overflow-x-hidden">
      {/* Telegram-style Unified Left Sidebar */}
      <aside
        className={`${
          showGroupsListMobile ? 'flex' : 'hidden md:flex'
        } w-full md:w-80 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900`}
      >
        <div className="p-3 space-y-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'চ্যাট ও মানুষ খুঁজুন...' : 'Search chats & people...'}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 rounded-full text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={() => (token ? setIsCreateGroupModalOpen(true) : setIsAuthModalOpen(true))}
              aria-label="Create group"
              className="p-2 rounded-full bg-[#2AABEE] hover:bg-sky-600 text-white transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-full">
            {(
              [
                ['all', lang === 'bn' ? 'সব' : 'All'],
                ['groups', lang === 'bn' ? 'গ্রুপ' : 'Groups'],
                ['direct', lang === 'bn' ? 'পার্সোনাল' : 'Direct'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSidebarFilter(id)}
                className={`flex-1 py-1 text-[11px] font-medium rounded-full transition-colors ${
                  sidebarFilter === id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {/* Pinned Saved Messages (Telegram-style self-DM) */}
          {token && user && sidebarFilter !== 'groups' && (
            <button
              type="button"
              onClick={() => {
                setActiveDmUserId(user.id);
                setMobileShowChat(true);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                isSavedMessages ? 'bg-[#2AABEE]/15 dark:bg-[#2b5278]/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2AABEE] to-sky-600 text-white flex items-center justify-center shrink-0">
                <Bookmark className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {lang === 'bn' ? 'সেভড মেসেজেস' : 'Saved Messages'}
                  </span>
                  <span className="text-[10px] text-sky-500 font-medium shrink-0">Pin</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {lang === 'bn' ? 'ব্যক্তিগত নোট, লিঙ্ক ও ফাইল রাখুন' : 'Your private cloud notes & media'}
                </div>
              </div>
            </button>
          )}

          {/* Groups Section */}
          {sidebarFilter !== 'direct' &&
            filteredGroups.map((g) => {
              const active = !isDmMode && g.id === activeGroupId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setActiveDmUserId(null);
                    setActiveGroupId(g.id);
                    setMobileShowChat(true);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    active ? 'bg-[#2AABEE]/15 dark:bg-[#2b5278]/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Avatar src={g.logoUrl} name={g.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                        {g.name}
                        {g.isLocked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">Group</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                      {g.members.length} {t.members}
                      {g.description ? ` · ${g.description}` : ''}
                    </div>
                  </div>
                </button>
              );
            })}

          {/* Personal DM Section */}
          {sidebarFilter !== 'groups' && token && filteredDms.length > 0 && (
            <>
              {sidebarFilter === 'all' && (
                <div className="px-3 pt-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                  {lang === 'bn' ? 'পার্সোনাল চ্যাট' : 'Direct Messages'}
                </div>
              )}
              {filteredDms.map((c) => {
                const active = isDmMode && activeDmUserId === c.user.id;
                return (
                  <button
                    key={c.user.id}
                    type="button"
                    onClick={() => {
                      setActiveDmUserId(c.user.id);
                      setMobileShowChat(true);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      active ? 'bg-[#2AABEE]/15 dark:bg-[#2b5278]/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Avatar src={c.user.avatarUrl} name={c.user.displayName} size="md" isOnline={c.user.online} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {c.user.displayName}
                        </span>
                        {c.lastMessage && (
                          <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                            {new Date(c.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {c.lastMessage ? c.lastMessage.content : `@${c.user.username}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          )}

          {sidebarFilter === 'direct' && (!token || filteredDms.length === 0) && (
            <div className="p-6 text-center text-xs text-slate-400">
              <UserIcon className="w-7 h-7 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              {lang === 'bn'
                ? 'এখনো অন্য কোনো সদস্য নেই। নতুন সদস্য যোগ দিলে এখান থেকে পার্সোনাল চ্যাট শুরু করতে পারবেন।'
                : 'No other members registered yet. Once members join, message them privately here.'}
            </div>
          )}

          {sidebarFilter === 'groups' && filteredGroups.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-400">
              <MessageSquare className="w-7 h-7 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              {t.noGroups}
            </div>
          )}
        </div>
      </aside>

      {/* Main Chat Pane */}
      <section className={`${showGroupsListMobile ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-w-0 w-full`}>
        {!token ? (
          <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${theme.canvas}`}>
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200/80 dark:border-slate-800 rounded-3xl p-8 max-w-md shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-[#2AABEE] text-white flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t.welcomeBack}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">{t.noDemoNotice}</p>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="mt-6 px-6 py-2.5 bg-[#2AABEE] hover:bg-sky-600 text-white text-sm font-medium rounded-full inline-flex items-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {lang === 'bn' ? 'সাইন ইন / অ্যাকাউন্ট তৈরি করুন' : 'Sign In / Create Account'}
              </button>
            </div>
          </div>
        ) : !hasActiveThread ? (
          <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${theme.canvas}`}>
            <div className="bg-white/90 dark:bg-slate-900/90 rounded-3xl p-8 max-w-sm border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <MessageSquare className="w-10 h-10 text-[#2AABEE] mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t.noGroups}</h2>
              <button
                type="button"
                onClick={() => setIsCreateGroupModalOpen(true)}
                className="mt-4 px-5 py-2 bg-[#2AABEE] hover:bg-sky-600 text-white text-sm font-medium rounded-full inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {t.createGroup}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Telegram-style Header */}
            <div className="relative flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Back to chats"
                  className="md:hidden p-1.5 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                {isSavedMessages ? (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2AABEE] to-sky-600 text-white flex items-center justify-center shrink-0">
                      <Bookmark className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {lang === 'bn' ? 'সেভড মেসেজেস' : 'Saved Messages'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {lang === 'bn' ? 'শুধু আপনিই দেখতে পারবেন' : 'Private self-chat & bookmarks'}
                      </div>
                    </div>
                  </div>
                ) : isDmMode && activeDmPeer ? (
                  <button
                    type="button"
                    onClick={() => openMiniProfileByIdentifier(activeDmPeer.id)}
                    className="flex items-center gap-2.5 min-w-0 text-left"
                  >
                    <Avatar src={activeDmPeer.avatarUrl} name={activeDmPeer.displayName} size="sm" isOnline={activeDmPeer.online} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {activeDmPeer.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {activeDmPeer.online ? 'Online' : `@${activeDmPeer.username}`} · Direct Chat
                      </div>
                    </div>
                  </button>
                ) : activeGroup ? (
                  <button
                    type="button"
                    onClick={() => setGroupInfoOpen(true)}
                    className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
                  >
                    <Avatar src={activeGroup.logoUrl} name={activeGroup.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {activeGroup.name}
                        </h2>
                        {activeGroup.isLocked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate tabular-nums">
                        {activeGroup.members.length} {t.members}
                        {activeGroup.slowModeSeconds > 0 ? ` · ${activeGroup.slowModeSeconds}s slow` : ''}
                        {' · '}{lang === 'bn' ? 'গ্রুপ ইনফো দেখুন' : 'tap for group info'}
                      </div>
                    </div>
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowThemePicker((s) => !s)}
                  aria-label="Chat theme"
                  title="Chat Theme"
                  className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Palette className="w-4 h-4" />
                </button>
                {!isDmMode && activeGroup && (
                  <button
                    type="button"
                    onClick={() => setIsPollRequestModalOpen(true)}
                    aria-label="Request poll"
                    title="Poll Request"
                    className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSearch((s) => !s)}
                  aria-label="Search messages"
                  className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Search className="w-4 h-4" />
                </button>
                {!isDmMode && activeGroup && (
                  <button
                    type="button"
                    onClick={() => setGroupInfoOpen(true)}
                    aria-label="Group info"
                    title={lang === 'bn' ? 'গ্রুপ ইনফো' : 'Group Info'}
                    className="p-2 rounded-full text-slate-500 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                )}
                {isDmMode && activeDmPeer && !isSavedMessages && token && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/dms/${activeDmPeer.id}/clear`, {
                          method: 'DELETE',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        if (res.ok) {
                          setDmMessages([]);
                          onToast(lang === 'bn' ? 'চ্যাট ক্লিয়ার করা হয়েছে' : 'Chat cleared');
                        }
                      }}
                      aria-label="Clear chat"
                      title={lang === 'bn' ? 'চ্যাট ক্লিয়ার করুন' : 'Clear Chat'}
                      className="p-2 rounded-full text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Eraser className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const isBlocked = Boolean(user?.blockedUserIds?.includes(activeDmPeer.id));
                        const res = await fetch(`/api/users/${activeDmPeer.id}/block`, {
                          method: isBlocked ? 'DELETE' : 'POST',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        const d = await res.json();
                        if (res.ok && d.user) {
                          updateUser(d.user);
                          onToast(
                            isBlocked
                              ? (lang === 'bn' ? 'আনব্লক করা হয়েছে' : 'User unblocked')
                              : (lang === 'bn' ? 'ব্লক করা হয়েছে' : 'User blocked')
                          );
                        }
                      }}
                      aria-label={user?.blockedUserIds?.includes(activeDmPeer.id) ? 'Unblock user' : 'Block user'}
                      title={user?.blockedUserIds?.includes(activeDmPeer.id) ? (lang === 'bn' ? 'আনব্লক' : 'Unblock') : (lang === 'bn' ? 'ব্লক' : 'Block')}
                      className={`p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        user?.blockedUserIds?.includes(activeDmPeer.id)
                          ? 'text-emerald-500'
                          : 'text-slate-500 hover:text-rose-500'
                      }`}
                    >
                      {user?.blockedUserIds?.includes(activeDmPeer.id) ? (
                        <UserCheck className="w-4 h-4" />
                      ) : (
                        <Ban className="w-4 h-4" />
                      )}
                    </button>
                  </>
                )}
              </div>

              {/* Chat Theme & Wallpaper Photo Selector Popover */}
              {showThemePicker && (
                <div className="absolute top-full right-4 mt-1.5 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-30 w-64 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                      {lang === 'bn' ? 'চ্যাট থিম নির্বাচন করুন' : 'Chat Theme'}
                    </div>
                    <div className="space-y-1">
                      {(Object.entries(CHAT_THEMES) as Array<[ChatThemeId, (typeof CHAT_THEMES)[ChatThemeId]]>).map(
                        ([id, cfg]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setChatTheme(id);
                              setShowThemePicker(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                              chatTheme === id
                                ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-medium'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className={`w-3.5 h-3.5 rounded-full ${cfg.swatch}`} />
                              {cfg.label}
                            </span>
                            {chatTheme === id && <Check className="w-3.5 h-3.5" />}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Custom Wallpaper Photo */}
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {lang === 'bn' ? 'ব্যাকগ্রাউন্ড ছবি (Wallpaper)' : 'Background Photo'}
                    </div>
                    <input
                      ref={wallpaperInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleWallpaperUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => wallpaperInputRef.current?.click()}
                        className="flex-1 py-1.5 px-2.5 text-xs font-medium bg-sky-500 hover:bg-sky-600 text-white rounded-lg flex items-center justify-center gap-1.5"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        {chatWallpaper
                          ? (lang === 'bn' ? 'ছবি বদলান' : 'Change Photo')
                          : (lang === 'bn' ? 'ছবি যোগ করুন' : 'Upload Photo')}
                      </button>
                      {chatWallpaper && (
                        <button
                          type="button"
                          onClick={() => {
                            setChatWallpaper('');
                            onToast(lang === 'bn' ? 'ওয়ালপেপার মুছে ফেলা হয়েছে' : 'Wallpaper removed');
                          }}
                          className="p-1.5 text-rose-500 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          aria-label="Remove wallpaper"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Group Stories Bar (WhatsApp/Telegram style) */}
            {!isDmMode && activeGroup && (
              <GroupStoriesBar
                group={activeGroup}
                currentUser={user}
                token={token}
                lang={lang}
                onToast={onToast}
              />
            )}

            {/* Blocked banner in DM */}
            {isDmMode && activeDmPeer && !isSavedMessages && user?.blockedUserIds?.includes(activeDmPeer.id) && (
              <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                <span className="inline-flex items-center gap-1.5">
                  <Ban className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'আপনি এই ইউজারকে ব্লক করে রেখেছেন।' : 'You have blocked this contact.'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token) return;
                    const res = await fetch(`/api/users/${activeDmPeer.id}/block`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    const d = await res.json();
                    if (res.ok && d.user) {
                      updateUser(d.user);
                      onToast(lang === 'bn' ? 'আনব্লক করা হয়েছে' : 'User unblocked');
                    }
                  }}
                  className="font-semibold underline hover:opacity-80"
                >
                  {lang === 'bn' ? 'আনব্লক করুন' : 'Unblock'}
                </button>
              </div>
            )}

            {showSearch && (
              <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'বার্তা খুঁজুন...' : 'Search messages...'}
                  className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="text-xs text-slate-400">
                    Clear
                  </button>
                )}
              </div>
            )}

            {!isDmMode && pinnedMessage && (
              <div className="px-4 py-2 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Pin className="w-3.5 h-3.5 text-[#2AABEE] shrink-0" />
                  <span className="font-semibold text-[#2AABEE] shrink-0">{t.pinnedMessage}:</span>
                  <span className="text-slate-700 dark:text-slate-300 truncate">{pinnedMessage.content}</span>
                </div>
                {isStaff && (
                  <button type="button" onClick={handleUnpin} className="text-sky-600 font-medium hover:underline shrink-0">
                    {t.unpin}
                  </button>
                )}
              </div>
            )}

            {/* Wallpaper Message Canvas (supports custom uploaded photo!) */}
            <div className={`relative flex-1 min-h-0 flex flex-col ${chatWallpaper ? '' : theme.canvas}`}>
              {chatWallpaper && (
                <>
                  <img
                    src={chatWallpaper}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                  />
                  <div className="absolute inset-0 bg-slate-950/35 pointer-events-none" />
                </>
              )}
              <div
                ref={scrollContainerRef}
                onScroll={handleScrollMessages}
                className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-2.5"
              >
              {displayedMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xs px-5 py-3 rounded-2xl text-xs text-slate-600 dark:text-slate-300 shadow-xs">
                    {t.noMessages}{' '}
                    {!isDmMode && (
                      <>
                        Try <code className="font-mono text-sky-600 dark:text-sky-400">/help</code> or{' '}
                        <code className="font-mono text-sky-600 dark:text-sky-400">/play Arijit Singh</code>.
                      </>
                    )}
                  </div>
                </div>
              ) : (
                displayedMessages.map((msg, idx) => {
                  const isOwn = msg.senderId === user?.id;
                  const role = (msg as Message).senderRole;
                  const isBot = role === 'bot';
                  const speed = playbackSpeed[msg.id] || 1;
                  const fullMsg = msg as Message;
                  const hasYouTube = !msg.deletedForEveryone && Boolean(fullMsg.youtubeVideoId);
                  const hasMusicCard = !msg.deletedForEveryone && !hasYouTube && msg.type === 'audio' && Boolean(fullMsg.mediaThumb);
                  const prevMsg = idx > 0 ? displayedMessages[idx - 1] : null;
                  const showDateDivider =
                    !prevMsg ||
                    new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

                  return (
                    <React.Fragment key={msg.id}>
                      {showDateDivider && (
                        <div className="flex justify-center py-1.5">
                          <span className="px-3 py-0.5 rounded-full text-[11px] font-medium bg-black/25 dark:bg-white/10 text-white backdrop-blur-xs shadow-xs">
                            {getDateLabel(msg.createdAt, lang)}
                          </span>
                        </div>
                      )}
                      <div
                        className={`group flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
                        onContextMenu={(e) => {
                          if (msg.deletedForEveryone) return;
                          e.preventDefault();
                          setContextMsg(msg);
                        }}
                        onPointerDown={() => startLongPress(msg)}
                        onPointerUp={cancelLongPress}
                        onPointerLeave={cancelLongPress}
                        onPointerMove={cancelLongPress}
                      >
                      {!isOwn && (
                        <button
                          type="button"
                          onClick={() => !isBot && openMiniProfileByIdentifier(msg.senderId)}
                          className="shrink-0 self-end mb-0.5"
                          aria-label={`View ${msg.senderName}`}
                        >
                          <Avatar src={msg.senderAvatar} name={msg.senderName} size="sm" isBot={isBot} />
                        </button>
                      )}

                      <div className={`flex flex-col max-w-[84%] sm:max-w-[66%] ${isOwn ? 'items-end' : 'items-start'}`}>
                        <div className={`flex items-end gap-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div
                            className={`relative rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs select-none sm:select-text ${
                              msg.deletedForEveryone
                                ? 'italic text-slate-500 dark:text-slate-400 bg-white/85 dark:bg-slate-900/80'
                                : isOwn
                                ? `${theme.ownBubble} rounded-br-sm`
                                : isBot
                                ? 'bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 border border-sky-200 dark:border-sky-800/70 rounded-bl-sm'
                                : 'bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {fullMsg.forwardedFrom && !msg.deletedForEveryone && (
                              <div
                                className={`flex items-center gap-1 text-[10px] font-medium mb-1 italic ${
                                  isOwn ? 'text-white/80' : 'text-sky-600 dark:text-sky-400'
                                }`}
                              >
                                <Forward className="w-3 h-3 shrink-0" />
                                <span>
                                  {lang === 'bn'
                                    ? `${fullMsg.forwardedFrom} থেকে ফরওয়ার্ড করা`
                                    : `Forwarded from ${fullMsg.forwardedFrom}`}
                                </span>
                              </div>
                            )}

                            {!isOwn && !isDmMode && (
                              <div className="flex items-center gap-1.5 text-[11px] mb-0.5">
                                <button
                                  type="button"
                                  onClick={() => !isBot && openMiniProfileByIdentifier(msg.senderId)}
                                  className="font-semibold text-[#2AABEE] hover:underline"
                                >
                                  {msg.senderName}
                                </button>
                                {role && role !== 'member' && (
                                  <span className="text-[10px] text-slate-400 capitalize">{isBot ? 'Bot' : role}</span>
                                )}
                              </div>
                            )}

                            {msg.replyToSnippet && !msg.deletedForEveryone && (
                              <div
                                className={`text-[11px] mb-1.5 px-2.5 py-1 rounded-lg ${
                                  isOwn ? 'bg-black/15 text-white/90' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                <div className="font-semibold">{msg.replyToSender}</div>
                                <div className="truncate">{msg.replyToSnippet}</div>
                              </div>
                            )}

                            {!msg.deletedForEveryone && msg.type === 'image' && msg.mediaUrl && (
                              <button
                                type="button"
                                onClick={() => setLightboxUrl(msg.mediaUrl!)}
                                className="block mb-1.5"
                              >
                                <img
                                  src={msg.mediaUrl}
                                  alt={msg.mediaName || 'Shared image'}
                                  className="rounded-xl max-h-72 object-cover"
                                />
                              </button>
                            )}

                            {!msg.deletedForEveryone && msg.type === 'video' && msg.mediaUrl && (
                              <video
                                controls
                                src={msg.mediaUrl}
                                className="rounded-xl max-h-72 w-full bg-black mb-1.5"
                              />
                            )}

                            {/* Full-length Embedded YouTube Song Player */}
                            {hasYouTube && fullMsg.youtubeVideoId && (
                              <div className="mb-2 rounded-xl overflow-hidden bg-slate-950 border border-slate-200/60 dark:border-slate-700/80 w-[260px] sm:w-[340px]">
                                <div className="flex items-center gap-2 px-3 py-2 bg-slate-900 text-white">
                                  <Music className="w-3.5 h-3.5 text-[#2AABEE] shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold truncate">{msg.mediaName || 'Full Song'}</div>
                                    <div className="text-[10px] text-slate-300 truncate">{fullMsg.mediaArtist || 'YouTube'}</div>
                                  </div>
                                  {fullMsg.externalUrl && (
                                    <a
                                      href={fullMsg.externalUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label="Open on YouTube"
                                      className="p-1 text-sky-400 hover:text-sky-300 shrink-0"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                                <div className="relative w-full aspect-video bg-black">
                                  <iframe
                                    src={`https://www.youtube.com/embed/${fullMsg.youtubeVideoId}?rel=0`}
                                    title={msg.mediaName || 'YouTube Song Player'}
                                    className="w-full h-full border-0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                </div>
                              </div>
                            )}

                            {/* Rich Inline Music Preview Card (fallback if YouTube unavailable) */}
                            {hasMusicCard && msg.mediaUrl && (
                              <div className="mb-2 p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 min-w-[240px] max-w-xs space-y-2">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={fullMsg.mediaThumb}
                                    alt={msg.mediaName || 'Album art'}
                                    className="w-12 h-12 rounded-lg object-cover shrink-0 shadow-xs"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                                      <Music className="w-3 h-3" />
                                      <span>{lang === 'bn' ? 'প্রিভিউ চলছে' : 'Now Playing'}</span>
                                    </div>
                                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                      {msg.mediaName || 'Track'}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {fullMsg.mediaArtist || 'Artist'}
                                    </div>
                                  </div>
                                </div>
                                <audio
                                  controls
                                  src={msg.mediaUrl}
                                  className="w-full h-8"
                                  onPlay={(e) => {
                                    (e.target as HTMLAudioElement).playbackRate = speed;
                                  }}
                                />
                                {fullMsg.externalUrl && (
                                  <a
                                    href={fullMsg.externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    {lang === 'bn' ? 'সম্পূর্ণ গান শুনুন' : 'Open full track'}
                                  </a>
                                )}
                              </div>
                            )}

                            {/* WhatsApp-style Voice / Audio Message Bubble */}
                            {!hasYouTube && !hasMusicCard && !msg.deletedForEveryone && (msg.type === 'voice' || msg.type === 'audio') && msg.mediaUrl && (
                              <div className="mb-1">
                                <VoiceMessagePlayer
                                  src={msg.mediaUrl}
                                  durationHint={msg.mediaDuration}
                                  isOwn={isOwn}
                                  seed={msg.id}
                                />
                              </div>
                            )}

                            {/* Rich Bot Info / Menu Card with real Logo & Quick Buttons */}
                            {!msg.deletedForEveryone && fullMsg.botCard && (
                              <div className="mb-2 rounded-2xl overflow-hidden border border-sky-200 dark:border-sky-800/70 bg-white dark:bg-[#0e1621] min-w-[240px] max-w-[330px]">
                                <div
                                  className="h-14 relative"
                                  style={{ background: `linear-gradient(135deg, ${fullMsg.botCard.themeColor || '#0284c7'}, #4f46e5)` }}
                                >
                                  {fullMsg.botCard.coverUrl && (
                                    <img src={fullMsg.botCard.coverUrl} alt="Bot cover" className="w-full h-full object-cover" />
                                  )}
                                  <span className="absolute top-2 right-2 text-[10px] font-mono font-semibold text-white bg-black/35 px-2 py-0.5 rounded-full">
                                    v{fullMsg.botCard.version}
                                  </span>
                                </div>
                                <div className="px-3.5 pb-3 -mt-6 relative">
                                  <div className="flex items-end gap-2.5">
                                    <Avatar
                                      src={fullMsg.botCard.avatarUrl}
                                      name={fullMsg.botCard.name}
                                      size="md"
                                      isBot
                                      isOnline
                                      className="ring-3 ring-white dark:ring-[#0e1621] rounded-full"
                                    />
                                    <div className="pb-0.5 min-w-0">
                                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {fullMsg.botCard.name}
                                      </div>
                                      <div className="text-[11px] text-slate-500 font-mono truncate">
                                        @{fullMsg.botCard.username}
                                      </div>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-2 leading-snug">
                                    {fullMsg.botCard.description}
                                  </p>
                                  <div className="flex items-center justify-between mt-2.5 py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                                    <span>Cmds: {fullMsg.botCard.totalCommands}</span>
                                    <span>Auto-Reply: {fullMsg.botCard.autoReplyEnabled ? '🟢 ON' : '⚪ OFF'}</span>
                                    <span>Up: {formatDuration(fullMsg.botCard.uptimeSec)}</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                                    {(['/menu', '/botinfo', '/rps rock', '/trivia', '/word', '/slots', '/joke', '/weather Dhaka'] as const).map((qc) => (
                                      <button
                                        key={qc}
                                        type="button"
                                        onClick={() => void sendDirectCommandText(qc)}
                                        className="px-2 py-1 text-[10px] font-mono font-semibold rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
                                      >
                                        {qc}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}

                            {!msg.deletedForEveryone && msg.type === 'document' && msg.mediaUrl && (
                              <a
                                href={msg.mediaUrl}
                                download={msg.mediaName || 'file'}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl mb-1.5 text-xs font-medium ${
                                  isOwn ? 'bg-black/15 text-white' : 'bg-slate-100 dark:bg-slate-800 text-sky-600 dark:text-sky-400'
                                }`}
                              >
                                <FileText className="w-4 h-4 shrink-0" />
                                <span className="truncate">{msg.mediaName || 'Download File'}</span>
                              </a>
                            )}

                            {msg.deletedForEveryone ? (
                              fullMsg.isRejected ? (
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                                  <ShieldX className="w-3.5 h-3.5 shrink-0" />
                                  {lang === 'bn'
                                    ? 'এই মেসেজটি মডারেশন দ্বারা রিজেক্ট ও ডিলিট করা হয়েছে।'
                                    : 'This message was rejected and removed by moderation.'}
                                </span>
                              ) : (
                                t.deletedMessage
                              )
                            ) : (
                              renderMessageText(msg.content)
                            )}

                            <div
                              className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] tabular-nums ${
                                isOwn && !msg.deletedForEveryone ? theme.ownMeta : 'text-slate-400'
                              }`}
                            >
                              {msg.isEdited && !msg.deletedForEveryone && <span>{t.edited}</span>}
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {isOwn && !msg.deletedForEveryone && (
                                msg.id.startsWith('tmp_')
                                  ? <Clock className="w-3 h-3 opacity-80" />
                                  : <CheckCheck className="w-3 h-3" />
                              )}
                            </div>
                          </div>

                          {/* Always-accessible ⋮ trigger (plus long-press & right-click) */}
                          {!msg.deletedForEveryone && (
                            <button
                              type="button"
                              onClick={() => setContextMsg(msg)}
                              aria-label="Message options"
                              className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors shrink-0"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {!isDmMode && !msg.deletedForEveryone && msg.type === 'poll' && (msg as Message).pollId && (
                          <PollCard pollId={(msg as Message).pollId!} token={token} userId={user?.id} onToast={onToast} />
                        )}

                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {msg.reactions.map((r) => (
                              <button
                                key={r.emoji}
                                type="button"
                                onClick={() => handleReact(msg.id, r.emoji)}
                                className={`px-2 py-0.5 rounded-full text-xs border shadow-xs tabular-nums ${
                                  user && r.userIds.includes(user.id)
                                    ? 'bg-sky-50 dark:bg-sky-950 border-sky-400 text-sky-700 dark:text-sky-300'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {r.emoji} {r.userIds.length}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={endRef} />
              </div>

              {/* Floating Scroll-to-Bottom Button (Telegram-style) */}
              {showScrollBottom && (
                <button
                  type="button"
                  onClick={() => endRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  aria-label="Scroll to latest message"
                  className="absolute bottom-4 right-4 z-20 p-2.5 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-transform active:scale-95"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Telegram-style Composer with Photo, Video, File, and Voice Buttons */}
            {!isDmMode && activeGroup && !isMember ? (
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  {lang === 'bn' ? 'বার্তা পাঠাতে এই গ্রুপে যোগ দিন।' : 'Join this group to send messages.'}
                </span>
                <button
                  type="button"
                  onClick={() => handleJoinGroup(activeGroup.id)}
                  className="px-4 py-2 text-xs font-medium bg-[#2AABEE] text-white rounded-full"
                >
                  {lang === 'bn' ? 'যোগ দিন' : 'Join Group'}
                </button>
              </div>
            ) : !isDmMode && activeGroup?.isLocked && !isStaff ? (
              <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-amber-50 dark:bg-amber-950/30 text-center text-xs font-medium text-amber-700 dark:text-amber-300">
                {t.chatLocked}
              </div>
            ) : (
              <div className="relative border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 shrink-0">
                {showCmdSuggestions && allSuggestions.length > 0 && (
                  <div className="absolute bottom-full left-3 right-3 mb-2 max-h-60 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl divide-y divide-slate-100 dark:divide-slate-800 z-20">
                    {allSuggestions.map((s) => (
                      <button
                        key={s.cmd}
                        type="button"
                        onClick={() => setInput(`${s.cmd} `)}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3"
                      >
                        <span className="text-xs font-mono font-semibold text-[#2AABEE] flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5" />
                          {s.cmd}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{s.desc}</span>
                      </button>
                    ))}
                  </div>
                )}

                {(replyTo || editingMsg) && (
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl mb-2">
                    <span className="truncate">
                      {editingMsg ? `Editing: ${editingMsg.content}` : `Replying to ${replyTo?.senderName}: ${replyTo?.content}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(null);
                        setEditingMsg(null);
                        if (editingMsg) setInput('');
                      }}
                      aria-label="Cancel"
                      className="text-slate-400 hover:text-slate-700 ml-2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {pendingMedia && (
                  <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl mb-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {pendingMedia.type === 'image' && (
                        <img src={pendingMedia.url} alt="preview" className="w-10 h-10 rounded-lg object-cover" />
                      )}
                      {pendingMedia.type === 'video' && <Video className="w-5 h-5 text-[#2AABEE] shrink-0" />}
                      {pendingMedia.type === 'document' && <FileText className="w-5 h-5 text-[#2AABEE] shrink-0" />}
                      <span className="truncate">{pendingMedia.name}</span>
                    </div>
                    <button type="button" onClick={() => setPendingMedia(null)} aria-label="Remove attachment">
                      <X className="w-4 h-4 text-slate-400 hover:text-rose-500" />
                    </button>
                  </div>
                )}

                {isRecording ? (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-rose-50 dark:bg-rose-950/40 rounded-full border border-rose-200 dark:border-rose-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                      <span className="text-xs font-mono font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                        {formatDuration(recordSeconds)}
                      </span>
                      <div className="hidden sm:flex items-center gap-[2px] h-5" aria-hidden="true">
                        {[8, 16, 12, 20, 10, 18, 14, 9, 17, 13, 19, 11].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${h}px`, animationDelay: `${i * 90}ms` }}
                            className="w-1 rounded-full bg-rose-400 dark:bg-rose-500 animate-pulse"
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => stopRecording(false)}
                        aria-label={t.cancelVoice}
                        className="p-1.5 rounded-full text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stopRecording(true)}
                        className="px-3.5 py-1.5 text-xs font-semibold bg-[#2AABEE] hover:bg-sky-600 text-white rounded-full flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {t.sendVoice}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSend} className="flex items-center gap-1.5">
                    {/* Dedicated Photo, Video, File inputs */}
                    <input ref={photoInputRef} type="file" accept="image/*" onChange={(e) => handleFileSelect(e, 'image')} className="hidden" />
                    <input ref={videoInputRef} type="file" accept="video/*" onChange={(e) => handleFileSelect(e, 'video')} className="hidden" />
                    <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt,.zip,.csv,audio/*" onChange={(e) => handleFileSelect(e)} className="hidden" />

                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      aria-label="Send photo"
                      title="Photo"
                      className="p-2 text-slate-500 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      aria-label="Send video"
                      title="Video"
                      className="p-2 text-slate-500 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Send file"
                      title="File"
                      className="p-2 text-slate-500 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker((s) => !s)}
                        aria-label="Insert emoji"
                        title="Emoji"
                        className="p-2 text-slate-500 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                      >
                        <Smile className="w-4 h-4" />
                      </button>
                      {showEmojiPicker && (
                        <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl grid grid-cols-8 gap-1 w-64 z-30">
                          {COMPOSER_EMOJIS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                setInput((prev) => prev + em);
                                setShowEmojiPicker(false);
                              }}
                              className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-base flex items-center justify-center"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        isSavedMessages
                          ? (lang === 'bn' ? 'নিজের জন্য নোট বা লিঙ্ক লিখুন...' : 'Save a note, link, or file...')
                          : isDmMode
                          ? (lang === 'bn' ? 'পার্সোনাল মেসেজ লিখুন...' : 'Write a private message...')
                          : t.typeMessage
                      }
                      className="flex-1 min-w-0 px-4 py-2 text-sm bg-slate-100 dark:bg-slate-800 rounded-full text-slate-900 dark:text-slate-100"
                    />

                    {!isDmMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceTranscript('');
                          setVoiceError('');
                          setVoiceModalOpen(true);
                          startVoiceSongSearch(voiceLang);
                        }}
                        aria-label={lang === 'bn' ? 'ভয়েসে গান আনুন' : 'Voice song search'}
                        title={lang === 'bn' ? 'ভয়েসে গান / কমান্ড বলুন' : 'Voice song / command'}
                        className="p-2 text-[#2AABEE] hover:bg-sky-50 dark:hover:bg-sky-950/50 rounded-full transition-colors shrink-0"
                      >
                        <AudioLines className="w-4 h-4" />
                      </button>
                    )}

                    {!input.trim() && !pendingMedia ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        aria-label={t.recordVoice}
                        className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full transition-colors"
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={sending}
                        aria-label="Send message"
                        className="p-2.5 bg-[#2AABEE] hover:bg-sky-600 disabled:opacity-50 text-white rounded-full transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    )}
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* WhatsApp-style Group Info Drawer */}
      {groupInfoOpen && !isDmMode && activeGroup && (
        <GroupInfoDrawer
          group={activeGroup}
          messages={groupMessages}
          currentUser={user}
          token={token}
          lang={lang}
          onClose={() => setGroupInfoOpen(false)}
          onRefreshGroups={refreshGroups}
          onOpenMemberProfile={(uid) => {
            setGroupInfoOpen(false);
            void openMiniProfileByIdentifier(uid);
          }}
          onLeftGroup={() => {
            setActiveGroupId(null);
            setMobileShowChat(false);
          }}
          onToast={onToast}
        />
      )}

      {/* Voice Song & Command Search Modal */}
      {voiceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            stopVoiceSongSearch();
            setVoiceModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#2AABEE]" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? 'ভয়েস দিয়ে গান খুঁজুন' : 'Voice Song Search'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopVoiceSongSearch();
                  setVoiceModalOpen(false);
                }}
                aria-label="Close voice search"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['bn-BD', 'en-US'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setVoiceLang(code);
                    startVoiceSongSearch(code);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    voiceLang === code
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {code === 'bn-BD' ? 'বাংলা (BN)' : 'English (EN)'}
                </button>
              ))}
            </div>

            <div className="text-center py-3 space-y-3">
              <button
                type="button"
                onClick={() => (voiceListening ? stopVoiceSongSearch() : startVoiceSongSearch(voiceLang))}
                className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center text-white transition-all shadow-lg ${
                  voiceListening ? 'bg-rose-500 animate-pulse' : 'bg-[#2AABEE] hover:bg-sky-600'
                }`}
              >
                {voiceListening ? <Square className="w-6 h-6 fill-current" /> : <AudioLines className="w-7 h-7" />}
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {voiceListening
                  ? lang === 'bn' ? 'শুনছি... গানের নাম বলুন' : 'Listening... say a song name'
                  : lang === 'bn' ? 'আবার বলতে মাইকে ক্লিক করুন' : 'Tap the mic to speak again'}
              </p>
            </div>

            {voiceError && (
              <div className="px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                {voiceError}
              </div>
            )}

            <input
              type="text"
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
              placeholder={lang === 'bn' ? 'গানের নাম এখানে দেখাবে...' : 'Spoken song name appears here...'}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!voiceTranscript.trim()}
                onClick={() => {
                  const text = voiceTranscript.trim();
                  setInput(text.startsWith('/') ? text : `/play ${text}`);
                  stopVoiceSongSearch();
                  setVoiceModalOpen(false);
                }}
                className="flex-1 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 disabled:opacity-50"
              >
                {lang === 'bn' ? 'বক্সে নিন' : 'Put in Box'}
              </button>
              <button
                type="button"
                disabled={!voiceTranscript.trim()}
                onClick={() => {
                  const text = voiceTranscript.trim();
                  void sendDirectCommandText(text.startsWith('/') ? text : `/play ${text}`);
                }}
                className="flex-1 py-2 text-xs font-medium bg-[#2AABEE] hover:bg-sky-600 disabled:opacity-50 text-white rounded-lg inline-flex items-center justify-center gap-1.5"
              >
                <Music className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'গান বাজান' : 'Play Song'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Telegram-style Long-Press / Right-Click Message Action Menu */}
      {contextMsg && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setContextMsg(null)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Quick Emoji Reaction Bar */}
            <div className="flex items-center justify-around px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => handleReact(contextMsg.id, em)}
                  className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-lg transition-transform active:scale-90"
                >
                  {em}
                </button>
              ))}
            </div>

            {/* Action List */}
            <div className="py-1 text-sm text-slate-800 dark:text-slate-100">
              <button
                type="button"
                onClick={() => {
                  setReplyTo({ id: contextMsg.id, senderName: contextMsg.senderName, content: contextMsg.content });
                  setContextMsg(null);
                }}
                className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Reply className="w-4 h-4 text-sky-500" />
                {lang === 'bn' ? 'রিপ্লাই দিন' : 'Reply'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForwardMsg(contextMsg);
                  setContextMsg(null);
                }}
                className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Forward className="w-4 h-4 text-sky-500" />
                {lang === 'bn' ? 'ফরওয়ার্ড করুন' : 'Forward Message'}
              </button>

              {contextMsg.content && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(contextMsg.content || '');
                    setContextMsg(null);
                    onToast(lang === 'bn' ? 'কপি করা হয়েছে' : 'Copied to clipboard');
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <Copy className="w-4 h-4 text-slate-500" />
                  {lang === 'bn' ? 'টেক্সট কপি করুন' : 'Copy Text'}
                </button>
              )}

              {contextMsg.senderId === user?.id && !isDmMode && contextMsg.type === 'text' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMsg(contextMsg as Message);
                    setInput(contextMsg.content);
                    setContextMsg(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <Edit3 className="w-4 h-4 text-sky-500" />
                  {lang === 'bn' ? 'এডিট করুন' : 'Edit Message'}
                </button>
              )}

              {!isDmMode && isStaff && (
                <button
                  type="button"
                  onClick={() => {
                    handlePin(contextMsg.id);
                    setContextMsg(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <Pin className="w-4 h-4 text-sky-500" />
                  {lang === 'bn' ? 'পিন করুন' : 'Pin Message'}
                </button>
              )}

              {!isDmMode && contextMsg.senderId !== user?.id && (
                <button
                  type="button"
                  onClick={() => handleReport(contextMsg.id)}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-600 dark:text-amber-400 text-left"
                >
                  <Flag className="w-4 h-4" />
                  {lang === 'bn' ? 'রিপোর্ট করুন' : 'Report Message'}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDeleteForMe(contextMsg.id)}
                className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Trash2 className="w-4 h-4 text-slate-500" />
                {lang === 'bn' ? 'আমার জন্য মুছুন' : 'Delete for Me'}
              </button>

              {!isDmMode && isStaff && (
                <>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={() => handleRejectMessage(contextMsg.id, false)}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium text-left"
                  >
                    <ShieldX className="w-4 h-4" />
                    {lang === 'bn' ? 'রিজেক্ট ও ডিলিট' : 'Reject & Delete'}
                  </button>
                  {contextMsg.senderId !== user?.id && (contextMsg as Message).senderRole !== 'bot' && (
                    <button
                      type="button"
                      onClick={() => handleRejectMessage(contextMsg.id, true)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-medium text-left"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      {lang === 'bn' ? 'রিজেক্ট + সতর্কতা দিন' : 'Reject & Warn'}
                    </button>
                  )}
                </>
              )}

              {(contextMsg.senderId === user?.id || (!isDmMode && isStaff)) && (
                <button
                  type="button"
                  onClick={() => handleDeleteForEveryone(contextMsg.id)}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  {lang === 'bn' ? 'সবার জন্য মুছে ফেলুন' : 'Delete for Everyone'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Forward Message Destination Picker Modal */}
      {forwardMsg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setForwardMsg(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#17212b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[75vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Forward className="w-4 h-4 text-sky-500" />
                {lang === 'bn' ? 'কোথায় ফরওয়ার্ড করবেন?' : 'Forward Message To'}
              </h3>
              <button
                type="button"
                onClick={() => setForwardMsg(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 overflow-y-auto space-y-1">
              {user && (
                <button
                  type="button"
                  onClick={() => handleForwardMessage('dm', user.id, lang === 'bn' ? 'সেভড মেসেজেস' : 'Saved Messages')}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <div className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                    <Bookmark className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {lang === 'bn' ? 'সেভড মেসেজেস' : 'Saved Messages'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'bn' ? 'নিজের জন্য সেভ করুন' : 'Save privately'}
                    </div>
                  </div>
                </button>
              )}
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleForwardMessage('group', g.id, g.name)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <Avatar src={g.logoUrl} name={g.name} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{g.name}</div>
                    <div className="text-[11px] text-slate-500">Group</div>
                  </div>
                </button>
              ))}
              {dmConvos
                .filter((c) => c.user.id !== user?.id)
                .map((c) => (
                  <button
                    key={c.user.id}
                    type="button"
                    onClick={() => handleForwardMessage('dm', c.user.id, c.user.displayName)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                  >
                    <Avatar src={c.user.avatarUrl} name={c.user.displayName} size="sm" isOnline={c.user.online} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{c.user.displayName}</div>
                      <div className="text-[11px] text-slate-500">@{c.user.username}</div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full screen preview"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
