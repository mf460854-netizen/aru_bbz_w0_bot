import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { db, DbUser } from './db.ts';
import { externalizeDataUrl, getUploadFilePath } from './media.ts';
import {
  hasPermission,
  checkLinkAllowed,
  calculateNextWarningAction,
  evaluateTemplate,
  preventBotLoop,
  formatTop10Leaderboard,
  calculatePoints,
  parseSlashCommand,
  safeCalculate,
  getCommandReactionEmoji,
  normalizePhoneNumber,
  normalizeRpsChoice,
  resolveRpsResult,
  scrambleWord,
  matchAutoReply,
} from '../utils/core.ts';
import { Group, Message, Poll, PollRequest, UserRole, DirectMessage, MessageReport, GroupStory } from '../types/index.ts';

const SERVER_STARTED_AT = Date.now();

type ActiveGroupGame =
  | { kind: 'guess'; secret: number; attempts: number; startedBy: string }
  | { kind: 'trivia'; question: string; options: string[]; correctIndex: number; correctText: string }
  | { kind: 'word'; word: string; scrambled: string; hint: string };

const activeGamesByGroup = new Map<string, ActiveGroupGame>();

const SCRAMBLE_WORDS: Array<{ word: string; hint: string }> = [
  { word: 'BANGLADESH', hint: 'Our beautiful country' },
  { word: 'TELEGRAM', hint: 'Popular messaging app' },
  { word: 'COMMUNITY', hint: 'People chatting together' },
  { word: 'KEYBOARD', hint: 'Used for typing' },
  { word: 'FRIENDSHIP', hint: 'Strong bond between people' },
  { word: 'MUSIC', hint: 'You play it with /play' },
  { word: 'WEATHER', hint: 'Rain or sun forecast' },
  { word: 'MESSAGE', hint: 'You send it in chat' },
  { word: 'MOUNTAIN', hint: 'Very tall landform' },
  { word: 'NOTEBOOK', hint: 'You write notes inside' },
  { word: 'INTERNET', hint: 'Global connected network' },
  { word: 'SUNSHINE', hint: 'Bright morning light' },
];

function decodeHtmlEntities(str: string): string {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export const apiRouter = express.Router();
apiRouter.use(express.json({ limit: '50mb' }));

// Fast cached media file serving (replaces 10MB+ inline JSON payloads!)
apiRouter.get('/uploads/:filename', (req: Request, res: Response) => {
  const filePath = getUploadFilePath(req.params.filename);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(filePath);
});

// Lightweight Server-Sent Events (SSE) hub for instant message delivery
const sseClients = new Set<{ res: Response; userId?: string }>();

function broadcastChatEvent(event: string, payload: Record<string, any>, targetUserIds?: string[]) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    if (targetUserIds && (!client.userId || !targetUserIds.includes(client.userId))) continue;
    try {
      client.res.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

apiRouter.get('/events', (req: Request, res: Response) => {
  const tokenParam = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  let userId: string | undefined;
  if (tokenParam) {
    const sess = db.sessions.find((s) => s.token === tokenParam && new Date(s.expiresAt) >= new Date());
    userId = sess?.userId;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const client = { res, userId };
  sseClients.add(client);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(client);
  });
});

// Helper: Get user from Authorization header "Bearer <token>" or "ApiKey <key>"
export function authenticateUser(req: Request): DbUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const session = db.sessions.find((s) => s.token === token);
    if (!session) return null;

    if (new Date(session.expiresAt) < new Date()) {
      return null;
    }

    const user = db.users.find((u) => u.id === session.userId);
    if (!user) return null;

    // Check ban expiration
    if (user.isBanned && user.banExpiresAt) {
      if (new Date(user.banExpiresAt) < new Date()) {
        user.isBanned = false;
        user.banExpiresAt = null;
        user.banReason = undefined;
        db.save();
      }
    }

    // Check mute expiration
    if (user.isMuted && user.muteExpiresAt) {
      if (new Date(user.muteExpiresAt) < new Date()) {
        user.isMuted = false;
        user.muteExpiresAt = null;
        db.save();
      }
    }

    return user;
  }

  // Check API Key
  if (authHeader.startsWith('ApiKey ') || authHeader.startsWith('Key ')) {
    const key = authHeader.split(' ')[1]?.trim();
    if (!key) return null;
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const apiKey = db.apiKeys.find((k) => k.secretHash === hash && !k.revoked);
    if (!apiKey) return null;

    if (new Date(apiKey.expiresAt) < new Date()) {
      return null;
    }

    apiKey.lastUsedAt = new Date().toISOString();
    db.save();

    const owner = db.users.find((u) => u.id === apiKey.ownerId);
    return owner || null;
  }

  return null;
}

// Middleware: Require Auth
function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = authenticateUser(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    return;
  }
  if (user.isBanned) {
    res.status(403).json({
      error: `Your account is banned. ${user.banReason ? 'Reason: ' + user.banReason : ''} ${
        user.banExpiresAt ? '(Expires: ' + user.banExpiresAt + ')' : '(Permanent)'
      }`,
    });
    return;
  }
  (req as any).user = user;
  next();
}

/* =========================================================================
   1. AUTHENTICATION & PROFILE ROUTES
   ========================================================================= */

apiRouter.post('/auth/signup', (req: Request, res: Response) => {
  const { email, password, username, displayName } = req.body;

  if (!email || !password || !username) {
    res.status(400).json({ error: 'Email, password, and username are required.' });
    return;
  }

  const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (cleanUsername.length < 3) {
    res.status(400).json({ error: 'Username must be at least 3 alphanumeric characters.' });
    return;
  }

  // Check uniqueness
  const existingUser = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() || u.username.toLowerCase() === cleanUsername
  );
  if (existingUser) {
    res.status(400).json({ error: 'User with this email or username already exists.' });
    return;
  }

  // First user registered becomes owner; subsequent are members
  const isFirstUser = db.users.length === 0;
  const role: UserRole = isFirstUser ? 'owner' : 'member';

  const newUser: DbUser = {
    id: `usr_${crypto.randomUUID().slice(0, 8)}`,
    email: email.toLowerCase(),
    passwordHash: db.hashPassword(password),
    username: cleanUsername,
    displayName: displayName?.trim() || cleanUsername,
    avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanUsername}&backgroundColor=3b82f6`,
    bio: '',
    role,
    points: 0,
    messagesCount: 0,
    postsCount: 0,
    likesReceivedCount: 0,
    online: true,
    lastSeen: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    warningsCount: 0,
    isMuted: false,
    muteExpiresAt: null,
    isBanned: false,
    banExpiresAt: null,
    privacy: {
      showLastSeen: true,
      showOnlineStatus: true,
    },
  };

  db.users.push(newUser);

  // Create session
  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  const session: (typeof db.sessions)[0] = {
    token,
    userId: newUser.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
  db.sessions.push(session);
  db.save();

  db.addAuditLog('AUTH', 'SIGNUP_SUCCESS', { id: newUser.id, name: newUser.displayName, role: newUser.role }, {
    success: true,
    details: { email: newUser.email, username: newUser.username },
  });

  const { passwordHash: _, ...userSafe } = newUser;
  res.json({ token, user: userSafe });
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() || u.username.toLowerCase() === email.toLowerCase()
  );

  if (!user || user.passwordHash !== db.hashPassword(password)) {
    db.addAuditLog('AUTH', 'LOGIN_FAILED', { id: 'unknown', name: email, role: 'member' }, {
      success: false,
      reason: 'Invalid credentials',
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  // Check ban status
  if (user.isBanned) {
    if (user.banExpiresAt && new Date(user.banExpiresAt) < new Date()) {
      user.isBanned = false;
      user.banExpiresAt = null;
      user.banReason = undefined;
    } else {
      res.status(403).json({
        error: `Account is banned. ${user.banReason ? 'Reason: ' + user.banReason : ''} ${
          user.banExpiresAt ? '(Expires: ' + user.banExpiresAt + ')' : '(Permanent)'
        }`,
      });
      return;
    }
  }

  user.online = true;
  user.lastSeen = new Date().toISOString();

  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  db.sessions.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  db.save();

  db.addAuditLog('AUTH', 'LOGIN_SUCCESS', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
  });

  const { passwordHash: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

// Fast Google Login integration (creates genuine user or logs in existing)
apiRouter.post('/auth/google', (req: Request, res: Response) => {
  const { email, name, avatarUrl } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Google email is required.' });
    return;
  }

  let user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    const isFirstUser = db.users.length === 0;
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
    let finalUsername = baseUsername;
    let counter = 1;
    while (db.users.some((u) => u.username === finalUsername)) {
      finalUsername = `${baseUsername}${counter++}`;
    }

    user = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      email: email.toLowerCase(),
      passwordHash: db.hashPassword(crypto.randomBytes(16).toString('hex')),
      username: finalUsername,
      displayName: name || finalUsername,
      avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${finalUsername}&backgroundColor=3b82f6`,
      bio: 'Chat House explorer',
      role: isFirstUser ? 'owner' : 'member',
      points: 0,
      messagesCount: 0,
      postsCount: 0,
      likesReceivedCount: 0,
      online: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      warningsCount: 0,
      isMuted: false,
      muteExpiresAt: null,
      isBanned: false,
      banExpiresAt: null,
      privacy: {
        showLastSeen: true,
        showOnlineStatus: true,
      },
    };
    db.users.push(user);
  } else {
    if (user.isBanned) {
      if (user.banExpiresAt && new Date(user.banExpiresAt) < new Date()) {
        user.isBanned = false;
        user.banExpiresAt = null;
        user.banReason = undefined;
      } else {
        res.status(403).json({
          error: `Account is banned. ${user.banReason ? 'Reason: ' + user.banReason : ''} ${
            user.banExpiresAt ? '(Expires: ' + user.banExpiresAt + ')' : '(Permanent)'
          }`,
        });
        return;
      }
    }
    user.online = true;
    user.lastSeen = new Date().toISOString();
  }

  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  db.sessions.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  db.save();

  db.addAuditLog('AUTH', 'GOOGLE_LOGIN_SUCCESS', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { email: user.email },
  });

  const { passwordHash: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

// Real Phone Number Sign Up (Phone + Password)
apiRouter.post('/auth/phone/signup', (req: Request, res: Response) => {
  const { phone, password, displayName, username } = req.body;
  const cleanPhone = normalizePhoneNumber(phone);
  if (!cleanPhone) {
    res.status(400).json({ error: 'Please enter a valid phone number (7-15 digits, e.g. +8801712345678).' });
    return;
  }
  if (!password || String(password).length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existingByPhone = db.users.find((u) => u.phone && normalizePhoneNumber(u.phone) === cleanPhone);
  if (existingByPhone) {
    res.status(400).json({ error: 'An account with this phone number already exists. Please log in.' });
    return;
  }

  const rawBase = (username || `user_${cleanPhone.replace(/\D/g, '').slice(-6)}`)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  let finalUsername = rawBase.length >= 3 ? rawBase : `u_${cleanPhone.replace(/\D/g, '').slice(-6)}`;
  let counter = 1;
  while (db.users.some((u) => u.username.toLowerCase() === finalUsername)) {
    finalUsername = `${rawBase}${counter++}`;
  }

  const isFirstUser = db.users.length === 0;
  const digitsOnly = cleanPhone.replace(/\D/g, '');
  const newUser: DbUser = {
    id: `usr_${crypto.randomUUID().slice(0, 8)}`,
    email: `phone_${digitsOnly}@chathouse.local`,
    phone: cleanPhone,
    passwordHash: db.hashPassword(String(password)),
    username: finalUsername,
    displayName: String(displayName || '').trim() || finalUsername,
    avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${finalUsername}&backgroundColor=3b82f6`,
    bio: '',
    role: isFirstUser ? 'owner' : 'member',
    points: 0,
    messagesCount: 0,
    postsCount: 0,
    likesReceivedCount: 0,
    online: true,
    lastSeen: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    warningsCount: 0,
    isMuted: false,
    muteExpiresAt: null,
    isBanned: false,
    banExpiresAt: null,
    privacy: {
      showLastSeen: true,
      showOnlineStatus: true,
    },
  };

  db.users.push(newUser);
  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  db.sessions.push({
    token,
    userId: newUser.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  db.save();

  db.addAuditLog('AUTH', 'PHONE_SIGNUP_SUCCESS', { id: newUser.id, name: newUser.displayName, role: newUser.role }, {
    success: true,
    details: { phone: cleanPhone, username: newUser.username },
  });

  const { passwordHash: _, ...userSafe } = newUser;
  res.json({ token, user: userSafe });
});

// Real Phone Number Login (Phone + Password)
apiRouter.post('/auth/phone/login', (req: Request, res: Response) => {
  const { phone, password } = req.body;
  const cleanPhone = normalizePhoneNumber(phone);
  if (!cleanPhone || !password) {
    res.status(400).json({ error: 'Valid phone number and password are required.' });
    return;
  }

  const cleanDigits = cleanPhone.replace(/\D/g, '');
  const user = db.users.find((u) => {
    if (!u.phone) return false;
    const uNorm = normalizePhoneNumber(u.phone);
    return uNorm === cleanPhone || uNorm.replace(/\D/g, '') === cleanDigits;
  });

  if (!user || user.passwordHash !== db.hashPassword(String(password))) {
    db.addAuditLog('AUTH', 'PHONE_LOGIN_FAILED', { id: 'unknown', name: cleanPhone, role: 'member' }, {
      success: false,
      reason: 'Invalid credentials',
    });
    res.status(401).json({ error: 'Invalid phone number or password.' });
    return;
  }

  if (user.isBanned) {
    if (user.banExpiresAt && new Date(user.banExpiresAt) < new Date()) {
      user.isBanned = false;
      user.banExpiresAt = null;
      user.banReason = undefined;
    } else {
      res.status(403).json({
        error: `Account is banned. ${user.banReason ? 'Reason: ' + user.banReason : ''} ${
          user.banExpiresAt ? '(Expires: ' + user.banExpiresAt + ')' : '(Permanent)'
        }`,
      });
      return;
    }
  }

  user.online = true;
  user.lastSeen = new Date().toISOString();
  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  db.sessions.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  db.save();

  db.addAuditLog('AUTH', 'PHONE_LOGIN_SUCCESS', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { phone: cleanPhone },
  });

  const { passwordHash: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

// Firebase Verified Phone OTP Sync
apiRouter.post('/auth/phone/firebase', (req: Request, res: Response) => {
  const { phone, name } = req.body;
  const cleanPhone = normalizePhoneNumber(phone);
  if (!cleanPhone) {
    res.status(400).json({ error: 'Verified phone number is required.' });
    return;
  }
  const cleanDigits = cleanPhone.replace(/\D/g, '');
  let user = db.users.find((u) => u.phone && normalizePhoneNumber(u.phone).replace(/\D/g, '') === cleanDigits);
  if (!user) {
    const isFirstUser = db.users.length === 0;
    let finalUsername = `u_${cleanDigits.slice(-6)}`;
    let counter = 1;
    while (db.users.some((u) => u.username === finalUsername)) {
      finalUsername = `u_${cleanDigits.slice(-6)}_${counter++}`;
    }
    user = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      email: `phone_${cleanDigits}@chathouse.local`,
      phone: cleanPhone,
      passwordHash: db.hashPassword(crypto.randomBytes(16).toString('hex')),
      username: finalUsername,
      displayName: String(name || '').trim() || finalUsername,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${finalUsername}&backgroundColor=3b82f6`,
      bio: '',
      role: isFirstUser ? 'owner' : 'member',
      points: 0,
      messagesCount: 0,
      postsCount: 0,
      likesReceivedCount: 0,
      online: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      warningsCount: 0,
      isMuted: false,
      muteExpiresAt: null,
      isBanned: false,
      banExpiresAt: null,
      privacy: { showLastSeen: true, showOnlineStatus: true },
    };
    db.users.push(user);
  } else {
    if (user.isBanned) {
      res.status(403).json({ error: `Account is banned. ${user.banReason ? 'Reason: ' + user.banReason : ''}` });
      return;
    }
    user.online = true;
    user.lastSeen = new Date().toISOString();
  }

  const token = `ch_tok_${crypto.randomBytes(32).toString('hex')}`;
  db.sessions.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  db.save();

  const { passwordHash: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

apiRouter.get('/auth/me', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  user.online = true;
  user.lastSeen = new Date().toISOString();
  db.save();
  const { passwordHash: _, ...userSafe } = user;
  res.json({ user: userSafe });
});

apiRouter.post('/auth/logout', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const idx = db.sessions.findIndex((s) => s.token === token);
    if (idx !== -1) {
      db.sessions.splice(idx, 1);
    }
  }
  user.online = false;
  user.lastSeen = new Date().toISOString();
  db.save();

  db.addAuditLog('AUTH', 'LOGOUT', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
  });

  res.json({ success: true });
});

apiRouter.put('/auth/profile', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { displayName, bio, avatarUrl, coverUrl, privacy } = req.body;

  if (displayName) user.displayName = displayName.trim();
  if (typeof bio === 'string') user.bio = bio.trim();
  if (typeof avatarUrl === 'string') user.avatarUrl = externalizeDataUrl(avatarUrl, 'avatar');
  if (typeof coverUrl === 'string') user.coverUrl = externalizeDataUrl(coverUrl, 'cover');
  if (privacy) {
    user.privacy = {
      showLastSeen: privacy.showLastSeen !== false,
      showOnlineStatus: privacy.showOnlineStatus !== false,
    };
  }

  db.save();
  const { passwordHash: _, ...userSafe } = user;
  res.json({ user: userSafe });
});

