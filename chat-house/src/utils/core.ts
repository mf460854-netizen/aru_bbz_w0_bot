import { UserRole } from '../types/index.ts';

export interface ParsedCommand {
  isCommand: boolean;
  commandName: string;
  args: string[];
  rawArgs: string;
}

export function parseSlashCommand(input: string): ParsedCommand {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) {
    return { isCommand: false, commandName: '', args: [], rawArgs: '' };
  }

  const parts = trimmed.slice(1).split(/\s+/);
  const commandName = parts[0]?.toLowerCase() || '';
  const args = parts.slice(1);
  const rawArgs = trimmed.slice(commandName.length + 1).trim();

  return {
    isCommand: true,
    commandName,
    args,
    rawArgs,
  };
}

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  owner: 100,
  admin: 80,
  moderator: 50,
  member: 10,
  bot: 20,
};

export function hasPermission(
  userRole: UserRole,
  requiredLevel: 'everyone' | 'moderator' | 'admin' | 'owner'
): boolean {
  if (requiredLevel === 'everyone') return true;
  if (userRole === 'owner') return true;
  if (requiredLevel === 'admin') return userRole === 'admin';
  if (requiredLevel === 'moderator') return userRole === 'admin' || userRole === 'moderator';
  if (requiredLevel === 'owner') return false;
  return false;
}

export function extractUrls(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s]+)/gi;
  const matches = text.match(urlRegex);
  return matches || [];
}

export function extractHostname(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function checkLinkAllowed(
  text: string,
  allowedDomains: string[],
  blockedDomains: string[]
): { allowed: boolean; offendingUrl?: string; reason?: string } {
  const urls = extractUrls(text);
  if (urls.length === 0) {
    return { allowed: true };
  }

  for (const url of urls) {
    const host = extractHostname(url);
    if (!host) continue;

    // Check blocked domains first
    const isBlocked = blockedDomains.some((d) => {
      const cleanD = d.toLowerCase().trim().replace(/^www\./, '');
      return host === cleanD || host.endsWith(`.${cleanD}`);
    });

    if (isBlocked) {
      return {
        allowed: false,
        offendingUrl: url,
        reason: `Domain ${host} is blocked.`,
      };
    }

    // If allowedDomains list is configured and not empty, check whitelist
    if (allowedDomains.length > 0) {
      const isAllowed = allowedDomains.some((d) => {
        const cleanD = d.toLowerCase().trim().replace(/^www\./, '');
        return host === cleanD || host.endsWith(`.${cleanD}`);
      });
      if (!isAllowed) {
        return {
          allowed: false,
          offendingUrl: url,
          reason: `Domain ${host} is not in the allowed domain list.`,
        };
      }
    }
  }

  return { allowed: true };
}

export type WarningAction = 'notice' | 'temp_mute_15m' | 'temp_ban_24h' | 'permanent_ban';

export function calculateNextWarningAction(warningCountAfterIncrement: number): WarningAction {
  if (warningCountAfterIncrement <= 1) {
    return 'notice';
  } else if (warningCountAfterIncrement === 2) {
    return 'temp_mute_15m';
  } else if (warningCountAfterIncrement === 3) {
    return 'temp_ban_24h';
  } else {
    return 'permanent_ban';
  }
}

export function evaluateTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    const regex = new RegExp(`\\{${key}\\}`, 'gi');
    result = result.replace(regex, value);
  }
  return result;
}

export interface BotLoopCheck {
  canProceed: boolean;
  reason?: string;
}

export function preventBotLoop(
  currentDepth: number,
  visitedBotIds: string[],
  targetBotId: string,
  maxDepth = 3
): BotLoopCheck {
  if (currentDepth >= maxDepth) {
    return {
      canProceed: false,
      reason: `Maximum bot recursion depth (${maxDepth}) exceeded. Event terminated to prevent infinite loop.`,
    };
  }

  if (visitedBotIds.includes(targetBotId)) {
    return {
      canProceed: false,
      reason: `Bot '${targetBotId}' has already processed this chain. Event cycle halted.`,
    };
  }

  return { canProceed: true };
}

export function formatTop10Leaderboard(
  users: Array<{ username: string; displayName: string; points: number }>,
  lang: 'en' | 'bn' = 'en'
): string {
  if (!users || users.length === 0) {
    return lang === 'bn'
      ? '🏆 এখনো কোনো Leaderboard Data নেই।'
      : '🏆 No leaderboard data available yet.';
  }

  const header =
    lang === 'bn'
      ? '🌟 **Chat House শীর্ষ ১০ লিডারবোর্ড** 🌟\n'
      : '🌟 **Chat House Top 10 Leaderboard** 🌟\n';

  const rows = users.slice(0, 10).map((u, i) => {
    let medal = `${i + 1}.`;
    if (i === 0) medal = '🥇 1.';
    else if (i === 1) medal = '🥈 2.';
    else if (i === 2) medal = '🥉 3.';

    return `${medal} @${u.username} (${u.displayName}) — **${u.points} pts**`;
  });

  return `${header}\n${rows.join('\n')}`;
}