// Get public profile of any user by username or ID
apiRouter.get('/users/:identifier', (req: Request, res: Response) => {
  const { identifier } = req.params;
  const user = db.users.find((u) => u.id === identifier || u.username.toLowerCase() === identifier.toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const { passwordHash: _, email: __, ...publicProfile } = user;
  res.json({ user: publicProfile });
});

// Admin: list all registered members (no passwords)
apiRouter.get('/users', requireAuth, (req: Request, res: Response) => {
  const requester = (req as any).user as DbUser;
  const safeUsers = db.users.map((u) => {
    const { passwordHash: _, ...rest } = u;
    if (requester.role !== 'owner' && requester.role !== 'admin') {
      return { ...rest, email: '' };
    }
    return rest;
  });
  res.json({ users: safeUsers });
});

/* =========================================================================
   2. GROUP MANAGEMENT ROUTES
   ========================================================================= */

apiRouter.get('/groups', (req: Request, res: Response) => {
  res.json({ groups: db.groups });
});

apiRouter.post('/groups', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { name, description, logoUrl, coverUrl, rules } = req.body;

  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Group name is required.' });
    return;
  }

  const groupId = `grp_${crypto.randomUUID().slice(0, 8)}`;
  const newGroup: Group = {
    id: groupId,
    name: name.trim(),
    description: description?.trim() || '',
    logoUrl: typeof logoUrl === 'string' ? externalizeDataUrl(logoUrl, 'group') : '',
    coverUrl: typeof coverUrl === 'string' ? externalizeDataUrl(coverUrl, 'grpcover') : '',
    ownerId: user.id,
    rules: Array.isArray(rules) && rules.length > 0 ? rules : [
      'Be respectful to all members.',
      'No hate speech, harassment, or spam.',
      'Follow admin directives.',
      'Only share trusted and safe links.',
    ],
    members: [
      {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        role: 'owner',
        joinedAt: new Date().toISOString(),
        warnings: 0,
        isMuted: false,
        muteExpiresAt: null,
      },
    ],
    inviteCode: crypto.randomBytes(6).toString('hex'),
    isLocked: false,
    isAnnouncementMode: false,
    slowModeSeconds: 0,
    linkModeration: {
      enabled: true,
      allowedDomains: ['youtube.com', 'youtu.be', 'github.com', 'google.com', 'wikipedia.org'],
      blockedDomains: ['spam.com', 'phish.io', 'grabify.link'],
    },
    createdAt: new Date().toISOString(),
  };

  // Automatically attach official HouseBot to the group as assistant member
  if (db.botProfile.enabled) {
    newGroup.members.push({
      userId: db.botProfile.id,
      username: db.botProfile.username,
      displayName: db.botProfile.name,
      avatarUrl: db.botProfile.avatarUrl,
      role: 'bot',
      joinedAt: new Date().toISOString(),
      warnings: 0,
      isMuted: false,
      muteExpiresAt: null,
    });
  }

  db.groups.push(newGroup);

  // Send an official bot welcome message into group
  const botMessage: Message = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    groupId: newGroup.id,
    senderId: db.botProfile.id,
    senderName: db.botProfile.name,
    senderUsername: db.botProfile.username,
    senderAvatar: db.botProfile.avatarUrl,
    senderRole: 'bot',
    type: 'system',
    content: `🏠 Welcome to ${newGroup.name}! ${db.botProfile.welcomeMessage}`,
    reactions: [],
    createdAt: new Date().toISOString(),
  };
  db.messages.push(botMessage);

  db.save();

  db.addAuditLog('SYSTEM', 'GROUP_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: newGroup.id,
    success: true,
    details: { name: newGroup.name },
  });

  res.json({ group: newGroup });
});

apiRouter.get('/groups/:id', (req: Request, res: Response) => {
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  res.json({ group });
});

apiRouter.delete('/groups/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const idx = db.groups.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const group = db.groups[idx];
  if (user.role !== 'owner' && group.ownerId !== user.id) {
    res.status(403).json({ error: 'Only the group owner or platform owner can delete a group.' });
    return;
  }
  db.groups.splice(idx, 1);
  db.save();
  db.addAuditLog('MODERATION', 'GROUP_DELETED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    success: true,
    details: { name: group.name },
  });
  res.json({ success: true });
});

apiRouter.post('/groups/join-by-code', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const code = String(req.body?.inviteCode || '').trim().toLowerCase();
  if (!code) {
    res.status(400).json({ error: 'Invite code is required.' });
    return;
  }
  const group = db.groups.find((g) => g.inviteCode.toLowerCase() === code);
  if (!group) {
    res.status(404).json({ error: 'Invalid or expired invite link.' });
    return;
  }

  const existing = group.members.find((m) => m.userId === user.id);
  if (existing) {
    res.json({ group, message: 'Already a member.' });
    return;
  }

  if (group.requireJoinApproval && user.role !== 'owner') {
    if (!group.pendingRequests) group.pendingRequests = [];
    if (!group.pendingRequests.some((r) => r.userId === user.id)) {
      group.pendingRequests.push({
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        requestedAt: new Date().toISOString(),
      });
      db.save();
      db.addNotification(
        group.ownerId,
        'New Join Request',
        `@${user.username} requested to join "${group.name}".`,
        'admin'
      );
      db.addAuditLog('MODERATION', 'JOIN_REQUEST_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
        groupId: group.id,
        success: true,
      });
    }
    res.json({ pending: true, group, message: 'Join request sent! Waiting for admin approval.' });
    return;
  }

  group.members.push({
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    role: 'member',
    joinedAt: new Date().toISOString(),
    warnings: 0,
    isMuted: false,
    muteExpiresAt: null,
  });
  if (db.botProfile.enabled) {
    const welcomeMsg = sendBotResponse(
      group.id,
      `👋 @${user.username} (${user.displayName}) joined via invite link! Welcome to ${group.name}.`
    );
    broadcastChatEvent('group_message', { groupId: group.id, message: welcomeMsg });
  }
  db.save();
  res.json({ group });
});

apiRouter.post('/groups/:id/invite/reset', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const member = group.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === 'owner' || group.ownerId === user.id || member?.role === 'admin';
  if (!isAdmin) {
    res.status(403).json({ error: 'Only admins can reset the invite link.' });
    return;
  }
  group.inviteCode = crypto.randomBytes(6).toString('hex');
  db.save();
  db.addAuditLog('MODERATION', 'INVITE_LINK_RESET', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    success: true,
  });
  res.json({ group, inviteCode: group.inviteCode });
});

apiRouter.post('/groups/:id/join', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const existing = group.members.find((m) => m.userId === user.id);
  if (existing) {
    res.json({ group, message: 'Already a member.' });
    return;
  }

  if (group.requireJoinApproval && user.role !== 'owner') {
    if (!group.pendingRequests) group.pendingRequests = [];
    if (!group.pendingRequests.some((r) => r.userId === user.id)) {
      group.pendingRequests.push({
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        requestedAt: new Date().toISOString(),
      });
      db.save();
      db.addNotification(
        group.ownerId,
        'New Join Request',
        `@${user.username} requested to join "${group.name}".`,
        'admin'
      );
      db.addAuditLog('MODERATION', 'JOIN_REQUEST_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
        groupId: group.id,
        success: true,
      });
    }
    res.json({ pending: true, group, message: 'Join request sent! Waiting for admin approval.' });
    return;
  }

  group.members.push({
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    role: 'member',
    joinedAt: new Date().toISOString(),
    warnings: 0,
    isMuted: false,
    muteExpiresAt: null,
  });

  // Bot announcement on join
  if (db.botProfile.enabled) {
    const welcomeMsg: Message = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      senderId: db.botProfile.id,
      senderName: db.botProfile.name,
      senderUsername: db.botProfile.username,
      senderAvatar: db.botProfile.avatarUrl,
      senderRole: 'bot',
      type: 'system',
      content: `👋 @${user.username} (${user.displayName}) has joined the group! Welcome to ${group.name}.`,
      reactions: [],
      createdAt: new Date().toISOString(),
    };
    db.messages.push(welcomeMsg);
    broadcastChatEvent('group_message', { groupId: group.id, message: welcomeMsg });
  }

  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_JOIN', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    success: true,
  });

  res.json({ group });
});

apiRouter.post('/groups/:id/requests/:targetUserId/approve', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const actorMember = group.members.find((m) => m.userId === user.id);
  const canManage = user.role === 'owner' || group.ownerId === user.id || actorMember?.role === 'admin' || actorMember?.role === 'moderator';
  if (!canManage) {
    res.status(403).json({ error: 'Permission denied. Staff role required.' });
    return;
  }
  const reqItem = (group.pendingRequests || []).find((r) => r.userId === req.params.targetUserId);
  if (!reqItem) {
    res.status(404).json({ error: 'Join request not found.' });
    return;
  }
  group.pendingRequests = (group.pendingRequests || []).filter((r) => r.userId !== req.params.targetUserId);
  if (!group.members.some((m) => m.userId === reqItem.userId)) {
    group.members.push({
      userId: reqItem.userId,
      username: reqItem.username,
      displayName: reqItem.displayName,
      avatarUrl: reqItem.avatarUrl,
      role: 'member',
      joinedAt: new Date().toISOString(),
      warnings: 0,
      isMuted: false,
      muteExpiresAt: null,
    });
  }
  if (db.botProfile.enabled) {
    const welcome = sendBotResponse(group.id, `✅ @${reqItem.username} was approved and joined ${group.name}!`);
    broadcastChatEvent('group_message', { groupId: group.id, message: welcome });
  }
  db.addNotification(reqItem.userId, 'Join Request Approved', `You are now a member of "${group.name}".`, 'admin');
  db.save();
  res.json({ group });
});

apiRouter.post('/groups/:id/requests/:targetUserId/reject', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const actorMember = group.members.find((m) => m.userId === user.id);
  const canManage = user.role === 'owner' || group.ownerId === user.id || actorMember?.role === 'admin' || actorMember?.role === 'moderator';
  if (!canManage) {
    res.status(403).json({ error: 'Permission denied. Staff role required.' });
    return;
  }
  group.pendingRequests = (group.pendingRequests || []).filter((r) => r.userId !== req.params.targetUserId);
  db.addNotification(req.params.targetUserId, 'Join Request Declined', `Your request to join "${group.name}" was declined.`, 'warning');
  db.save();
  res.json({ group });
});

apiRouter.post('/groups/:id/leave', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  group.members = group.members.filter((m) => m.userId !== user.id);
  if (group.pendingRequests) {
    group.pendingRequests = group.pendingRequests.filter((r) => r.userId !== user.id);
  }
  // If group owner left and other human members exist, promote next admin/member
  if (group.ownerId === user.id) {
    const nextAdmin = group.members.find((m) => m.role === 'admin');
    const nextHuman = nextAdmin || group.members.find((m) => m.role !== 'bot');
    if (nextHuman) {
      group.ownerId = nextHuman.userId;
      nextHuman.role = 'owner';
    }
  }
  if (db.botProfile.enabled) {
    const bye = sendBotResponse(group.id, `👋 @${user.username} left the group.`);
    broadcastChatEvent('group_message', { groupId: group.id, message: bye });
  }
  db.save();
  db.addAuditLog('MODERATION', 'MEMBER_LEAVE', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    success: true,
  });

  res.json({ success: true });
});

apiRouter.put('/groups/:id/settings', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const member = group.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === 'owner' || group.ownerId === user.id || (member && (member.role === 'owner' || member.role === 'admin'));
  const canEditInfo = isAdmin || (group.onlyAdminsEditSettings === false && Boolean(member));
  if (!canEditInfo) {
    res.status(403).json({ error: 'Permission denied. Only admins can edit group settings.' });
    return;
  }

  const {
    name,
    description,
    logoUrl,
    coverUrl,
    isLocked,
    isAnnouncementMode,
    slowModeSeconds,
    rules,
    linkModeration,
    requireJoinApproval,
    onlyAdminsEditSettings,
    onlyAdminsSendMessages,
    storyMode,
    autoReplyEnabled,
  } = req.body;

  if (typeof name === 'string' && name.trim()) group.name = name.trim();
  if (typeof description === 'string') group.description = description.trim();
  if (typeof logoUrl === 'string') group.logoUrl = externalizeDataUrl(logoUrl, 'group');
  if (typeof coverUrl === 'string') group.coverUrl = externalizeDataUrl(coverUrl, 'grpcover');
  if (Array.isArray(rules)) group.rules = rules;

  // Security & admin-only toggles always require admin
  if (isAdmin) {
    if (typeof isLocked === 'boolean') group.isLocked = isLocked;
    if (typeof isAnnouncementMode === 'boolean') group.isAnnouncementMode = isAnnouncementMode;
    if (typeof slowModeSeconds === 'number') group.slowModeSeconds = slowModeSeconds;
    if (typeof requireJoinApproval === 'boolean') group.requireJoinApproval = requireJoinApproval;
    if (typeof onlyAdminsEditSettings === 'boolean') group.onlyAdminsEditSettings = onlyAdminsEditSettings;
    if (typeof onlyAdminsSendMessages === 'boolean') group.onlyAdminsSendMessages = onlyAdminsSendMessages;
    if (storyMode === 'all' || storyMode === 'admins' || storyMode === 'off') group.storyMode = storyMode;
    if (autoReplyEnabled === null || typeof autoReplyEnabled === 'boolean') group.autoReplyEnabled = autoReplyEnabled;
    if (linkModeration) {
      group.linkModeration = {
        enabled: linkModeration.enabled !== false,
        allowedDomains: linkModeration.allowedDomains || group.linkModeration.allowedDomains,
        blockedDomains: linkModeration.blockedDomains || group.linkModeration.blockedDomains,
      };
    }
  }

  db.save();
  db.addAuditLog('MODERATION', 'GROUP_SETTINGS_UPDATE', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    success: true,
    details: { name: group.name, isLocked: group.isLocked, requireJoinApproval: group.requireJoinApproval, storyMode: group.storyMode },
  });

  res.json({ group });
});

// Group Stories API (24h ephemeral stories with mode: all / admins / off)
apiRouter.get('/groups/:id/stories', (req: Request, res: Response) => {
  const now = Date.now();
  const groupId = req.params.id;
  const active = db.stories.filter((s) => s.groupId === groupId && new Date(s.expiresAt).getTime() > now);
  res.json({ stories: active });
});

apiRouter.post('/groups/:id/stories', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const mode = group.storyMode || 'all';
  if (mode === 'off') {
    res.status(403).json({ error: 'Group stories are turned off.' });
    return;
  }
  const member = group.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === 'owner' || group.ownerId === user.id || member?.role === 'admin' || member?.role === 'owner';
  if (mode === 'admins' && !isAdmin) {
    res.status(403).json({ error: 'Only admins can post stories in this group.' });
    return;
  }
  if (!member && user.role !== 'owner') {
    res.status(403).json({ error: 'Join the group first to post a story.' });
    return;
  }

  const { type = 'text', mediaUrl, caption = '', bgColor = '#0284c7' } = req.body;
  if (type === 'image' && !mediaUrl) {
    res.status(400).json({ error: 'Image is required for image stories.' });
    return;
  }
  if (type === 'text' && !String(caption).trim()) {
    res.status(400).json({ error: 'Caption text is required.' });
    return;
  }

  const now = Date.now();
  const story: GroupStory = {
    id: `story_${crypto.randomUUID().slice(0, 8)}`,
    groupId: group.id,
    authorId: user.id,
    authorName: user.displayName,
    authorUsername: user.username,
    authorAvatar: user.avatarUrl,
    type: type === 'image' ? 'image' : 'text',
    mediaUrl: mediaUrl ? externalizeDataUrl(mediaUrl, 'story') : undefined,
    caption: String(caption).trim().slice(0, 280),
    bgColor: String(bgColor || '#0284c7'),
    viewers: [user.id],
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
  };

  db.stories.unshift(story);
  db.save();
  broadcastChatEvent('group_story', { groupId: group.id, story });
  res.json({ story });
});

apiRouter.post('/stories/:storyId/view', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const story = db.stories.find((s) => s.id === req.params.storyId);
  if (!story) {
    res.status(404).json({ error: 'Story not found' });
    return;
  }
  if (!story.viewers.includes(user.id)) {
    story.viewers.push(user.id);
    db.save();
  }
  res.json({ story });
});

apiRouter.delete('/stories/:storyId', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const idx = db.stories.findIndex((s) => s.id === req.params.storyId);
  if (idx === -1) {
    res.status(404).json({ error: 'Story not found' });
    return;
  }
  const story = db.stories[idx];
  const group = db.groups.find((g) => g.id === story.groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const canDelete = story.authorId === user.id || user.role === 'owner' || group?.ownerId === user.id || member?.role === 'admin';
  if (!canDelete) {
    res.status(403).json({ error: 'Permission denied.' });
    return;
  }
  db.stories.splice(idx, 1);
  db.save();
  res.json({ success: true });
});

// Block / Unblock user (WhatsApp style)
apiRouter.post('/users/:targetId/block', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetId } = req.params;
  if (targetId === user.id) {
    res.status(400).json({ error: 'You cannot block yourself.' });
    return;
  }
  const target = db.users.find((u) => u.id === targetId);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (!user.blockedUserIds) user.blockedUserIds = [];
  if (!user.blockedUserIds.includes(targetId)) {
    user.blockedUserIds.push(targetId);
    db.save();
  }
  db.addAuditLog('MODERATION', 'USER_BLOCKED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId,
    targetName: target.displayName,
    success: true,
  });
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser, blockedUserIds: user.blockedUserIds });
});

apiRouter.delete('/users/:targetId/block', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetId } = req.params;
  user.blockedUserIds = (user.blockedUserIds || []).filter((id) => id !== targetId);
  db.save();
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser, blockedUserIds: user.blockedUserIds });
});

// Per-group Promote / Demote (scoped strictly to this group's owner/admin or global owner)
apiRouter.post('/groups/:id/members/:targetUserId/role', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id, targetUserId } = req.params;
  const { role } = req.body as { role: UserRole };

  if (!['member', 'moderator', 'admin'].includes(role)) {
    res.status(400).json({ error: 'Allowed group roles: member, moderator, admin.' });
    return;
  }

  const group = db.groups.find((g) => g.id === id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const actorMember = group.members.find((m) => m.userId === user.id);
  const canManage = user.role === 'owner' || group.ownerId === user.id || actorMember?.role === 'admin';
  if (!canManage) {
    res.status(403).json({ error: 'Only the group owner, group admin, or platform owner can change group roles.' });
    return;
  }

  const targetMember = group.members.find((m) => m.userId === targetUserId);
  if (!targetMember) {
    res.status(404).json({ error: 'Member not found in this group.' });
    return;
  }
  if (targetMember.userId === group.ownerId || targetMember.role === 'bot') {
    res.status(403).json({ error: 'Cannot change the role of the group owner or bot.' });
    return;
  }

  targetMember.role = role;
  db.save();

  db.addNotification(
    targetUserId,
    'Group Role Updated',
    `Your role in "${group.name}" was updated to ${role.toUpperCase()} by @${user.username}`,
    'admin'
  );
  db.addAuditLog('MODERATION', 'GROUP_ROLE_CHANGED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    targetId: targetUserId,
    targetName: targetMember.displayName,
    success: true,
    details: { newRole: role },
  });

  res.json({ group });
});

// Remove member from group
apiRouter.delete('/groups/:id/members/:targetUserId', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id, targetUserId } = req.params;
  const group = db.groups.find((g) => g.id === id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const actorMember = group.members.find((m) => m.userId === user.id);
  const canManage = user.role === 'owner' || group.ownerId === user.id || actorMember?.role === 'admin';
  if (!canManage) {
    res.status(403).json({ error: 'Permission denied.' });
    return;
  }
  if (targetUserId === group.ownerId) {
    res.status(403).json({ error: 'Cannot remove the group owner.' });
    return;
  }

  group.members = group.members.filter((m) => m.userId !== targetUserId);
  db.save();
  db.addAuditLog('MODERATION', 'GROUP_MEMBER_REMOVED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: group.id,
    targetId: targetUserId,
    success: true,
  });
  res.json({ group });
});

apiRouter.post('/groups/:id/pin', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { messageId } = req.body;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const member = group.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin' || member.role === 'moderator'));
  if (!isAdmin) {
    res.status(403).json({ error: 'Permission denied. Staff only.' });
    return;
  }

  group.pinnedMessageId = messageId;
  const msg = db.messages.find((m) => m.id === messageId);
  if (msg) msg.isPinned = true;
  db.save();

  res.json({ success: true, pinnedMessageId: messageId });
});

apiRouter.post('/groups/:id/unpin', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const member = group.members.find((m) => m.userId === user.id);
  const isAdmin = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin' || member.role === 'moderator'));
  if (!isAdmin) {
    res.status(403).json({ error: 'Permission denied.' });
    return;
  }

  if (group.pinnedMessageId) {
    const msg = db.messages.find((m) => m.id === group.pinnedMessageId);
    if (msg) msg.isPinned = false;
    group.pinnedMessageId = null;
  }
  db.save();

  res.json({ success: true });
});

/* =========================================================================
   3. REAL-TIME CHAT & MESSAGING ROUTES
   ========================================================================= */

apiRouter.get('/groups/:id/messages', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;

  const userMap = new Map(db.users.map((u) => [u.id, u]));

  // Filter messages for this group, hydrate live avatars/names, and handle deletion privacy
  const msgs = db.messages
    .filter((m) => m.groupId === id)
    .filter((m) => !m.deletedForUserIds?.includes(user.id))
    .map((m) => {
      const senderUser = userMap.get(m.senderId);
      const hydrated =
        m.senderId === db.botProfile.id || m.senderRole === 'bot'
          ? {
              ...m,
              senderName: db.botProfile.name,
              senderUsername: db.botProfile.username,
              senderAvatar: db.botProfile.avatarUrl,
            }
          : senderUser
          ? {
              ...m,
              senderName: senderUser.displayName,
              senderUsername: senderUser.username,
              senderAvatar: senderUser.avatarUrl,
            }
          : m;
      if (hydrated.deletedForEveryone) {
        return {
          ...hydrated,
          content: hydrated.isRejected
            ? 'This message was rejected and removed by moderation.'
            : 'This message was deleted.',
          mediaUrl: undefined,
          mediaName: undefined,
          mediaThumb: undefined,
          youtubeVideoId: undefined,
        };
      }
      return hydrated;
    });

  res.json({ messages: msgs });
});

apiRouter.post('/groups/:id/messages', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id: groupId } = req.params;
  const {
    type = 'text',
    content = '',
    mediaUrl,
    mediaName,
    mediaSize,
    mediaDuration,
    replyToId,
  } = req.body;

  const group = db.groups.find((g) => g.id === groupId);
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return;
  }

  const member = group.members.find((m) => m.userId === user.id);
  const isStaff = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin' || member.role === 'moderator'));

  // Check group lock or admin-only send mode
  if ((group.isLocked || group.onlyAdminsSendMessages || group.isAnnouncementMode) && !isStaff) {
    res.status(403).json({
      error: group.isLocked
        ? 'Chat is locked by an administrator.'
        : 'Only admins can send messages in this group.',
    });
    return;
  }

  // Check user mute
  if (user.isMuted) {
    res.status(403).json({
      error: `You are muted. ${user.muteExpiresAt ? 'Expires: ' + user.muteExpiresAt : ''}`,
    });
    return;
  }

  // Check slow mode
  if (group.slowModeSeconds > 0 && !isStaff) {
    const lastUserMsg = [...db.messages]
      .reverse()
      .find((m) => m.groupId === groupId && m.senderId === user.id);
    if (lastUserMsg) {
      const diffSec = (Date.now() - new Date(lastUserMsg.createdAt).getTime()) / 1000;
      if (diffSec < group.slowModeSeconds) {
        const remaining = Math.ceil(group.slowModeSeconds - diffSec);
        res.status(429).json({
          error: `Slow mode is active. Please wait ${remaining}s before sending another message.`,
        });
        return;
      }
    }
  }

  // Link moderation
  if (content && group.linkModeration.enabled && !isStaff) {
    const linkCheck = checkLinkAllowed(
      content,
      group.linkModeration.allowedDomains,
      group.linkModeration.blockedDomains
    );
    if (!linkCheck.allowed) {
      user.warningsCount += 1;
      const autoAction = calculateNextWarningAction(user.warningsCount);
      if (autoAction === 'temp_mute_15m') {
        user.isMuted = true;
        user.muteExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      } else if (autoAction === 'temp_ban_24h') {
        user.isBanned = true;
        user.banExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        user.banReason = 'Automated link violation policy';
      }

      db.save();

      db.addAuditLog('MODERATION', 'LINK_AUTO_MODERATION', { id: 'system', name: 'AutoMod', role: 'bot' }, {
        targetId: user.id,
        targetName: user.displayName,
        groupId,
        success: false,
        reason: linkCheck.reason,
        details: { content, offendingUrl: linkCheck.offendingUrl, actionTaken: autoAction },
      });

      res.status(400).json({
        error: `Message blocked by Link Moderation: ${linkCheck.reason}. You have received a warning (Total: ${user.warningsCount}).`,
      });
      return;
    }
  }

  // Check Slash Command — Save user's command message visibly + auto-react contextually!
  const parsedCmd = parseSlashCommand(content);
  if (parsedCmd.isCommand) {
    const reactionEmoji = getCommandReactionEmoji(parsedCmd.commandName);
    const cmdMsg: Message = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      groupId,
      senderId: user.id,
      senderName: user.displayName,
      senderUsername: user.username,
      senderAvatar: user.avatarUrl,
      senderRole: member ? member.role : user.role,
      type: 'text',
      content: content.trim(),
      reactions: [
        {
          emoji: reactionEmoji,
          userIds: [db.botProfile.id],
        },
      ],
      createdAt: new Date().toISOString(),
    };
    db.messages.push(cmdMsg);
    user.messagesCount += 1;
    user.points += calculatePoints('message', db.settings.pointsConfig);
    db.save();
    broadcastChatEvent('group_message', { groupId, message: cmdMsg });

    void handleSlashCommand(parsedCmd, user, group, res, cmdMsg).catch((err) => {
      console.error('Slash command error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Command execution failed.' });
      }
    });
    return;
  }

  // Normal message reply snippet
  let replySnippet: string | undefined;
  let replySender: string | undefined;
  if (replyToId) {
    const parent = db.messages.find((m) => m.id === replyToId);
    if (parent) {
      replySnippet = parent.content.slice(0, 80);
      replySender = parent.senderName;
    }
  }

  const storedMediaUrl = mediaUrl ? externalizeDataUrl(mediaUrl, type || 'media') : undefined;

  const newMsg: Message = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    groupId,
    senderId: user.id,
    senderName: user.displayName,
    senderUsername: user.username,
    senderAvatar: user.avatarUrl,
    senderRole: member ? member.role : user.role,
    type,
    content,
    mediaUrl: storedMediaUrl,
    mediaName,
    mediaSize,
    mediaDuration,
    replyToId,
    replyToSnippet: replySnippet,
    replyToSender: replySender,
    reactions: [],
    createdAt: new Date().toISOString(),
  };

  db.messages.push(newMsg);

  // Update user statistics & points
  user.messagesCount += 1;
  const pts = calculatePoints('message', db.settings.pointsConfig);
  user.points += pts;

  // Check mentions e.g. @username
  const mentionMatches = content.match(/@([a-zA-Z0-9_]+)/g);
  if (mentionMatches) {
    for (const rawMention of mentionMatches) {
      const uName = rawMention.substring(1).toLowerCase();
      const mentionedUser = db.users.find((u) => u.username.toLowerCase() === uName);
      if (mentionedUser && mentionedUser.id !== user.id) {
        db.addNotification(
          mentionedUser.id,
          'You were mentioned',
          `@${user.username} mentioned you in ${group.name}: "${content.slice(0, 50)}..."`,
          'mention',
          `/chats?group=${groupId}&msg=${newMsg.id}`
        );
      }
    }
  }

  db.save();
  broadcastChatEvent('group_message', { groupId, message: newMsg });

  // Bot Auto-Reply check (global toggle + per-group override)
  const autoReplyActive =
    db.botProfile.enabled &&
    (group.autoReplyEnabled !== undefined && group.autoReplyEnabled !== null
      ? group.autoReplyEnabled
      : db.botProfile.autoReplyEnabled !== false);
  if (autoReplyActive && type === 'text' && content) {
    const matched = matchAutoReply(content, db.botProfile.autoReplyRules || []);
    if (matched) {
      const replyText = evaluateTemplate(matched, {
        user: user.displayName,
        username: user.username,
        group: group.name,
        time: new Date().toLocaleTimeString(),
      });
      sendBotResponse(groupId, replyText, {
        replyToId: newMsg.id,
        replyToSender: user.displayName,
        replyToSnippet: content.slice(0, 60),
      });
    }
  }

  db.addAuditLog('MESSAGE', 'MESSAGE_SENT', { id: user.id, name: user.displayName, role: user.role }, {
    groupId,
    success: true,
    details: { messageId: newMsg.id, type },
  });

  res.json({ message: newMsg });
});

// Helper: Search real full-length YouTube music videos cleanly via ytInitialData JSON
async function searchYouTubeTracks(query: string, limit = 1): Promise<Array<{ videoId: string; title: string; author: string; duration: string; thumb: string }>> {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%253D%253D`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    signal: AbortSignal.timeout(8000),
  });
  const html = await resp.text();
  const marker = 'var ytInitialData = ';
  const startIdx = html.indexOf(marker);
  const results: Array<{ videoId: string; title: string; author: string; duration: string; thumb: string }> = [];

  if (startIdx !== -1) {
    const jsonStart = startIdx + marker.length;
    const jsonEnd = html.indexOf(';</script>', jsonStart);
    if (jsonEnd !== -1) {
      try {
        const data = JSON.parse(html.slice(jsonStart, jsonEnd));
        const sections =
          data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
        for (const sec of sections) {
          const items = sec?.itemSectionRenderer?.contents || [];
          for (const item of items) {
            const vr = item?.videoRenderer;
            if (!vr?.videoId) continue;
            const videoId = String(vr.videoId);
            const title =
              vr?.title?.runs?.map((r: any) => r.text).join('') ||
              vr?.title?.simpleText ||
              query;
            const author =
              vr?.ownerText?.runs?.[0]?.text ||
              vr?.longBylineText?.runs?.[0]?.text ||
              'YouTube';
            const duration = vr?.lengthText?.simpleText || '';
            results.push({
              videoId,
              title,
              author,
              duration,
              thumb: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            });
            if (results.length >= limit) return results;
          }
        }
      } catch {
        // Fall through to videoId regex fallback below
      }
    }
  }

  if (results.length === 0) {
    const m = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    if (m?.[1]) {
      results.push({
        videoId: m[1],
        title: query,
        author: 'YouTube',
        duration: '',
        thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`,
      });
    }
  }
  return results;
}