export function calculatePoints(
  action: 'message' | 'post' | 'like' | 'poll_vote',
  customConfig?: Partial<{
    message: number;
    post: number;
    like: number;
    poll_vote: number;
    messageSent: number;
    postCreated: number;
    likeReceived: number;
    pollVote: number;
  }>
): number {
  const defaults = {
    message: customConfig?.message ?? customConfig?.messageSent ?? 2,
    post: customConfig?.post ?? customConfig?.postCreated ?? 10,
    like: customConfig?.like ?? customConfig?.likeReceived ?? 5,
    poll_vote: customConfig?.poll_vote ?? customConfig?.pollVote ?? 3,
  };
  return defaults[action] ?? 0;
}

export function safeCalculate(expression: string): { ok: boolean; value?: number; error?: string } {
  const cleaned = expression.replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/().]+$/.test(cleaned)) {
    return { ok: false, error: 'Only numbers and +, -, *, /, (, ) are allowed.' };
  }
  let pos = 0;
  function parseExpr(): number {
    let left = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  function parseTerm(): number {
    let left = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (op === '/' && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }
  function parseFactor(): number {
    if (cleaned[pos] === '+') { pos++; return parseFactor(); }
    if (cleaned[pos] === '-') { pos++; return -parseFactor(); }
    if (cleaned[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (cleaned[pos] !== ')') throw new Error('Unmatched parenthesis');
      pos++;
      return val;
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos++;
    if (start === pos) throw new Error('Invalid number');
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Invalid number');
    return num;
  }
  try {
    const val = parseExpr();
    if (pos !== cleaned.length || !Number.isFinite(val)) {
      return { ok: false, error: 'Invalid expression.' };
    }
    return { ok: true, value: Math.round(val * 100000) / 100000 };
  } catch (e: any) {
    return { ok: false, error: e.message || 'Invalid expression.' };
  }
}

export function getCommandReactionEmoji(commandName: string): string {
  const cmd = commandName.trim().toLowerCase().replace(/^\//, '');
  const map: Record<string, string> = {
    play: '🎵',
    song: '🎵',
    music: '🎵',
    songs: '🎧',
    musicsearch: '🎧',
    lyrics: '🎤',
    help: '📋',
    botinfo: '🤖',
    ping: '⚡',
    time: '🕒',
    id: '🪪',
    profile: '👤',
    leaderboard: '🏆',
    rules: '📜',
    groupinfo: 'ℹ️',
    admins: '🛡️',
    members: '👥',
    online: '🟢',
    stats: '📈',
    invite: '🔗',
    calc: '🧮',
    roll: '🎲',
    flip: '🪙',
    choose: '🎯',
    reverse: '🔄',
    quote: '💡',
    pollrequest: '📊',
    warn: '⚠️',
    clearwarn: '✅',
    mute: '🔇',
    unmute: '🔊',
    ban: '⛔',
    unban: '✅',
    promote: '👑',
    demote: '⬇️',
    lock: '🔒',
    unlock: '🔓',
    slowmode: '🐢',
    announce: '📢',
    weather: '🌦️',
    wiki: '📚',
    define: '📖',
    dict: '📖',
    qr: '📱',
    joke: '😂',
    remind: '⏰',
    poll: '📊',
    userinfo: '🪪',
    whois: '🪪',
    menu: '🧭',
    rps: '✊',
    guess: '🔢',
    trivia: '🧠',
    answer: '✅',
    word: '🔤',
    scramble: '🔤',
    slots: '🎰',
    '8ball': '🎱',
    leave: '👋',
    story: '📸',
  };
  return map[cmd] || '✨';
}

export function normalizePhoneNumber(raw: string): string {
  const trimmed = String(raw || '').trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildInviteUrl(origin: string, inviteCode: string): string {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  return `${cleanOrigin}/?join=${encodeURIComponent(inviteCode)}`;
}

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export function normalizeRpsChoice(raw: string): RpsChoice | null {
  const s = String(raw || '').trim().toLowerCase();
  if (['rock', 'r', 'stone', 'পাথর', '✊'].includes(s)) return 'rock';
  if (['paper', 'p', 'কাগজ', '✋', '📄'].includes(s)) return 'paper';
  if (['scissors', 'scissor', 's', 'কাঁচি', '✌', '✌️', '✂️'].includes(s)) return 'scissors';
  return null;
}

export function resolveRpsResult(
  userChoice: RpsChoice,
  botChoice: RpsChoice
): 'win' | 'lose' | 'draw' {
  if (userChoice === botChoice) return 'draw';
  if (
    (userChoice === 'rock' && botChoice === 'scissors') ||
    (userChoice === 'paper' && botChoice === 'rock') ||
    (userChoice === 'scissors' && botChoice === 'paper')
  ) {
    return 'win';
  }
  return 'lose';
}

export function scrambleWord(word: string, seedRand: () => number = Math.random): string {
  const clean = word.trim().toUpperCase();
  if (clean.length <= 1) return clean;
  const chars = [...clean];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(seedRand() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const result = chars.join('');
  return result === clean ? [...clean].reverse().join('') : result;
}

export function matchAutoReply(
  text: string,
  rules: Array<{ trigger: string; response: string; enabled: boolean }>
): string | null {
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.startsWith('/')) return null;
  const lower = trimmed.toLowerCase();
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const trigger = rule.trigger.trim().toLowerCase();
    if (!trigger) continue;
    if (lower === trigger || lower.includes(trigger)) {
      return rule.response;
    }
  }
  return null;
}