// Slash Command Handler Function
async function handleSlashCommand(
  cmd: ReturnType<typeof parseSlashCommand>,
  user: DbUser,
  group: Group,
  res: Response,
  _userCmdMsg?: Message
) {
  const member = group.members.find((m) => m.userId === user.id);
  const userRole = member ? member.role : user.role;
  const cmdName = cmd.commandName;

  // 1. Built-in User Commands
  if (cmdName === 'help') {
    const helpText =
      `Chat House Commands:\n` +
      `Music:\n` +
      `• /play <song> — Play real song preview inline\n` +
      `• /song <song> — Search & play song\n` +
      `• /music <song> — Alias for /play\n` +
      `• /songs <query> — List matching tracks\n` +
      `• /lyrics <artist> - <title> — Fetch song lyrics\n\n` +
      `General:\n` +
      `• /help — Show all commands\n` +
      `• /profile — Your stats & points\n` +
      `• /id — Your User ID & Group ID\n` +
      `• /leaderboard top10 — Top 10 members\n` +
      `• /rules — Group rules\n` +
      `• /groupinfo — Group details & invite\n` +
      `• /admins — List group staff\n` +
      `• /online — Active members\n` +
      `• /members — Member count\n` +
      `• /stats — Group statistics\n` +
      `• /invite — Group invite code\n` +
      `• /botinfo — HouseBot status & info\n` +
      `• /pollrequest Q | A | B — Request a poll\n\n` +
      `Tools & Fun:\n` +
      `• /ping — Bot response check\n` +
      `• /time — Current server time\n` +
      `• /calc 25*4+10 — Safe calculator\n` +
      `• /roll [sides] — Roll dice\n` +
      `• /flip — Flip a coin\n` +
      `• /choose A | B | C — Pick randomly\n` +
      `• /reverse <text> — Reverse text\n` +
      `• /quote — Daily quote\n` +
      `• /weather <city> — Live weather forecast\n` +
      `• /wiki <topic> — Wikipedia summary (EN/BN)\n` +
      `• /define <word> — English dictionary lookup\n` +
      `• /qr <text/link> — Generate scannable QR code\n` +
      `• /joke — Random joke\n` +
      `• /remind <min> <msg> — Set chat reminder\n` +
      `• /userinfo [@user] — Member profile & stats\n\n` +
      `Staff & Admin:\n` +
      `• /poll Q? | A | B — Create instant poll\n` +
      `• /warn @user [reason] — Warn member\n` +
      `• /clearwarn @user — Clear warnings\n` +
      `• /mute @user [min] / /unmute @user\n` +
      `• /ban @user [reason] / /unban @user\n` +
      `• /promote @user / /demote @user\n` +
      `• /lock / /unlock — Lock chat\n` +
      `• /slowmode <sec> — Set slow mode\n` +
      `• /announce <text> — Group announcement`;

    const botMsg = sendBotResponse(group.id, helpText);
    res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  // Real Full-Length Music Commands (YouTube Embed first, iTunes preview fallback)
  if (cmdName === 'play' || cmdName === 'song' || cmdName === 'music') {
    const query = cmd.rawArgs.trim();
    if (!query) {
      res.json({
        message: sendBotResponse(group.id, 'Usage: /play <song name or artist>  (e.g. /play Arijit Singh Tum Hi Ho)'),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }

    // 1. Try YouTube for FULL-LENGTH playable song embed
    try {
      const ytResults = await searchYouTubeTracks(`${query} official audio`, 1);
      const yt = ytResults[0];
      if (yt?.videoId) {
        const botMsg = sendBotResponse(
          group.id,
          `🎵 Now Playing (Full Track): ${yt.title}\n👤 ${yt.author}${yt.duration ? ` · ⏱ ${yt.duration}` : ''}\nRequested by @${user.username}`,
          {
            type: 'audio',
            youtubeVideoId: yt.videoId,
            mediaName: yt.title,
            mediaArtist: yt.author,
            mediaThumb: yt.thumb,
            externalUrl: `https://www.youtube.com/watch?v=${yt.videoId}`,
          }
        );
        res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
    } catch {
      // Fall through to iTunes catalog fallback
    }

    // 2. Fallback to iTunes Search API
    try {
      const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=1`;
      const apiRes = await fetch(apiUrl, { signal: AbortSignal.timeout(7000) });
      const data = await apiRes.json() as { results?: Array<Record<string, any>> };
      const track = data.results?.[0];
      if (!track || !track.previewUrl) {
        res.json({
          message: sendBotResponse(group.id, `No playable track found for "${query}". Try a different title or artist.`),
          commandMessage: _userCmdMsg,
          isCommand: true,
        });
        return;
      }
      const title = String(track.trackName || query);
      const artist = String(track.artistName || 'Unknown Artist');
      const album = String(track.collectionName || '');
      const thumb = typeof track.artworkUrl100 === 'string'
        ? track.artworkUrl100.replace('100x100bb', '300x300bb')
        : undefined;
      const previewUrl = String(track.previewUrl);
      const trackUrl = typeof track.trackViewUrl === 'string' ? track.trackViewUrl : undefined;
      const botMsg = sendBotResponse(
        group.id,
        `Now Playing (Preview): ${title} — ${artist}${album ? ` (${album})` : ''}\nRequested by @${user.username}`,
        {
          type: 'audio',
          mediaUrl: previewUrl,
          mediaName: title,
          mediaArtist: artist,
          mediaThumb: thumb,
          externalUrl: trackUrl,
        }
      );
      res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
      return;
    } catch {
      res.json({
        message: sendBotResponse(group.id, `Could not reach music services right now for "${query}". Please try again.`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
  }

  if (cmdName === 'songs' || cmdName === 'musicsearch') {
    const query = cmd.rawArgs.trim();
    if (!query) {
      res.json({
        message: sendBotResponse(group.id, 'Usage: /songs <search query>'),
        isCommand: true,
      });
      return;
    }
    try {
      const ytList = await searchYouTubeTracks(`${query} song`, 5);
      if (ytList.length > 0) {
        const list = ytList
          .map((t, i) => `${i + 1}. ${t.title} — ${t.author}${t.duration ? ` (${t.duration})` : ''}`)
          .join('\n');
        res.json({
          message: sendBotResponse(group.id, `🎧 Song results for "${query}":\n${list}\n\nType /play <song name> to play full song!`),
          isCommand: true,
        });
        return;
      }
      const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=5`;
      const apiRes = await fetch(apiUrl, { signal: AbortSignal.timeout(7000) });
      const data = await apiRes.json() as { results?: Array<Record<string, any>> };
      const results = data.results || [];
      if (results.length === 0) {
        res.json({ message: sendBotResponse(group.id, `No tracks found for "${query}".`), isCommand: true });
        return;
      }
      const list = results
        .map((t, i) => `${i + 1}. ${t.trackName} — ${t.artistName}${t.collectionName ? ` (${t.collectionName})` : ''}`)
        .join('\n');
      res.json({
        message: sendBotResponse(group.id, `Search results for "${query}":\n${list}\n\nUse /play <song title> to listen.`),
        isCommand: true,
      });
      return;
    } catch {
      res.json({
        message: sendBotResponse(group.id, 'Could not reach music search right now. Please try again.'),
        isCommand: true,
      });
      return;
    }
  }

  if (cmdName === 'lyrics') {
    const raw = cmd.rawArgs.trim();
    const parts = raw.split(/\s*[-–|]\s*/);
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      res.json({
        message: sendBotResponse(group.id, 'Usage: /lyrics <artist> - <song title>  (e.g. /lyrics Coldplay - Yellow)'),
        isCommand: true,
      });
      return;
    }
    const [artist, title] = parts;
    try {
      const lRes = await fetch(
        `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!lRes.ok) {
        res.json({
          message: sendBotResponse(group.id, `Lyrics not found for "${artist} — ${title}".`),
          isCommand: true,
        });
        return;
      }
      const lData = await lRes.json() as { lyrics?: string };
      const text = (lData.lyrics || '').trim();
      if (!text) {
        res.json({
          message: sendBotResponse(group.id, `No lyrics returned for "${artist} — ${title}".`),
          isCommand: true,
        });
        return;
      }
      const trimmed = text.length > 900 ? `${text.slice(0, 900)}\n...` : text;
      res.json({
        message: sendBotResponse(group.id, `Lyrics: ${title} — ${artist}\n\n${trimmed}`),
        isCommand: true,
      });
      return;
    } catch {
      res.json({
        message: sendBotResponse(group.id, `Could not fetch lyrics right now for "${artist} — ${title}".`),
        isCommand: true,
      });
      return;
    }
  }

  if (cmdName === 'ping') {
    res.json({
      message: sendBotResponse(group.id, `Pong! HouseBot v${db.botProfile.version} is online · Uptime: ${Math.floor(process.uptime())}s`),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'time') {
    res.json({
      message: sendBotResponse(group.id, `Server Time: ${new Date().toLocaleString()}`),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'id') {
    res.json({
      message: sendBotResponse(group.id, `User ID: ${user.id}\nUsername: @${user.username}\nGroup ID: ${group.id}`),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'botinfo') {
    const customCount = db.customCommands.filter((c) => c.enabled).length;
    const autoOn =
      group.autoReplyEnabled !== undefined && group.autoReplyEnabled !== null
        ? group.autoReplyEnabled
        : db.botProfile.autoReplyEnabled !== false;
    const botMsg = sendBotResponse(
      group.id,
      `${db.botProfile.name} (@${db.botProfile.username}) — Official Bot Info\n• Version: v${db.botProfile.version}\n• Status: ${db.botProfile.enabled ? 'Online & Active' : 'Paused'}\n• Auto-Reply: ${autoOn ? 'ON' : 'OFF'}\n• Built-in Commands: 40+ · Custom: ${customCount}\n• Features: Music, Voice Songs, Games, Stories, Weather, Wiki, QR, Polls & Moderation`,
      {
        botCard: {
          type: 'botinfo',
          name: db.botProfile.name,
          username: db.botProfile.username,
          avatarUrl: db.botProfile.avatarUrl,
          coverUrl: db.botProfile.coverUrl,
          version: db.botProfile.version,
          description: db.botProfile.description,
          themeColor: db.botProfile.themeColor,
          autoReplyEnabled: autoOn,
          totalCommands: 42 + customCount,
          customCommandsCount: customCount,
          uptimeSec: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
        },
      }
    );
    res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  if (cmdName === 'menu') {
    const customCount = db.customCommands.filter((c) => c.enabled).length;
    const autoOn =
      group.autoReplyEnabled !== undefined && group.autoReplyEnabled !== null
        ? group.autoReplyEnabled
        : db.botProfile.autoReplyEnabled !== false;
    const menuText =
      `🧭 ${db.botProfile.name} Interactive Command Menu\n\n` +
      `📌 General: /help · /menu · /botinfo · /ping · /profile · /userinfo · /leaderboard · /groupinfo · /invite\n` +
      `🎵 Music & Voice: /play <song> · /songs <q> · /lyrics a - b (or tap Voice Mic)\n` +
      `🎮 Games: /rps <rock|paper|scissors> · /guess [1-100] · /trivia · /word · /answer <ans> · /slots · /8ball <q>\n` +
      `🧰 Smart Tools: /weather <city> · /wiki <topic> · /define <word> · /qr <text> · /calc <expr> · /joke · /remind 5 <msg>\n` +
      `🛡️ Staff: /poll Q? | A | B · /warn · /mute · /ban · /promote · /demote · /lock · /unlock · /slowmode`;
    const botMsg = sendBotResponse(group.id, menuText, {
      botCard: {
        type: 'menu',
        name: db.botProfile.name,
        username: db.botProfile.username,
        avatarUrl: db.botProfile.avatarUrl,
        coverUrl: db.botProfile.coverUrl,
        version: db.botProfile.version,
        description: db.botProfile.description,
        themeColor: db.botProfile.themeColor,
        autoReplyEnabled: autoOn,
        totalCommands: 42 + customCount,
        customCommandsCount: customCount,
        uptimeSec: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
      },
    });
    res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  if (cmdName === 'groupinfo') {
    const owner = db.users.find((u) => u.id === group.ownerId);
    res.json({
      message: sendBotResponse(
        group.id,
        `Group: ${group.name}\nOwner: @${owner?.username || 'unknown'}\nMembers: ${group.members.length}\nStatus: ${group.isLocked ? 'Locked' : 'Open'}\nSlow Mode: ${group.slowModeSeconds}s\nInvite Code: ${group.inviteCode}`
      ),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'invite') {
    res.json({
      message: sendBotResponse(group.id, `Invite code for ${group.name}: ${group.inviteCode}`),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'admins') {
    const staff = group.members.filter((m) => ['owner', 'admin', 'moderator'].includes(m.role));
    res.json({
      message: sendBotResponse(
        group.id,
        `Staff in ${group.name} (${staff.length}):\n` + staff.map((s) => `• @${s.username} — ${s.role.toUpperCase()}`).join('\n')
      ),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'members') {
    const list = group.members.filter((m) => m.role !== 'bot');
    res.json({
      message: sendBotResponse(
        group.id,
        `Members in ${group.name} (${list.length}):\n` + list.slice(0, 15).map((m) => `• @${m.username} (${m.displayName})`).join('\n')
      ),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'roll') {
    const sides = Math.min(Math.max(parseInt(cmd.args[0] || '6', 10) || 6, 2), 1000);
    const val = Math.floor(Math.random() * sides) + 1;
    res.json({ message: sendBotResponse(group.id, `@${user.username} rolled a ${val} (1-${sides})`), isCommand: true });
    return;
  }

  if (cmdName === 'flip') {
    const side = Math.random() < 0.5 ? 'Heads' : 'Tails';
    res.json({ message: sendBotResponse(group.id, `@${user.username} flipped: ${side}`), isCommand: true });
    return;
  }

  if (cmdName === 'choose') {
    const opts = cmd.rawArgs.split('|').map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /choose Option 1 | Option 2 | Option 3'), isCommand: true });
      return;
    }
    const pick = opts[Math.floor(Math.random() * opts.length)];
    res.json({ message: sendBotResponse(group.id, `Choice: ${pick}`), isCommand: true });
    return;
  }

  if (cmdName === 'calc') {
    if (!cmd.rawArgs) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /calc 25 * 4 + 10'), isCommand: true });
      return;
    }
    const calc = safeCalculate(cmd.rawArgs);
    res.json({
      message: sendBotResponse(group.id, calc.ok ? `${cmd.rawArgs} = ${calc.value}` : `Error: ${calc.error}`),
      isCommand: true,
    });
    return;
  }

  if (cmdName === 'reverse') {
    if (!cmd.rawArgs) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /reverse hello'), isCommand: true });
      return;
    }
    res.json({ message: sendBotResponse(group.id, [...cmd.rawArgs].reverse().join('')), isCommand: true });
    return;
  }

  if (cmdName === 'quote') {
    const quotes = [
      'Build things people genuinely rely on every day.',
      'Simple systems scale further than complex ones.',
      'Consistency outperforms short bursts of intensity.',
      'Great communities are shaped by clear rules and mutual respect.',
      'Ship working software, measure reality, improve steadily.',
    ];
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    res.json({ message: sendBotResponse(group.id, `"${q}"`), isCommand: true });
    return;
  }

  if (cmdName === 'profile') {
    const profText = `👤 **Profile: @${user.username}**\n` +
      `• Name: ${user.displayName}\n` +
      `• Role: ${userRole.toUpperCase()}\n` +
      `• Total Points: **${user.points}** pts\n` +
      `• Messages Sent: ${user.messagesCount}\n` +
      `• Posts Created: ${user.postsCount}\n` +
      `• Warnings: ${user.warningsCount}`;

    const botMsg = sendBotResponse(group.id, profText);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'rules') {
    const rulesText = `📜 **Rules for ${group.name}:**\n` +
      group.rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
    const botMsg = sendBotResponse(group.id, rulesText);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'online') {
    const onlineMembers = group.members.filter((m) => {
      const u = db.users.find((usr) => usr.id === m.userId);
      return u?.online;
    });
    const text = `🟢 **Online Members (${onlineMembers.length}):**\n` +
      onlineMembers.map((m) => `• @${m.username} (${m.displayName})`).join('\n');
    const botMsg = sendBotResponse(group.id, text);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'stats') {
    const groupMsgs = db.messages.filter((m) => m.groupId === group.id && !m.deletedForEveryone).length;
    const text = `📊 **Group Statistics: ${group.name}**\n` +
      `• Total Members: ${group.members.length}\n` +
      `• Total Messages: ${groupMsgs}\n` +
      `• Chat Status: ${group.isLocked ? '🔒 Locked' : '🟢 Open'}\n` +
      `• Slow Mode: ${group.slowModeSeconds > 0 ? `${group.slowModeSeconds}s` : 'Disabled'}`;
    const botMsg = sendBotResponse(group.id, text);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'leaderboard') {
    const topUsers = [...db.users]
      .filter((u) => u.role !== 'bot')
      .sort((a, b) => b.points - a.points);
    const text = formatTop10Leaderboard(topUsers);
    const botMsg = sendBotResponse(group.id, text);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'pollrequest') {
    const raw = cmd.rawArgs;
    const parts = raw.split('|').map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3) {
      const err = `❌ Invalid format. Usage: \`/pollrequest Question? | Option 1 | Option 2\``;
      const botMsg = sendBotResponse(group.id, err);
      res.json({ message: botMsg, isCommand: true });
      return;
    }

    const question = parts[0];
    const options = parts.slice(1);
    const newReq: PollRequest = {
      id: `preq_${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      groupName: group.name,
      requesterId: user.id,
      requesterName: user.displayName,
      question,
      options,
      isMultiChoice: false,
      durationMinutes: 60,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.pollRequests.push(newReq);
    db.save();

    // Notify admins
    const admins = group.members.filter((m) => m.role === 'owner' || m.role === 'admin');
    for (const adm of admins) {
      db.addNotification(
        adm.userId,
        'New Poll Request',
        `@${user.username} requested a poll in ${group.name}: "${question}"`,
        'poll'
      );
    }

    const reply = `🗳️ **Poll Request Submitted!**\nAdmin will review your poll request: "${question}".`;
    const botMsg = sendBotResponse(group.id, reply);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  // Check Custom Commands FIRST so 'everyone' custom commands work for regular members too
  const custom = db.customCommands.find(
    (c) => c.enabled && (c.command.toLowerCase() === `/${cmdName}` || c.alias?.toLowerCase() === `/${cmdName}`)
  );

  if (custom) {
    if (!hasPermission(userRole, custom.permission)) {
      db.addAuditLog('BOT', 'COMMAND_PERMISSION_DENIED', { id: user.id, name: user.displayName, role: userRole }, {
        groupId: group.id,
        success: false,
        reason: `Unauthorized custom command attempt: /${cmdName}`,
      });
      const err = `Permission denied: /${cmdName} requires ${custom.permission} role.`;
      const botMsg = sendBotResponse(group.id, err);
      res.json({ message: botMsg, isCommand: true });
      return;
    }

    custom.executionCount += 1;
    const evaluated = evaluateTemplate(custom.responseTemplate, {
      user: user.displayName,
      username: user.username,
      group: group.name,
      time: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
    });

    db.save();
    db.addAuditLog('BOT', 'CUSTOM_COMMAND_EXECUTED', { id: user.id, name: user.displayName, role: userRole }, {
      groupId: group.id,
      success: true,
      details: { command: custom.command },
    });

    const botMsg = sendBotResponse(group.id, evaluated);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  // 2. Built-in Admin & Staff Commands: Check permission server-side
  const staffCommands = ['lock', 'unlock', 'warn', 'mute', 'unmute', 'ban', 'unban', 'promote', 'demote'];
  if (staffCommands.includes(cmdName)) {
    const isStaff = hasPermission(userRole, 'moderator');
    if (!isStaff) {
      db.addAuditLog('BOT', 'COMMAND_PERMISSION_DENIED', { id: user.id, name: user.displayName, role: userRole }, {
        groupId: group.id,
        success: false,
        reason: `Unauthorized command attempt: /${cmdName}`,
      });
      const err = `Permission denied: you do not have permission to execute /${cmdName}.`;
      const botMsg = sendBotResponse(group.id, err);
      res.json({ message: botMsg, isCommand: true });
      return;
    }
  }

  // Lock & Unlock
  if (cmdName === 'lock') {
    group.isLocked = true;
    db.save();
    const botMsg = sendBotResponse(group.id, `Chat has been locked by @${user.username}. Only staff members can post.`);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'unlock') {
    group.isLocked = false;
    db.save();
    const botMsg = sendBotResponse(group.id, `Chat has been unlocked by @${user.username}. Everyone can participate now.`);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  // Warn command: /warn @username [reason]
  if (cmdName === 'warn') {
    const targetMention = cmd.args[0];
    const reason = cmd.args.slice(1).join(' ') || 'Violating community guidelines';
    if (!targetMention || !targetMention.startsWith('@')) {
      const botMsg = sendBotResponse(group.id, `Usage: /warn @username [reason]`);
      res.json({ message: botMsg, isCommand: true });
      return;
    }

    const tUsername = targetMention.substring(1).toLowerCase();
    const targetUser = db.users.find((u) => u.username.toLowerCase() === tUsername);
    if (!targetUser) {
      const botMsg = sendBotResponse(group.id, `User @${tUsername} not found.`);
      res.json({ message: botMsg, isCommand: true });
      return;
    }

    targetUser.warningsCount += 1;
    const action = calculateNextWarningAction(targetUser.warningsCount);
    let actionDesc = 'Warning recorded';

    if (action === 'temp_mute_15m') {
      targetUser.isMuted = true;
      targetUser.muteExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      actionDesc = 'User automatically muted for 15 minutes (Warning 2)';
    } else if (action === 'temp_ban_24h') {
      targetUser.isBanned = true;
      targetUser.banExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      targetUser.banReason = `Warning threshold reached: ${reason}`;
      actionDesc = 'User automatically banned for 24 hours (Warning 3)';
    } else if (action === 'permanent_ban') {
      targetUser.isBanned = true;
      targetUser.banExpiresAt = null;
      targetUser.banReason = `Permanent ban: Repeated violations (${reason})`;
      actionDesc = 'User permanently banned (Warning 4+)';
    }

    db.save();

    db.addAuditLog('MODERATION', 'MEMBER_WARNED', { id: user.id, name: user.displayName, role: userRole }, {
      targetId: targetUser.id,
      targetName: targetUser.displayName,
      groupId: group.id,
      success: true,
      reason,
      details: { warningsCount: targetUser.warningsCount, action },
    });

    const reply = `Staff Moderation Action:\n• Member: @${targetUser.username}\n• Warnings: ${targetUser.warningsCount}\n• Reason: ${reason}\n• Action: ${actionDesc}`;
    const botMsg = sendBotResponse(group.id, reply);
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  // Mute / Unmute
  if (cmdName === 'mute') {
    const targetMention = cmd.args[0];
    const mins = parseInt(cmd.args[1] || '15', 10) || 15;
    if (!targetMention || !targetMention.startsWith('@')) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /mute @username [minutes]'), isCommand: true });
      return;
    }
    const targetUser = db.users.find((u) => u.username.toLowerCase() === targetMention.slice(1).toLowerCase());
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User ${targetMention} not found.`), isCommand: true });
      return;
    }
    targetUser.isMuted = true;
    targetUser.muteExpiresAt = new Date(Date.now() + mins * 60 * 1000).toISOString();
    db.save();
    db.addAuditLog('MODERATION', 'MEMBER_MUTED', { id: user.id, name: user.displayName, role: userRole }, {
      targetId: targetUser.id, targetName: targetUser.displayName, groupId: group.id, success: true, details: { mins },
    });
    res.json({ message: sendBotResponse(group.id, `@${targetUser.username} has been muted for ${mins} minutes.`), isCommand: true });
    return;
  }

  if (cmdName === 'unmute') {
    const targetMention = cmd.args[0];
    if (!targetMention || !targetMention.startsWith('@')) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /unmute @username'), isCommand: true });
      return;
    }
    const targetUser = db.users.find((u) => u.username.toLowerCase() === targetMention.slice(1).toLowerCase());
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User ${targetMention} not found.`), isCommand: true });
      return;
    }
    targetUser.isMuted = false;
    targetUser.muteExpiresAt = null;
    db.save();
    res.json({ message: sendBotResponse(group.id, `@${targetUser.username} has been unmuted.`), isCommand: true });
    return;
  }

  // Ban / Unban
  if (cmdName === 'ban' || cmdName === 'unban') {
    if (!hasPermission(userRole, 'admin')) {
      res.json({ message: sendBotResponse(group.id, `Permission denied: /${cmdName} requires Admin role.`), isCommand: true });
      return;
    }
    const targetMention = cmd.args[0];
    if (!targetMention || !targetMention.startsWith('@')) {
      res.json({ message: sendBotResponse(group.id, `Usage: /${cmdName} @username [reason]`), isCommand: true });
      return;
    }
    const targetUser = db.users.find((u) => u.username.toLowerCase() === targetMention.slice(1).toLowerCase());
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User ${targetMention} not found.`), isCommand: true });
      return;
    }
    if (cmdName === 'ban') {
      targetUser.isBanned = true;
      targetUser.banExpiresAt = null;
      targetUser.banReason = cmd.args.slice(1).join(' ') || 'Banned by administrator';
      db.save();
      res.json({ message: sendBotResponse(group.id, `@${targetUser.username} has been banned. Reason: ${targetUser.banReason}`), isCommand: true });
    } else {
      targetUser.isBanned = false;
      targetUser.banExpiresAt = null;
      targetUser.banReason = undefined;
      db.save();
      res.json({ message: sendBotResponse(group.id, `@${targetUser.username} has been unbanned.`), isCommand: true });
    }
    return;
  }

  // Promote / Demote
  if (cmdName === 'promote' || cmdName === 'demote') {
    if (!hasPermission(userRole, 'admin')) {
      res.json({ message: sendBotResponse(group.id, `Permission denied: /${cmdName} requires Admin role.`), isCommand: true });
      return;
    }
    const targetMention = cmd.args[0];
    if (!targetMention || !targetMention.startsWith('@')) {
      res.json({ message: sendBotResponse(group.id, `Usage: /${cmdName} @username`), isCommand: true });
      return;
    }
    const targetUser = db.users.find((u) => u.username.toLowerCase() === targetMention.slice(1).toLowerCase());
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User ${targetMention} not found.`), isCommand: true });
      return;
    }
    if (targetUser.role === 'owner' && user.role !== 'owner') {
      res.json({ message: sendBotResponse(group.id, 'Cannot modify the Platform Owner role.'), isCommand: true });
      return;
    }
    const newRole: UserRole = cmdName === 'promote' ? 'admin' : 'member';
    if (user.role === 'owner') {
      targetUser.role = newRole;
    }
    const gm = group.members.find((m) => m.userId === targetUser.id);
    if (gm) gm.role = newRole;
    db.save();
    res.json({ message: sendBotResponse(group.id, `@${targetUser.username} role updated to ${newRole.toUpperCase()} in ${group.name}.`), isCommand: true });
    return;
  }

  // Staff: /announce, /slowmode, /clearwarn
  if (cmdName === 'announce') {
    if (!hasPermission(userRole, 'moderator')) {
      res.json({ message: sendBotResponse(group.id, 'Permission denied: /announce requires Staff role.'), isCommand: true });
      return;
    }
    if (!cmd.rawArgs) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /announce <message>'), isCommand: true });
      return;
    }
    const botMsg = sendBotResponse(group.id, `ANNOUNCEMENT by @${user.username}:\n${cmd.rawArgs}`);
    group.pinnedMessageId = botMsg.id;
    botMsg.isPinned = true;
    db.save();
    res.json({ message: botMsg, isCommand: true });
    return;
  }

  if (cmdName === 'slowmode') {
    if (!hasPermission(userRole, 'admin')) {
      res.json({ message: sendBotResponse(group.id, 'Permission denied: /slowmode requires Admin role.'), isCommand: true });
      return;
    }
    const sec = Math.min(Math.max(parseInt(cmd.args[0] || '0', 10) || 0, 0), 300);
    group.slowModeSeconds = sec;
    db.save();
    res.json({ message: sendBotResponse(group.id, `Slow mode set to ${sec}s by @${user.username}.`), isCommand: true });
    return;
  }

  if (cmdName === 'clearwarn') {
    if (!hasPermission(userRole, 'admin')) {
      res.json({ message: sendBotResponse(group.id, 'Permission denied: /clearwarn requires Admin role.'), isCommand: true });
      return;
    }
    const targetMention = cmd.args[0];
    if (!targetMention || !targetMention.startsWith('@')) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /clearwarn @username'), isCommand: true });
      return;
    }
    const targetUser = db.users.find((u) => u.username.toLowerCase() === targetMention.slice(1).toLowerCase());
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User ${targetMention} not found.`), isCommand: true });
      return;
    }
    targetUser.warningsCount = 0;
    db.save();
    res.json({ message: sendBotResponse(group.id, `Warnings cleared for @${targetUser.username}.`), isCommand: true });
    return;
  }

  // Live Weather (/weather <city>) via Open-Meteo (free, no API key)
  if (cmdName === 'weather') {
    const city = cmd.rawArgs.trim();
    if (!city) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /weather <city>  (e.g. /weather Dhaka)'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`,
        { signal: AbortSignal.timeout(7000) }
      );
      const geoData = (await geoRes.json()) as { results?: Array<{ name: string; country?: string; latitude: number; longitude: number }> };
      const loc = geoData.results?.[0];
      if (!loc) {
        res.json({ message: sendBotResponse(group.id, `City "${city}" not found.`), commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code`,
        { signal: AbortSignal.timeout(7000) }
      );
      const wxData = (await wxRes.json()) as { current?: Record<string, number> };
      const cur = wxData.current;
      if (!cur) {
        res.json({ message: sendBotResponse(group.id, `Weather unavailable for ${loc.name}.`), commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
      const code = Number(cur.weather_code ?? 0);
      const cond =
        code === 0 ? 'Clear sky' :
        code <= 3 ? 'Partly cloudy' :
        code <= 48 ? 'Foggy' :
        code <= 67 ? 'Rain' :
        code <= 77 ? 'Snow' :
        code <= 82 ? 'Showers' : 'Thunderstorm';
      const reply =
        `🌦️ Weather in ${loc.name}${loc.country ? `, ${loc.country}` : ''}\n` +
        `• Condition: ${cond}\n` +
        `• Temperature: ${cur.temperature_2m}°C (Feels like ${cur.apparent_temperature}°C)\n` +
        `• Humidity: ${cur.relative_humidity_2m}%\n` +
        `• Wind: ${cur.wind_speed_10m} km/h`;
      res.json({ message: sendBotResponse(group.id, reply), commandMessage: _userCmdMsg, isCommand: true });
    } catch {
      res.json({ message: sendBotResponse(group.id, `Could not fetch weather for "${city}" right now.`), commandMessage: _userCmdMsg, isCommand: true });
    }
    return;
  }

  // Wikipedia Summary (/wiki <topic>) — auto-detects Bengali!
  if (cmdName === 'wiki') {
    const topic = cmd.rawArgs.trim();
    if (!topic) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /wiki <topic>  (e.g. /wiki Bangladesh)'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    try {
      const isBangla = /[\u0980-\u09FF]/.test(topic);
      const host = isBangla ? 'bn.wikipedia.org' : 'en.wikipedia.org';
      const wikiRes = await fetch(
        `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(topic.replace(/\s+/g, '_'))}`,
        { headers: { 'User-Agent': 'ChatHouseBot/1.0' }, signal: AbortSignal.timeout(7000) }
      );
      if (!wikiRes.ok) {
        res.json({ message: sendBotResponse(group.id, `No Wikipedia article found for "${topic}".`), commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
      const data = (await wikiRes.json()) as { title?: string; extract?: string; content_urls?: { desktop?: { page?: string } } };
      const summary = (data.extract || '').slice(0, 520);
      const pageUrl = data.content_urls?.desktop?.page || '';
      res.json({
        message: sendBotResponse(
          group.id,
          `📚 ${data.title || topic}\n\n${summary}${pageUrl ? `\n\nRead more: ${pageUrl}` : ''}`,
          { externalUrl: pageUrl || undefined }
        ),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
    } catch {
      res.json({ message: sendBotResponse(group.id, `Could not reach Wikipedia right now.`), commandMessage: _userCmdMsg, isCommand: true });
    }
    return;
  }

  // Dictionary Lookup (/define or /dict)
  if (cmdName === 'define' || cmdName === 'dict') {
    const word = cmd.args[0]?.trim();
    if (!word) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /define <word>'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    try {
      const dRes = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (!dRes.ok) {
        res.json({ message: sendBotResponse(group.id, `No definition found for "${word}".`), commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
      const arr = (await dRes.json()) as Array<{ word?: string; phonetic?: string; meanings?: Array<{ partOfSpeech?: string; definitions?: Array<{ definition?: string; example?: string }> }> }>;
      const entry = arr[0];
      const meaning = entry?.meanings?.[0];
      const def = meaning?.definitions?.[0];
      if (!def?.definition) {
        res.json({ message: sendBotResponse(group.id, `No definition found for "${word}".`), commandMessage: _userCmdMsg, isCommand: true });
        return;
      }
      res.json({
        message: sendBotResponse(
          group.id,
          `📖 ${entry.word || word}${entry.phonetic ? ` (${entry.phonetic})` : ''}\n` +
            `[${meaning?.partOfSpeech || 'word'}] ${def.definition}` +
            (def.example ? `\nExample: "${def.example}"` : '')
        ),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
    } catch {
      res.json({ message: sendBotResponse(group.id, `Dictionary service unavailable right now.`), commandMessage: _userCmdMsg, isCommand: true });
    }
    return;
  }

  // QR Code Generator (/qr <text or link>)
  if (cmdName === 'qr') {
    const text = cmd.rawArgs.trim();
    if (!text) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /qr <text or URL>'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    const safeText = text.slice(0, 400);
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(safeText)}`;
    const botMsg = sendBotResponse(group.id, `📱 QR Code for: ${safeText}`, {
      type: 'image',
      mediaUrl: qrUrl,
      mediaName: 'qr-code.png',
    });
    res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  // Live Random Joke (/joke)
  if (cmdName === 'joke') {
    try {
      const jRes = await fetch('https://official-joke-api.appspot.com/random_joke', {
        signal: AbortSignal.timeout(7000),
      });
      const joke = (await jRes.json()) as { setup?: string; punchline?: string };
      const text = joke.setup && joke.punchline
        ? `😂 ${joke.setup}\n\n${joke.punchline}`
        : 'Could not load a joke right now. Try again!';
      res.json({ message: sendBotResponse(group.id, text), commandMessage: _userCmdMsg, isCommand: true });
    } catch {
      res.json({ message: sendBotResponse(group.id, 'Joke service unavailable right now.'), commandMessage: _userCmdMsg, isCommand: true });
    }
    return;
  }

  // Server-side Reminder (/remind <minutes> <message>)
  if (cmdName === 'remind') {
    const mins = parseInt(cmd.args[0] || '', 10);
    const reminderText = cmd.args.slice(1).join(' ').trim();
    if (!Number.isFinite(mins) || mins < 1 || mins > 120 || !reminderText) {
      res.json({
        message: sendBotResponse(group.id, 'Usage: /remind <1-120 minutes> <message>  (e.g. /remind 5 Join meeting)'),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    setTimeout(() => {
      sendBotResponse(group.id, `⏰ Reminder for @${user.username}: ${reminderText}`);
    }, mins * 60 * 1000);
    res.json({
      message: sendBotResponse(group.id, `⏰ Reminder set for ${mins} minute(s): "${reminderText}"`),
      commandMessage: _userCmdMsg,
      isCommand: true,
    });
    return;
  }

  // Quick Inline Poll Creator (/poll Question? | Option 1 | Option 2)
  if (cmdName === 'poll') {
    if (!hasPermission(userRole, 'moderator')) {
      res.json({ message: sendBotResponse(group.id, 'Permission denied: /poll requires Staff role. Members can use /pollrequest.'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    const parts = cmd.rawArgs.split('|').map((p) => p.trim()).filter(Boolean);
    if (parts.length < 3) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /poll Question? | Option 1 | Option 2'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    const [question, ...rawOptions] = parts;
    const poll: Poll = {
      id: `poll_${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      creatorId: user.id,
      creatorName: user.displayName,
      question,
      options: rawOptions.slice(0, 6).map((txt, idx) => ({ id: `opt_${idx + 1}`, text: txt, votes: [] })),
      isMultiChoice: false,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      isClosed: false,
      totalVotes: 0,
      createdAt: new Date().toISOString(),
    };
    db.polls.push(poll);
    const botMsg = sendBotResponse(group.id, `📊 New Poll: ${question}`, { type: 'poll', pollId: poll.id });
    res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  // User Info Card (/userinfo or /whois)
  if (cmdName === 'userinfo' || cmdName === 'whois') {
    const rawTarget = cmd.args[0]?.replace(/^@/, '').toLowerCase();
    const targetUser = rawTarget
      ? db.users.find((u) => u.username.toLowerCase() === rawTarget)
      : user;
    if (!targetUser) {
      res.json({ message: sendBotResponse(group.id, `User @${rawTarget} not found.`), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    const gm = group.members.find((m) => m.userId === targetUser.id);
    const info =
      `🪪 Member Info: ${targetUser.displayName} (@${targetUser.username})\n` +
      `• Group Role: ${(gm?.role || targetUser.role).toUpperCase()}\n` +
      `• Points: ${targetUser.points} pts\n` +
      `• Messages: ${targetUser.messagesCount} · Posts: ${targetUser.postsCount}\n` +
      `• Warnings: ${targetUser.warningsCount}\n` +
      `• Status: ${targetUser.isBanned ? 'Banned' : targetUser.isMuted ? 'Muted' : targetUser.online ? 'Online' : 'Offline'}\n` +
      `• Joined: ${new Date(targetUser.createdAt).toLocaleDateString()}`;
    res.json({ message: sendBotResponse(group.id, info), commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  // Games: Rock Paper Scissors (/rps)
  if (cmdName === 'rps') {
    const choice = normalizeRpsChoice(cmd.args[0] || '');
    if (!choice) {
      res.json({
        message: sendBotResponse(group.id, '✊ Usage: /rps <rock | paper | scissors>  (বা /rps পাথর | কাগজ | কাঁচি)'),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    const choices = ['rock', 'paper', 'scissors'] as const;
    const emojiMap = { rock: '✊ Rock', paper: '✋ Paper', scissors: '✌️ Scissors' };
    const botChoice = choices[Math.floor(Math.random() * 3)];
    const result = resolveRpsResult(choice, botChoice);
    let outcome = '🤝 Draw!';
    if (result === 'win') {
      user.points += 10;
      db.save();
      outcome = `🏆 You WON! (+10 pts → ${user.points} pts)`;
    } else if (result === 'lose') {
      outcome = `😅 HouseBot wins! Try again.`;
    }
    res.json({
      message: sendBotResponse(group.id, `🎮 RPS Game (@${user.username})\nYou: ${emojiMap[choice]}\nBot: ${emojiMap[botChoice]}\n${outcome}`),
      commandMessage: _userCmdMsg,
      isCommand: true,
    });
    return;
  }

  // Games: Number Guessing (/guess [1-100])
  if (cmdName === 'guess') {
    const num = Number(cmd.args[0]);
    let game = activeGamesByGroup.get(group.id);
    if (!cmd.args[0] || !game || game.kind !== 'guess') {
      const secret = Math.floor(Math.random() * 100) + 1;
      game = { kind: 'guess', secret, attempts: 0, startedBy: user.username };
      activeGamesByGroup.set(group.id, game);
      if (!cmd.args[0]) {
        res.json({
          message: sendBotResponse(group.id, `🔢 Number Guess Started!\nI picked a number between 1 and 100.\nType /guess <number> to play! Winner gets +15 pts.`),
          commandMessage: _userCmdMsg,
          isCommand: true,
        });
        return;
      }
    }
    if (!Number.isFinite(num) || num < 1 || num > 100) {
      res.json({
        message: sendBotResponse(group.id, `Please enter a number between 1 and 100 (e.g. /guess 42).`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    game.attempts += 1;
    if (Math.floor(num) === game.secret) {
      activeGamesByGroup.delete(group.id);
      user.points += 15;
      db.save();
      res.json({
        message: sendBotResponse(group.id, `🎉 BOOM! @${user.username} guessed ${game.secret} in ${game.attempts} tries! (+15 pts → ${user.points} pts)`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    const hint = num < game.secret ? '⬆️ Higher!' : '⬇️ Lower!';
    res.json({
      message: sendBotResponse(group.id, `🔢 Guess #${game.attempts} (${Math.floor(num)}): ${hint}`),
      commandMessage: _userCmdMsg,
      isCommand: true,
    });
    return;
  }

  // Games: Live Trivia Quiz (/trivia)
  if (cmdName === 'trivia') {
    try {
      const resp = await fetch('https://opentdb.com/api.php?amount=1&type=multiple', { signal: AbortSignal.timeout(6000) });
      const data = await resp.json() as { results?: Array<Record<string, any>> };
      const item = data.results?.[0];
      if (!item) throw new Error('No trivia item');
      const question = decodeHtmlEntities(item.question);
      const correct = decodeHtmlEntities(item.correct_answer);
      const wrongs = (item.incorrect_answers || []).map((w: string) => decodeHtmlEntities(w));
      const options = [correct, ...wrongs].sort(() => Math.random() - 0.5);
      const correctIndex = options.indexOf(correct);
      activeGamesByGroup.set(group.id, { kind: 'trivia', question, options, correctIndex, correctText: correct });
      const labels = ['A', 'B', 'C', 'D'];
      const formatted = options.map((o, i) => `${labels[i]}. ${o}`).join('\n');
      res.json({
        message: sendBotResponse(group.id, `🧠 Live Trivia (${decodeHtmlEntities(item.category)})\n\n${question}\n\n${formatted}\n\nReply with /answer A | B | C | D (+20 pts)`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    } catch {
      res.json({
        message: sendBotResponse(group.id, 'Could not load trivia right now. Try /word or /rps!'),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
  }

  // Games: Word Scramble (/word or /scramble)
  if (cmdName === 'word' || cmdName === 'scramble') {
    const pick = SCRAMBLE_WORDS[Math.floor(Math.random() * SCRAMBLE_WORDS.length)];
    const scrambled = scrambleWord(pick.word);
    activeGamesByGroup.set(group.id, { kind: 'word', word: pick.word, scrambled, hint: pick.hint });
    res.json({
      message: sendBotResponse(group.id, `🔤 Word Scramble Game!\nUnscramble: **${scrambled}**\n💡 Hint: ${pick.hint}\n\nType /answer <word> to win +15 pts!`),
      commandMessage: _userCmdMsg,
      isCommand: true,
    });
    return;
  }

  // Games: Answer active trivia or word scramble (/answer)
  if (cmdName === 'answer') {
    const ans = cmd.rawArgs.trim();
    const game = activeGamesByGroup.get(group.id);
    if (!game || (game.kind !== 'trivia' && game.kind !== 'word')) {
      res.json({
        message: sendBotResponse(group.id, 'No active quiz or word game. Start one with /trivia or /word!'),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    if (!ans) {
      res.json({ message: sendBotResponse(group.id, 'Usage: /answer <A/B/C/D or word>'), commandMessage: _userCmdMsg, isCommand: true });
      return;
    }
    if (game.kind === 'trivia') {
      const labels = ['A', 'B', 'C', 'D'];
      const idx = labels.indexOf(ans.toUpperCase());
      const isRight = idx === game.correctIndex || ans.toLowerCase() === game.correctText.toLowerCase();
      if (isRight) {
        activeGamesByGroup.delete(group.id);
        user.points += 20;
        db.save();
        res.json({
          message: sendBotResponse(group.id, `🎉 Correct, @${user.username}! Answer: **${game.correctText}** (+20 pts → ${user.points} pts)`),
          commandMessage: _userCmdMsg,
          isCommand: true,
        });
        return;
      }
      res.json({
        message: sendBotResponse(group.id, `❌ Nope! Keep trying @${user.username}.`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
    if (game.kind === 'word') {
      if (ans.toUpperCase() === game.word.toUpperCase()) {
        activeGamesByGroup.delete(group.id);
        user.points += 15;
        db.save();
        res.json({
          message: sendBotResponse(group.id, `🎉 Correct, @${user.username}! The word was **${game.word}** (+15 pts → ${user.points} pts)`),
          commandMessage: _userCmdMsg,
          isCommand: true,
        });
        return;
      }
      res.json({
        message: sendBotResponse(group.id, `❌ Not "${ans}". Hint: ${game.hint}`),
        commandMessage: _userCmdMsg,
        isCommand: true,
      });
      return;
    }
  }

  // Games: Slots (/slots)
  if (cmdName === 'slots') {
    const syms = ['🍒', '🍋', '🍉', '⭐', '💎', '7️⃣'];
    const a = syms[Math.floor(Math.random() * syms.length)];
    const b = syms[Math.floor(Math.random() * syms.length)];
    const c = syms[Math.floor(Math.random() * syms.length)];
    let msg = `🎰 [ ${a} | ${b} | ${c} ]\n`;
    if (a === b && b === c) {
      user.points += 25;
      db.save();
      msg += `🔥 JACKPOT @${user.username}! +25 pts (Total: ${user.points})`;
    } else if (a === b || b === c || a === c) {
      user.points += 5;
      db.save();
      msg += `✨ Nice pair @${user.username}! +5 pts (Total: ${user.points})`;
    } else {
      msg += `Better luck next spin @${user.username}!`;
    }
    res.json({ message: sendBotResponse(group.id, msg), commandMessage: _userCmdMsg, isCommand: true });
    return;
  }

  // Games: Magic 8-Ball (/8ball)
  if (cmdName === '8ball') {
    const answers = [
      'Yes, definitely!',
      'It is certain.',
      'Ask again later.',
      'Most likely yes!',
      'Cannot predict now.',
      'My sources say no.',
      'Very likely!',
      'Don\'t count on it.',
    ];
    const pick = answers[Math.floor(Math.random() * answers.length)];
    res.json({
      message: sendBotResponse(group.id, `🎱 Magic 8-Ball: ${pick}`),
      commandMessage: _userCmdMsg,
      isCommand: true,
    });
    return;
  }

  // Command not recognized
  const unknown = `Unknown command /${cmdName}. Type /menu to view all commands.`;
  const botMsg = sendBotResponse(group.id, unknown);
  res.json({ message: botMsg, commandMessage: _userCmdMsg, isCommand: true });
}

function sendBotResponse(groupId: string, content: string, extras?: Partial<Message>): Message {
  const botMsg: Message = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    groupId,
    senderId: db.botProfile.id,
    senderName: db.botProfile.name,
    senderUsername: db.botProfile.username,
    senderAvatar: db.botProfile.avatarUrl,
    senderRole: 'bot',
    type: extras?.type || 'system',
    content,
    reactions: [],
    createdAt: new Date().toISOString(),
    ...extras,
  };
  db.messages.push(botMsg);
  db.save();
  broadcastChatEvent('group_message', { groupId: botMsg.groupId, message: botMsg });
  return botMsg;
}

// Edit Message
apiRouter.put('/messages/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { content } = req.body;

  const msg = db.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  if (msg.senderId !== user.id) {
    res.status(403).json({ error: 'You can only edit your own messages.' });
    return;
  }

  msg.content = content;
  msg.isEdited = true;
  msg.updatedAt = new Date().toISOString();
  db.save();
  broadcastChatEvent('group_message_update', { groupId: msg.groupId, message: msg });

  db.addAuditLog('MESSAGE', 'MESSAGE_EDITED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: msg.groupId,
    success: true,
    details: { messageId: msg.id },
  });

  res.json({ message: msg });
});

// Delete for me
apiRouter.delete('/messages/:id/for-me', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const msg = db.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  if (!msg.deletedForUserIds) msg.deletedForUserIds = [];
  if (!msg.deletedForUserIds.includes(user.id)) {
    msg.deletedForUserIds.push(user.id);
    db.save();
  }

  res.json({ success: true });
});

// Delete for everyone
apiRouter.delete('/messages/:id/for-everyone', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const msg = db.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  const group = db.groups.find((g) => g.id === msg.groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const isStaff = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin' || member.role === 'moderator'));

  if (msg.senderId !== user.id && !isStaff) {
    res.status(403).json({ error: 'You do not have permission to delete this message for everyone.' });
    return;
  }

  msg.deletedForEveryone = true;
  msg.mediaUrl = undefined;
  msg.mediaName = undefined;
  if (group && group.pinnedMessageId === msg.id) {
    group.pinnedMessageId = null;
    msg.isPinned = false;
  }
  db.save();
  broadcastChatEvent('group_message_update', {
    groupId: msg.groupId,
    message: { ...msg, content: 'This message was deleted.', mediaUrl: undefined, mediaName: undefined, youtubeVideoId: undefined },
  });

  db.addAuditLog('MESSAGE', 'DELETE_FOR_EVERYONE', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: msg.groupId,
    success: true,
    details: { messageId: msg.id, originalSender: msg.senderUsername },
  });

  res.json({ success: true, messageId: msg.id });
});

// Direct Reject & Delete message (Staff / Group Owner / Platform Owner)
apiRouter.post('/messages/:id/reject', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { reason, warn } = req.body as { reason?: string; warn?: boolean };

  const msg = db.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  const group = db.groups.find((g) => g.id === msg.groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const isStaff =
    user.role === 'owner' ||
    group?.ownerId === user.id ||
    Boolean(member && ['owner', 'admin', 'moderator'].includes(member.role));

  if (!isStaff) {
    res.status(403).json({ error: 'Only group staff or platform owner can reject messages.' });
    return;
  }

  msg.deletedForEveryone = true;
  msg.isRejected = true;
  msg.rejectedBy = user.displayName;
  msg.rejectedReason = reason?.trim() || 'Rejected by moderation';
  msg.mediaUrl = undefined;
  msg.mediaName = undefined;
  msg.mediaThumb = undefined;
  msg.externalUrl = undefined;

  // Resolve any pending reports referencing this message
  db.reports.forEach((rep) => {
    if (rep.messageId === msg.id && rep.status === 'pending') {
      rep.status = 'deleted';
      rep.resolvedBy = user.displayName;
      rep.resolvedAt = new Date().toISOString();
    }
  });

  if (warn && msg.senderId !== user.id) {
    const sender = db.users.find((u) => u.id === msg.senderId);
    if (sender && sender.role !== 'owner' && sender.role !== 'bot') {
      sender.warningsCount += 1;
      db.addNotification(
        sender.id,
        'Message Rejected & Warning',
        `Your message in "${group?.name || 'group'}" was rejected and deleted by @${user.username}.`,
        'warning'
      );
    }
  } else if (msg.senderId !== user.id && msg.senderRole !== 'bot') {
    db.addNotification(
      msg.senderId,
      'Message Rejected',
      `Your message in "${group?.name || 'group'}" was rejected and removed by moderation.`,
      'warning'
    );
  }

  if (group && group.pinnedMessageId === msg.id) {
    group.pinnedMessageId = null;
    msg.isPinned = false;
  }
  db.save();
  broadcastChatEvent('group_message_update', {
    groupId: msg.groupId,
    message: {
      ...msg,
      content: 'This message was rejected and removed by moderation.',
      mediaUrl: undefined,
      mediaName: undefined,
      mediaThumb: undefined,
      youtubeVideoId: undefined,
    },
  });
  db.addAuditLog('MODERATION', 'MESSAGE_REJECTED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: msg.groupId,
    targetId: msg.senderId,
    targetName: msg.senderName,
    success: true,
    details: { messageId: msg.id, warn: Boolean(warn), reason: msg.rejectedReason },
  });

  res.json({ success: true, message: msg });
});

// React to message
apiRouter.post('/messages/:id/react', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { emoji } = req.body;
  if (!emoji) {
    res.status(400).json({ error: 'Emoji is required.' });
    return;
  }

  const msg = db.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  let reactionGroup = msg.reactions.find((r) => r.emoji === emoji);
  if (!reactionGroup) {
    reactionGroup = { emoji, userIds: [] };
    msg.reactions.push(reactionGroup);
  }

  const userIdx = reactionGroup.userIds.indexOf(user.id);
  if (userIdx !== -1) {
    // Toggle off
    reactionGroup.userIds.splice(userIdx, 1);
    if (reactionGroup.userIds.length === 0) {
      msg.reactions = msg.reactions.filter((r) => r.emoji !== emoji);
    }
  } else {
    // Add reaction
    reactionGroup.userIds.push(user.id);
  }

  db.save();
  broadcastChatEvent('group_message_update', { groupId: msg.groupId, message: msg });
  res.json({ reactions: msg.reactions });
});

/* =========================================================================
   4. POLLS & POLL REQUESTS
   ========================================================================= */

apiRouter.get('/polls/requests', requireAuth, (req: Request, res: Response) => {
  res.json({ requests: db.pollRequests });
});

apiRouter.post('/polls/requests', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { groupId, question, options, isMultiChoice, durationMinutes } = req.body;

  if (!groupId || !question || !Array.isArray(options) || options.length < 2) {
    res.status(400).json({ error: 'Question and at least 2 options are required.' });
    return;
  }

  const group = db.groups.find((g) => g.id === groupId);
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return;
  }

  const newReq: PollRequest = {
    id: `preq_${crypto.randomUUID().slice(0, 8)}`,
    groupId,
    groupName: group.name,
    requesterId: user.id,
    requesterName: user.displayName,
    question: question.trim(),
    options: options.map((o: string) => o.trim()).filter(Boolean),
    isMultiChoice: Boolean(isMultiChoice),
    durationMinutes: Number(durationMinutes) || 60,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  db.pollRequests.push(newReq);
  db.save();

  db.addAuditLog('MODERATION', 'POLL_REQUEST_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId,
    success: true,
    details: { question: newReq.question },
  });

  res.json({ request: newReq });
});

apiRouter.post('/polls/requests/:id/review', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { status } = req.body; // 'approved' | 'rejected'

  const pollReq = db.pollRequests.find((r) => r.id === id);
  if (!pollReq) {
    res.status(404).json({ error: 'Poll request not found.' });
    return;
  }

  const group = db.groups.find((g) => g.id === pollReq.groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const isStaff = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin'));

  if (!isStaff) {
    res.status(403).json({ error: 'Admin permission required to review poll requests.' });
    return;
  }

  pollReq.status = status;
  pollReq.reviewedBy = user.displayName;
  pollReq.reviewedAt = new Date().toISOString();

  if (status === 'approved') {
    pollReq.approvalToken = `poll_tok_${crypto.randomBytes(16).toString('hex')}`;
    db.addNotification(
      pollReq.requesterId,
      'Poll Request Approved!',
      `Your poll request for "${pollReq.question}" in ${pollReq.groupName} was approved. You can now launch it!`,
      'poll'
    );
  }

  db.save();

  db.addAuditLog('MODERATION', `POLL_REQUEST_${status.toUpperCase()}`, { id: user.id, name: user.displayName, role: user.role }, {
    groupId: pollReq.groupId,
    success: true,
    details: { requestId: id, status },
  });

  res.json({ request: pollReq });
});

// Launch approved poll (consumes approval token so it cannot be reused)
apiRouter.post('/polls', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { approvalToken, groupId, question, options, isMultiChoice, durationMinutes } = req.body;

  let authorized = false;
  let targetGroupId = groupId;
  let targetQuestion = question;
  let targetOptions: string[] = options;
  let multi = Boolean(isMultiChoice);
  let duration = Number(durationMinutes) || 60;

  // Check if user is staff (staff can create polls directly)
  const group = db.groups.find((g) => g.id === groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const isStaff = user.role === 'owner' || (member && (member.role === 'owner' || member.role === 'admin'));

  if (isStaff) {
    authorized = true;
  } else {
    // Validate token
    const pollReq = db.pollRequests.find(
      (r) => r.approvalToken === approvalToken && r.status === 'approved' && r.requesterId === user.id
    );
    if (!pollReq) {
      res.status(403).json({ error: 'Valid one-time approval token required to create a poll.' });
      return;
    }

    authorized = true;
    targetGroupId = pollReq.groupId;
    targetQuestion = pollReq.question;
    targetOptions = pollReq.options;
    multi = pollReq.isMultiChoice;
    duration = pollReq.durationMinutes;

    // Burn approval token!
    pollReq.status = 'used';
    pollReq.approvalToken = undefined;
  }

  const pollId = `poll_${crypto.randomUUID().slice(0, 8)}`;
  const expiresAt = new Date(Date.now() + duration * 60 * 1000).toISOString();

  const newPoll: Poll = {
    id: pollId,
    groupId: targetGroupId,
    creatorId: user.id,
    creatorName: user.displayName,
    question: targetQuestion,
    options: targetOptions.map((optText, index) => ({
      id: `opt_${index + 1}`,
      text: optText,
      votes: [],
    })),
    isMultiChoice: multi,
    expiresAt,
    isClosed: false,
    totalVotes: 0,
    createdAt: new Date().toISOString(),
  };

  db.polls.push(newPoll);

  // Send message in group for this poll
  const pollMsg: Message = {
    id: `msg_${crypto.randomUUID().slice(0, 8)}`,
    groupId: targetGroupId,
    senderId: user.id,
    senderName: user.displayName,
    senderUsername: user.username,
    senderAvatar: user.avatarUrl,
    senderRole: member ? member.role : user.role,
    type: 'poll',
    content: `📊 New Poll: ${targetQuestion}`,
    pollId: newPoll.id,
    reactions: [],
    createdAt: new Date().toISOString(),
  };
  db.messages.push(pollMsg);

  db.save();

  db.addAuditLog('MESSAGE', 'POLL_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: targetGroupId,
    success: true,
    details: { pollId: newPoll.id, question: targetQuestion },
  });

  res.json({ poll: newPoll, message: pollMsg });
});

apiRouter.get('/polls/:id', (req: Request, res: Response) => {
  const poll = db.polls.find((p) => p.id === req.params.id);
  if (!poll) {
    res.status(404).json({ error: 'Poll not found' });
    return;
  }

  // Check expiration
  if (!poll.isClosed && new Date(poll.expiresAt) < new Date()) {
    poll.isClosed = true;
    db.save();
  }

  res.json({ poll });
});

apiRouter.post('/polls/:id/vote', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { optionId } = req.body;

  const poll = db.polls.find((p) => p.id === id);
  if (!poll) {
    res.status(404).json({ error: 'Poll not found.' });
    return;
  }

  if (poll.isClosed || new Date(poll.expiresAt) < new Date()) {
    poll.isClosed = true;
    db.save();
    res.status(400).json({ error: 'This poll is already closed.' });
    return;
  }

  // Prevent duplicate voting unless multiChoice
  if (!poll.isMultiChoice) {
    const hasVoted = poll.options.some((o) => o.votes.includes(user.id));
    if (hasVoted) {
      res.status(400).json({ error: 'You have already voted in this poll.' });
      return;
    }
  }

  const opt = poll.options.find((o) => o.id === optionId);
  if (!opt) {
    res.status(404).json({ error: 'Option not found.' });
    return;
  }

  if (opt.votes.includes(user.id)) {
    // Unvote
    opt.votes = opt.votes.filter((uid) => uid !== user.id);
  } else {
    opt.votes.push(user.id);
    user.points += calculatePoints('poll_vote', db.settings.pointsConfig);
  }

  poll.totalVotes = poll.options.reduce((sum, o) => sum + o.votes.length, 0);
  db.save();

  res.json({ poll });
});

/* =========================================================================
   5. SOCIAL FEED & SELFIE POSTS
   ========================================================================= */

apiRouter.get('/posts', (req: Request, res: Response) => {
  res.json({ posts: db.posts });
});

apiRouter.delete('/posts/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const idx = db.posts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }
  const post = db.posts[idx];
  const isStaff = user.role === 'owner' || user.role === 'admin' || user.role === 'moderator';
  if (post.authorId !== user.id && !isStaff) {
    res.status(403).json({ error: 'You can only delete your own posts.' });
    return;
  }
  db.posts.splice(idx, 1);
  db.save();
  db.addAuditLog('MESSAGE', 'POST_DELETED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { postId: post.id },
  });
  res.json({ success: true });
});

apiRouter.post('/posts', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { content, mediaType, mediaUrl, tags } = req.body;

  if (!content && !mediaUrl) {
    res.status(400).json({ error: 'Post must contain text content or an image/video.' });
    return;
  }

  const newPost = {
    id: `post_${crypto.randomUUID().slice(0, 8)}`,
    authorId: user.id,
    authorName: user.displayName,
    authorUsername: user.username,
    authorAvatar: user.avatarUrl,
    authorRole: user.role,
    content: content || '',
    mediaType: mediaType || (mediaUrl ? 'image' : undefined),
    mediaUrl: mediaUrl ? externalizeDataUrl(mediaUrl, mediaType || 'post') : undefined,
    tags: Array.isArray(tags) ? tags : [],
    likes: [],
    bookmarks: [],
    commentsCount: 0,
    createdAt: new Date().toISOString(),
  };

  db.posts.unshift(newPost);
  user.postsCount += 1;
  user.points += calculatePoints('post', db.settings.pointsConfig);
  db.save();

  db.addAuditLog('MESSAGE', 'POST_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { postId: newPost.id, mediaType: newPost.mediaType },
  });

  res.json({ post: newPost });
});

apiRouter.post('/posts/:id/like', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;

  const post = db.posts.find((p) => p.id === id);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  const author = db.users.find((u) => u.id === post.authorId);
  const idx = post.likes.indexOf(user.id);

  if (idx !== -1) {
    // Unlike
    post.likes.splice(idx, 1);
    if (author && author.id !== user.id) {
      author.likesReceivedCount = Math.max(0, author.likesReceivedCount - 1);
      author.points = Math.max(0, author.points - calculatePoints('like', db.settings.pointsConfig));
    }
  } else {
    // Like
    post.likes.push(user.id);
    if (author && author.id !== user.id) {
      author.likesReceivedCount += 1;
      author.points += calculatePoints('like', db.settings.pointsConfig);
      db.addNotification(
        author.id,
        'Post Liked',
        `@${user.username} liked your post!`,
        'like',
        `/social?post=${post.id}`
      );
    }
  }

  db.save();
  res.json({ likes: post.likes, post });
});

apiRouter.post('/posts/:id/bookmark', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;

  const post = db.posts.find((p) => p.id === id);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  const idx = post.bookmarks.indexOf(user.id);
  if (idx !== -1) {
    post.bookmarks.splice(idx, 1);
  } else {
    post.bookmarks.push(user.id);
  }

  db.save();
  res.json({ bookmarks: post.bookmarks });
});

apiRouter.get('/posts/:id/comments', (req: Request, res: Response) => {
  const comments = db.comments.filter((c) => c.postId === req.params.id);
  res.json({ comments });
});

apiRouter.post('/posts/:id/comments', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { content } = req.body;
  if (!content || !content.trim()) {
    res.status(400).json({ error: 'Comment content is required.' });
    return;
  }

  const post = db.posts.find((p) => p.id === req.params.id);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  const comment = {
    id: `cmt_${crypto.randomUUID().slice(0, 8)}`,
    postId: post.id,
    authorId: user.id,
    authorName: user.displayName,
    authorUsername: user.username,
    authorAvatar: user.avatarUrl,
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };

  db.comments.push(comment);
  post.commentsCount += 1;

  if (post.authorId !== user.id) {
    db.addNotification(
      post.authorId,
      'New Comment',
      `@${user.username} commented on your post: "${comment.content.slice(0, 40)}..."`,
      'reply',
      `/social?post=${post.id}`
    );
  }

  db.save();
  res.json({ comment });
});

/* =========================================================================
   6. REAL LEADERBOARD (STRICTLY FROM ACTUAL DB DATA)
   ========================================================================= */

apiRouter.get('/leaderboard', (req: Request, res: Response) => {
  // Exclude bots from user leaderboard
  const realUsers = db.users.filter((u) => u.role !== 'bot');

  const ranked = realUsers
    .map((u) => {
      const { passwordHash: _, ...safe } = u;
      return safe;
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.messagesCount !== a.messagesCount) return b.messagesCount - a.messagesCount;
      return b.likesReceivedCount - a.likesReceivedCount;
    });

  res.json({
    leaderboard: ranked,
    totalMembers: realUsers.length,
    hasActivity: ranked.some((u) => u.points > 0 || u.messagesCount > 0),
  });
});

/* =========================================================================
   7. ADMIN PANEL & MODERATION
   ========================================================================= */

apiRouter.post('/moderation/warn', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId, reason, groupId } = req.body;

  if (user.role !== 'owner' && user.role !== 'admin' && user.role !== 'moderator') {
    res.status(403).json({ error: 'Staff permission required.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'Target user not found.' });
    return;
  }

  target.warningsCount += 1;
  const autoAction = calculateNextWarningAction(target.warningsCount);
  let actionTaken = 'Recorded Warning';

  if (autoAction === 'temp_mute_15m') {
    target.isMuted = true;
    target.muteExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    actionTaken = 'Muted for 15 minutes';
  } else if (autoAction === 'temp_ban_24h') {
    target.isBanned = true;
    target.banExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    target.banReason = `Warning threshold: ${reason || 'Violation of rules'}`;
    actionTaken = 'Banned for 24 hours';
  } else if (autoAction === 'permanent_ban') {
    target.isBanned = true;
    target.banExpiresAt = null;
    target.banReason = `Permanent ban: Excessive warnings`;
    actionTaken = 'Permanently banned';
  }

  db.addNotification(
    target.id,
    'Warning Issued',
    `You received a warning: "${reason || 'Rule violation'}". Warning count: ${target.warningsCount}. ${actionTaken}`,
    'warning'
  );

  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_WARNED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    groupId,
    success: true,
    reason,
    details: { warningsCount: target.warningsCount, actionTaken },
  });

  res.json({ target, actionTaken });
});

apiRouter.post('/moderation/mute', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId, durationMinutes, reason } = req.body;

  if (user.role !== 'owner' && user.role !== 'admin' && user.role !== 'moderator') {
    res.status(403).json({ error: 'Staff permission required.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  target.isMuted = true;
  if (durationMinutes) {
    target.muteExpiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
  } else {
    target.muteExpiresAt = null;
  }
  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_MUTED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    success: true,
    reason,
    details: { durationMinutes },
  });

  res.json({ target });
});

apiRouter.post('/moderation/unmute', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId } = req.body;

  if (user.role !== 'owner' && user.role !== 'admin' && user.role !== 'moderator') {
    res.status(403).json({ error: 'Staff permission required.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  target.isMuted = false;
  target.muteExpiresAt = null;
  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_UNMUTED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    success: true,
  });

  res.json({ target });
});

apiRouter.post('/moderation/ban', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId, durationHours, reason } = req.body;

  if (user.role !== 'owner') {
    res.status(403).json({ error: 'Global platform bans are reserved for the Platform Owner.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (target.role === 'owner') {
    res.status(403).json({ error: 'The Platform Owner cannot be banned.' });
    return;
  }

  target.isBanned = true;
  target.banReason = reason || 'Violation of community policies';
  if (durationHours) {
    target.banExpiresAt = new Date(Date.now() + durationHours * 3600 * 1000).toISOString();
  } else {
    target.banExpiresAt = null; // permanent
  }
  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_BANNED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    success: true,
    reason,
    details: { durationHours },
  });

  res.json({ target });
});

apiRouter.post('/moderation/unban', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId } = req.body;

  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin permission required.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  target.isBanned = false;
  target.banExpiresAt = null;
  target.banReason = undefined;
  db.save();

  db.addAuditLog('MODERATION', 'MEMBER_UNBANNED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    success: true,
  });

  res.json({ target });
});

apiRouter.post('/moderation/role', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { targetUserId, newRole, groupId } = req.body;

  if (!groupId && user.role !== 'owner') {
    res.status(403).json({ error: 'Only the Platform Owner can change global app roles.' });
    return;
  }
  if (newRole === 'owner') {
    res.status(403).json({ error: 'Cannot assign Owner role.' });
    return;
  }

  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (target.role === 'owner') {
    res.status(403).json({ error: 'The Platform Owner role cannot be changed.' });
    return;
  }

  if (groupId) {
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    const actorMember = group.members.find((gm) => gm.userId === user.id);
    if (user.role !== 'owner' && group.ownerId !== user.id && actorMember?.role !== 'admin') {
      res.status(403).json({ error: 'Only this group owner/admin or platform owner can assign roles.' });
      return;
    }
    const m = group.members.find((member) => member.userId === targetUserId);
    if (m) m.role = newRole;
  } else {
    target.role = newRole;
  }

  db.addNotification(
    target.id,
    'Role Updated',
    `Your role in Chat House was updated to ${newRole.toUpperCase()} by @${user.username}`,
    'admin'
  );

  db.save();

  db.addAuditLog('MODERATION', 'ROLE_CHANGED', { id: user.id, name: user.displayName, role: user.role }, {
    targetId: target.id,
    targetName: target.displayName,
    success: true,
    details: { newRole },
  });

  res.json({ target });
});

/* =========================================================================
   8. BOT STUDIO, CUSTOM COMMANDS & BOT-TO-BOT COMMUNICATION
   ========================================================================= */

apiRouter.get('/bots/profile', (req: Request, res: Response) => {
  res.json({ bot: db.botProfile });
});

apiRouter.put('/bots/profile', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin only' });
    return;
  }

  const { name, description, avatarUrl, coverUrl, welcomeMessage, themeColor, enabled, autoReplyEnabled, autoReplyRules } = req.body;
  if (typeof name === 'string' && name.trim()) db.botProfile.name = name.trim();
  if (typeof description === 'string') db.botProfile.description = description.trim();
  if (typeof avatarUrl === 'string') db.botProfile.avatarUrl = externalizeDataUrl(avatarUrl, 'bot');
  if (typeof coverUrl === 'string') db.botProfile.coverUrl = externalizeDataUrl(coverUrl, 'botcover');
  if (typeof welcomeMessage === 'string') db.botProfile.welcomeMessage = welcomeMessage.trim();
  if (typeof themeColor === 'string' && themeColor.trim()) db.botProfile.themeColor = themeColor.trim();
  if (typeof enabled === 'boolean') db.botProfile.enabled = enabled;
  if (typeof autoReplyEnabled === 'boolean') db.botProfile.autoReplyEnabled = autoReplyEnabled;
  if (Array.isArray(autoReplyRules)) {
    db.botProfile.autoReplyRules = autoReplyRules
      .filter((r) => r && typeof r.trigger === 'string' && typeof r.response === 'string' && r.trigger.trim() && r.response.trim())
      .map((r) => ({
        id: typeof r.id === 'string' && r.id ? r.id : `ar_${crypto.randomUUID().slice(0, 6)}`,
        trigger: r.trigger.trim().slice(0, 80),
        response: r.response.trim().slice(0, 500),
        enabled: r.enabled !== false,
      }));
  }

  // Keep existing bot message metadata synced with the updated profile
  for (const m of db.messages) {
    if (m.senderId === db.botProfile.id || m.senderRole === 'bot') {
      m.senderName = db.botProfile.name;
      m.senderAvatar = db.botProfile.avatarUrl;
    }
  }

  db.save();

  db.addAuditLog('BOT', 'BOT_PROFILE_UPDATED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { name: db.botProfile.name, dpUpdated: typeof avatarUrl === 'string', coverUpdated: typeof coverUrl === 'string' },
  });

  res.json({ bot: db.botProfile });
});

apiRouter.get('/bots/commands', (req: Request, res: Response) => {
  res.json({ commands: db.customCommands });
});

apiRouter.post('/bots/commands', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin permission required to build custom commands.' });
    return;
  }

  const {
    command,
    alias,
    description,
    usageExample,
    permission = 'everyone',
    responseType = 'text',
    responseTemplate,
    rateLimitSeconds = 5,
  } = req.body;

  if (!command || !command.startsWith('/') || !responseTemplate) {
    res.status(400).json({ error: 'Command name (starting with /) and response template are required.' });
    return;
  }

  const cleanCmd = command.toLowerCase().trim();
  const existing = db.customCommands.find((c) => c.command.toLowerCase() === cleanCmd);
  if (existing) {
    res.status(400).json({ error: `Command ${cleanCmd} already exists.` });
    return;
  }

  const newCmd = {
    id: `cmd_${crypto.randomUUID().slice(0, 8)}`,
    command: cleanCmd,
    alias: alias ? alias.toLowerCase().trim() : undefined,
    description: description || 'Custom bot response',
    usageExample: usageExample || cleanCmd,
    permission,
    responseType,
    responseTemplate,
    rateLimitSeconds: Number(rateLimitSeconds) || 5,
    enabled: true,
    executionCount: 0,
    createdAt: new Date().toISOString(),
  };

  db.customCommands.push(newCmd);
  db.save();

  db.addAuditLog('BOT', 'COMMAND_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { command: cleanCmd, permission },
  });

  res.json({ command: newCmd });
});

apiRouter.put('/bots/commands/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin only.' });
    return;
  }

  const cmd = db.customCommands.find((c) => c.id === req.params.id);
  if (!cmd) {
    res.status(404).json({ error: 'Command not found.' });
    return;
  }

  const { description, usageExample, permission, responseTemplate, enabled } = req.body;
  if (description) cmd.description = description;
  if (usageExample) cmd.usageExample = usageExample;
  if (permission) cmd.permission = permission;
  if (responseTemplate) cmd.responseTemplate = responseTemplate;
  if (typeof enabled === 'boolean') cmd.enabled = enabled;

  db.save();
  res.json({ command: cmd });
});

apiRouter.delete('/bots/commands/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin only.' });
    return;
  }

  const idx = db.customCommands.findIndex((c) => c.id === req.params.id);
  if (idx !== -1) {
    const deleted = db.customCommands.splice(idx, 1)[0];
    db.save();
    db.addAuditLog('BOT', 'COMMAND_DELETED', { id: user.id, name: user.displayName, role: user.role }, {
      success: true,
      details: { command: deleted.command },
    });
  }

  res.json({ success: true });
});

// Bot-to-Bot Event Dispatcher with Loop Prevention
apiRouter.post('/bots/event', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { sourceBotId, targetBotId, eventType, data, depth = 0, visitedBotIds = [] } = req.body;

  const loopCheck = preventBotLoop(depth, visitedBotIds, targetBotId, 3);
  if (!loopCheck.canProceed) {
    db.addAuditLog('BOT', 'BOT_EVENT_LOOP_BLOCKED', { id: user.id, name: user.displayName, role: user.role }, {
      success: false,
      reason: loopCheck.reason,
      details: { sourceBotId, targetBotId, depth },
    });
    res.status(400).json({ error: loopCheck.reason });
    return;
  }

  // Record safe dispatch
  db.addAuditLog('BOT', 'BOT_TO_BOT_EVENT', { id: sourceBotId || 'bot_housebot_system', name: 'HouseBot', role: 'bot' }, {
    targetId: targetBotId,
    success: true,
    details: { eventType, depth: depth + 1, data },
  });

  res.json({
    status: 'dispatched',
    eventId: crypto.randomUUID(),
    depth: depth + 1,
    message: `Event ${eventType} safely transmitted from ${sourceBotId} to ${targetBotId}`,
  });
});

/* =========================================================================
   9. AUDIT & LOGGING SYSTEM
   ========================================================================= */

apiRouter.get('/logs', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner' && user.role !== 'admin') {
    res.status(403).json({ error: 'Audit log access is restricted to Admin & Owner.' });
    return;
  }

  const { category, query, success } = req.query;

  let filtered = [...db.auditLogs];

  if (category && category !== 'ALL') {
    filtered = filtered.filter((l) => l.category === category);
  }

  if (typeof success === 'string') {
    const isSuccess = success === 'true';
    filtered = filtered.filter((l) => l.success === isSuccess);
  }

  if (query && typeof query === 'string') {
    const q = query.toLowerCase();
    filtered = filtered.filter(
      (l) =>
        l.actionType.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        (l.targetName && l.targetName.toLowerCase().includes(q)) ||
        (l.reason && l.reason.toLowerCase().includes(q))
    );
  }

  res.json({ logs: filtered.slice(0, 300) });
});

/* =========================================================================
   10. DEVELOPER PLATFORM & REST API KEYS
   ========================================================================= */

apiRouter.get('/developer/keys', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const userKeys = db.apiKeys
    .filter((k) => k.ownerId === user.id)
    .map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      scopes: k.scopes,
      expiresAt: k.expiresAt,
      lastUsedAt: k.lastUsedAt,
      revoked: k.revoked,
      createdAt: k.createdAt,
    }));

  res.json({ keys: userKeys });
});

apiRouter.post('/developer/keys', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { name, scopes } = req.body;

  if (!name) {
    res.status(400).json({ error: 'Key name is required.' });
    return;
  }

  const randomSecret = crypto.randomBytes(24).toString('hex');
  const fullKey = `ch_live_${randomSecret}`;
  const prefix = fullKey.substring(0, 15) + '...';
  const secretHash = crypto.createHash('sha256').update(fullKey).digest('hex');

  const newKey: (typeof db.apiKeys)[0] = {
    id: `key_${crypto.randomUUID().slice(0, 8)}`,
    keyPrefix: prefix,
    secretHash,
    ownerId: user.id,
    ownerName: user.displayName,
    name: name.trim(),
    scopes: Array.isArray(scopes) && scopes.length > 0 ? scopes : ['read:messages', 'write:messages'],
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    revoked: false,
    createdAt: new Date().toISOString(),
  };

  db.apiKeys.push(newKey);
  db.save();

  db.addAuditLog('API', 'API_KEY_CREATED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { keyId: newKey.id, name: newKey.name },
  });

  // Return fullKey ONCE upon creation
  res.json({
    key: {
      id: newKey.id,
      name: newKey.name,
      keyPrefix: newKey.keyPrefix,
      scopes: newKey.scopes,
      expiresAt: newKey.expiresAt,
    },
    secret: fullKey,
  });
});

apiRouter.delete('/developer/keys/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const key = db.apiKeys.find((k) => k.id === req.params.id && k.ownerId === user.id);
  if (!key) {
    res.status(404).json({ error: 'API Key not found' });
    return;
  }

  key.revoked = true;
  db.save();

  db.addAuditLog('API', 'API_KEY_REVOKED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
    details: { keyId: key.id },
  });

  res.json({ success: true });
});

// Developer interactive endpoint test
apiRouter.post('/developer/test', (req: Request, res: Response) => {
  const user = authenticateUser(req);
  if (!user) {
    res.status(401).json({
      status: 'error',
      statusCode: 401,
      message: 'Unauthorized. Provide a valid Bearer token or ApiKey header.',
    });
    return;
  }

  res.json({
    status: 'success',
    statusCode: 200,
    timestamp: new Date().toISOString(),
    authenticatedAs: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      points: user.points,
    },
    message: 'Welcome to Chat House API v1. Connection authenticated successfully.',
  });
});

/* =========================================================================
   11. NOTIFICATIONS
   ========================================================================= */

apiRouter.get('/notifications', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const userNotifs = db.notifications.filter((n) => n.userId === user.id);
  res.json({ notifications: userNotifs });
});

apiRouter.post('/notifications/:id/read', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const notif = db.notifications.find((n) => n.id === req.params.id && n.userId === user.id);
  if (notif) {
    notif.isRead = true;
    db.save();
  }
  res.json({ success: true });
});

apiRouter.post('/notifications/read-all', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  db.notifications.forEach((n) => {
    if (n.userId === user.id) n.isRead = true;
  });
  db.save();
  res.json({ success: true });
});

/* =========================================================================
   12. APP SETTINGS
   ========================================================================= */

apiRouter.get('/settings', (req: Request, res: Response) => {
  res.json({ settings: db.settings });
});

apiRouter.put('/settings', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role !== 'owner') {
    res.status(403).json({ error: 'Central app settings can only be altered by the Owner.' });
    return;
  }

  const { appName, appNameBn, maintenanceMode, pointsConfig } = req.body;
  if (appName) db.settings.appName = appName;
  if (appNameBn) db.settings.appNameBn = appNameBn;
  if (typeof maintenanceMode === 'boolean') db.settings.maintenanceMode = maintenanceMode;
  if (pointsConfig) db.settings.pointsConfig = { ...db.settings.pointsConfig, ...pointsConfig };

  db.save();
  db.addAuditLog('SYSTEM', 'APP_SETTINGS_UPDATED', { id: user.id, name: user.displayName, role: user.role }, {
    success: true,
  });

  res.json({ settings: db.settings });
});

/* =========================================================================
   13. PERSONAL / DIRECT MESSAGES (1-TO-1 DM)
   ========================================================================= */

apiRouter.get('/dms/conversations', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const peers = db.users
    .filter((u) => u.id !== user.id && u.role !== 'bot')
    .map((u) => {
      const thread = db.directMessages.filter(
        (m) =>
          ((m.senderId === user.id && m.receiverId === u.id) ||
            (m.senderId === u.id && m.receiverId === user.id)) &&
          !m.deletedForUserIds?.includes(user.id)
      );
      const last = thread[thread.length - 1] || null;
      return {
        user: {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          avatarUrl: u.avatarUrl,
          role: u.role,
          online: u.online,
        },
        lastMessage: last
          ? {
              content: last.deletedForEveryone ? 'This message was deleted.' : last.content || last.type,
              createdAt: last.createdAt,
              senderId: last.senderId,
            }
          : null,
        count: thread.length,
      };
    })
    .sort((a, b) => {
      const ta = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const tb = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return tb - ta;
    });

  res.json({ conversations: peers });
});

apiRouter.get('/dms/:otherUserId', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { otherUserId } = req.params;
  const msgs = db.directMessages
    .filter(
      (m) =>
        ((m.senderId === user.id && m.receiverId === otherUserId) ||
          (m.senderId === otherUserId && m.receiverId === user.id)) &&
        !m.deletedForUserIds?.includes(user.id)
    )
    .map((m) =>
      m.deletedForEveryone
        ? { ...m, content: 'This message was deleted.', mediaUrl: undefined, mediaName: undefined }
        : m
    );
  res.json({ messages: msgs });
});

apiRouter.post('/dms/:otherUserId', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { otherUserId } = req.params;
  const { type = 'text', content = '', mediaUrl, mediaName, mediaSize, mediaDuration, replyToId } = req.body;

  const peer = db.users.find((u) => u.id === otherUserId);
  if (!peer) {
    res.status(404).json({ error: 'Recipient not found.' });
    return;
  }
  if (peer.id !== user.id) {
    if (user.blockedUserIds?.includes(peer.id)) {
      res.status(403).json({ error: 'You have blocked this user. Unblock them to send messages.' });
      return;
    }
    if (peer.blockedUserIds?.includes(user.id)) {
      res.status(403).json({ error: 'This user has blocked you.' });
      return;
    }
  }
  if (!content && !mediaUrl) {
    res.status(400).json({ error: 'Message content or media is required.' });
    return;
  }

  let replyToSnippet: string | undefined;
  let replyToSender: string | undefined;
  if (replyToId) {
    const p = db.directMessages.find((m) => m.id === replyToId);
    if (p) {
      replyToSnippet = p.content.slice(0, 80);
      replyToSender = p.senderName;
    }
  }

  const dm: DirectMessage = {
    id: `dm_${crypto.randomUUID().slice(0, 8)}`,
    senderId: user.id,
    senderName: user.displayName,
    senderUsername: user.username,
    senderAvatar: user.avatarUrl,
    receiverId: peer.id,
    type,
    content,
    mediaUrl: mediaUrl ? externalizeDataUrl(mediaUrl, type || 'dm') : undefined,
    mediaName,
    mediaSize,
    mediaDuration,
    replyToId,
    replyToSnippet,
    replyToSender,
    reactions: [],
    createdAt: new Date().toISOString(),
  };

  db.directMessages.push(dm);
  if (peer.id !== user.id) {
    user.messagesCount += 1;
    user.points += calculatePoints('message', db.settings.pointsConfig);
    db.addNotification(peer.id, `Message from ${user.displayName}`, content ? content.slice(0, 60) : `Sent a ${type}`, 'reply');
  }
  db.save();
  broadcastChatEvent(
    'dm_message',
    { message: dm },
    peer.id === user.id ? [user.id] : [user.id, peer.id]
  );

  res.json({ message: dm });
});

// Forward Message to any Group or Personal DM / Saved Messages
apiRouter.post('/messages/:id/forward', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const { sourceType = 'group', targetType = 'group', targetId } = req.body as {
    sourceType?: 'group' | 'dm';
    targetType?: 'group' | 'dm';
    targetId: string;
  };

  if (!targetId) {
    res.status(400).json({ error: 'Target destination is required.' });
    return;
  }

  const orig =
    sourceType === 'dm'
      ? db.directMessages.find((m) => m.id === id)
      : db.messages.find((m) => m.id === id);

  if (!orig || orig.deletedForEveryone) {
    res.status(404).json({ error: 'Message not found or was deleted.' });
    return;
  }

  const origFull = orig as Message;
  if (targetType === 'group') {
    const group = db.groups.find((g) => g.id === targetId);
    if (!group) {
      res.status(404).json({ error: 'Target group not found.' });
      return;
    }
    const member = group.members.find((m) => m.userId === user.id);
    if (!member && user.role !== 'owner') {
      res.status(403).json({ error: 'Join the target group before forwarding.' });
      return;
    }
    const fwd: Message = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      senderId: user.id,
      senderName: user.displayName,
      senderUsername: user.username,
      senderAvatar: user.avatarUrl,
      senderRole: member ? member.role : user.role,
      type: orig.type,
      content: orig.content,
      mediaUrl: orig.mediaUrl,
      mediaName: orig.mediaName,
      mediaSize: orig.mediaSize,
      mediaDuration: orig.mediaDuration,
      mediaThumb: origFull.mediaThumb,
      mediaArtist: origFull.mediaArtist,
      externalUrl: origFull.externalUrl,
      youtubeVideoId: origFull.youtubeVideoId,
      forwardedFrom: orig.senderName,
      reactions: [],
      createdAt: new Date().toISOString(),
    };
    db.messages.push(fwd);
    db.save();
    broadcastChatEvent('group_message', { groupId: fwd.groupId, message: fwd });
    res.json({ success: true, message: fwd });
    return;
  }

  const peer = db.users.find((u) => u.id === targetId);
  if (!peer) {
    res.status(404).json({ error: 'Recipient not found.' });
    return;
  }
  const fwdDm: DirectMessage = {
    id: `dm_${crypto.randomUUID().slice(0, 8)}`,
    senderId: user.id,
    senderName: user.displayName,
    senderUsername: user.username,
    senderAvatar: user.avatarUrl,
    receiverId: peer.id,
    type: orig.type,
    content: orig.content,
    mediaUrl: orig.mediaUrl,
    mediaName: orig.mediaName,
    mediaSize: orig.mediaSize,
    mediaDuration: orig.mediaDuration,
    forwardedFrom: orig.senderName,
    reactions: [],
    createdAt: new Date().toISOString(),
  };
  db.directMessages.push(fwdDm);
  if (peer.id !== user.id) {
    db.addNotification(peer.id, `Forwarded from ${user.displayName}`, orig.content.slice(0, 60) || 'Media', 'reply');
  }
  db.save();
  res.json({ success: true, message: fwdDm });
});

apiRouter.delete('/dms/:otherUserId/clear', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { otherUserId } = req.params;
  let cleared = 0;
  for (const m of db.directMessages) {
    const isThread =
      (m.senderId === user.id && m.receiverId === otherUserId) ||
      (m.senderId === otherUserId && m.receiverId === user.id);
    if (isThread) {
      if (!m.deletedForUserIds) m.deletedForUserIds = [];
      if (!m.deletedForUserIds.includes(user.id)) {
        m.deletedForUserIds.push(user.id);
        cleared += 1;
      }
    }
  }
  db.save();
  res.json({ success: true, cleared });
});

apiRouter.delete('/dms/messages/:id', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { id } = req.params;
  const forEveryone = req.query.scope === 'everyone';
  const msg = db.directMessages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  if (forEveryone) {
    if (msg.senderId !== user.id && user.role !== 'owner') {
      res.status(403).json({ error: 'You can only delete your own messages for everyone.' });
      return;
    }
    msg.deletedForEveryone = true;
    msg.mediaUrl = undefined;
    msg.mediaName = undefined;
  } else {
    if (!msg.deletedForUserIds) msg.deletedForUserIds = [];
    if (!msg.deletedForUserIds.includes(user.id)) msg.deletedForUserIds.push(user.id);
  }
  db.save();
  res.json({ success: true });
});

apiRouter.post('/dms/messages/:id/react', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { emoji } = req.body;
  const msg = db.directMessages.find((m) => m.id === req.params.id);
  if (!msg || !emoji) {
    res.status(404).json({ error: 'Message or emoji missing.' });
    return;
  }
  let rg = msg.reactions.find((r) => r.emoji === emoji);
  if (!rg) {
    rg = { emoji, userIds: [] };
    msg.reactions.push(rg);
  }
  const idx = rg.userIds.indexOf(user.id);
  if (idx !== -1) {
    rg.userIds.splice(idx, 1);
    if (rg.userIds.length === 0) msg.reactions = msg.reactions.filter((r) => r.emoji !== emoji);
  } else {
    rg.userIds.push(user.id);
  }
  db.save();
  res.json({ reactions: msg.reactions });
});

/* =========================================================================
   14. MESSAGE REPORTS & REJECT/DELETE MODERATION
   ========================================================================= */

apiRouter.post('/messages/:id/report', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { reason = 'Inappropriate message' } = req.body;
  const msg = db.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }
  const group = db.groups.find((g) => g.id === msg.groupId);
  const report: MessageReport = {
    id: `rpt_${crypto.randomUUID().slice(0, 8)}`,
    messageId: msg.id,
    groupId: msg.groupId,
    groupName: group?.name || 'Group',
    messageSnippet: msg.content ? msg.content.slice(0, 120) : `[${msg.type}]`,
    messageSenderId: msg.senderId,
    messageSenderName: msg.senderName,
    reporterId: user.id,
    reporterName: user.displayName,
    reason: String(reason).trim() || 'Inappropriate message',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.reports.unshift(report);
  db.save();
  db.addAuditLog('MODERATION', 'MESSAGE_REPORTED', { id: user.id, name: user.displayName, role: user.role }, {
    groupId: msg.groupId,
    targetId: msg.senderId,
    targetName: msg.senderName,
    success: true,
    reason: report.reason,
  });
  res.json({ report });
});

apiRouter.get('/reports', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  if (user.role === 'owner') {
    res.json({ reports: db.reports });
    return;
  }
  // Group owners / admins see reports ONLY for groups they manage
  const managedGroupIds = db.groups
    .filter((g) => g.ownerId === user.id || g.members.some((m) => m.userId === user.id && ['owner', 'admin', 'moderator'].includes(m.role)))
    .map((g) => g.id);
  res.json({ reports: db.reports.filter((r) => managedGroupIds.includes(r.groupId)) });
});

apiRouter.post('/reports/:id/resolve', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as DbUser;
  const { action } = req.body as { action: 'dismiss' | 'delete' | 'delete_and_warn' };
  const report = db.reports.find((r) => r.id === req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }
  const group = db.groups.find((g) => g.id === report.groupId);
  const member = group?.members.find((m) => m.userId === user.id);
  const canResolve = user.role === 'owner' || group?.ownerId === user.id || (member && ['owner', 'admin', 'moderator'].includes(member.role));
  if (!canResolve) {
    res.status(403).json({ error: 'Permission denied for this group report.' });
    return;
  }

  if (action === 'delete' || action === 'delete_and_warn') {
    const msg = db.messages.find((m) => m.id === report.messageId);
    if (msg) {
      msg.deletedForEveryone = true;
      msg.mediaUrl = undefined;
      msg.mediaName = undefined;
    }
    report.status = 'deleted';
    if (action === 'delete_and_warn') {
      const sender = db.users.find((u) => u.id === report.messageSenderId);
      if (sender && sender.role !== 'owner') {
        sender.warningsCount += 1;
        db.addNotification(sender.id, 'Message Removed & Warning', `Your message in ${report.groupName} was rejected and deleted.`, 'warning');
      }
    }
  } else {
    report.status = 'dismissed';
  }
  report.resolvedBy = user.displayName;
  report.resolvedAt = new Date().toISOString();
  db.save();

  db.addAuditLog('MODERATION', `REPORT_${report.status.toUpperCase()}`, { id: user.id, name: user.displayName, role: user.role }, {
    groupId: report.groupId,
    targetId: report.messageSenderId,
    success: true,
    details: { reportId: report.id, action },
  });

  res.json({ report });
});
