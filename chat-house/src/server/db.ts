import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { externalizeDataUrl } from './media.ts';
import { firestoreEnabled, loadStateFromFirestore, saveStateToFirestore } from './firestore.ts';
import {
  User,
  Group,
  Message,
  SocialPost,
  PostComment,
  Poll,
  PollRequest,
  CustomCommand,
  BotProfile,
  AuditLog,
  ApiKey,
  WebhookConfig,
  AppNotification,
  AppSettings,
  UserRole,
  DirectMessage,
  MessageReport,
  GroupStory,
} from '../types/index.ts';

export interface DbUser extends User {
  passwordHash: string;
}

export interface UserSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface DatabaseSchema {
  users: DbUser[];
  sessions: UserSession[];
  groups: Group[];
  messages: Message[];
  directMessages: DirectMessage[];
  reports: MessageReport[];
  posts: SocialPost[];
  comments: PostComment[];
  polls: Poll[];
  pollRequests: PollRequest[];
  customCommands: CustomCommand[];
  botProfile: BotProfile;
  auditLogs: AuditLog[];
  apiKeys: ApiKey[];
  webhooks: WebhookConfig[];
  notifications: AppNotification[];
  settings: AppSettings;
  stories: GroupStory[];
}

const DB_DIR = process.env.VERCEL ? '/tmp/chathouse-data' : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'chathouse.json');

const INITIAL_BOT: BotProfile = {
  id: 'bot_housebot_system',
  name: 'HouseBot',
  username: 'housebot',
  avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=HouseBot&backgroundColor=0284c7',
  description: 'Official Built-in Chat House System Assistant & Automation Engine',
  version: '2.4.0',
  themeColor: '#0284c7',
  welcomeMessage: 'Welcome to Chat House! Type /help to view available commands and rules.',
  enabled: true,
  status: 'online',
  rateLimitPerMinute: 30,
  autoReplyEnabled: true,
  autoReplyRules: [
    { id: 'ar_salam', trigger: 'assalamu alaikum', response: 'Wa alaikum assalam! Welcome to Chat House. Type /menu to see all features.', enabled: true },
    { id: 'ar_hi', trigger: 'hello bot', response: 'Hello! I am HouseBot. Type /menu for songs, games, weather, and tools.', enabled: true },
    { id: 'ar_thanks', trigger: 'thank you bot', response: 'You are welcome! Happy chatting.', enabled: true },
  ],
};

const INITIAL_SETTINGS: AppSettings = {
  appName: 'Chat House',
  appNameBn: 'চ্যাট হাউস',
  maintenanceMode: false,
  allowPublicRegistration: true,
  maxSlowModeSeconds: 120,
  defaultSlowModeSeconds: 0,
  linkModerationGlobal: true,
  warningRules: {
    firstWarning: 'notice',
    secondWarning: 'temp_mute_15m',
    thirdWarning: 'temp_ban_24h',
  },
  pointsConfig: {
    messageSent: 2,
    postCreated: 10,
    likeReceived: 5,
    pollVote: 3,
  },
};

function getDefaultData(): DatabaseSchema {
  return {
    users: [],
    sessions: [],
    groups: [],
    messages: [],
    directMessages: [],
    reports: [],
    posts: [],
    comments: [],
    polls: [],
    pollRequests: [],
    customCommands: [],
    botProfile: INITIAL_BOT,
    auditLogs: [],
    apiKeys: [],
    webhooks: [],
    notifications: [],
    settings: INITIAL_SETTINGS,
    stories: [],
  };
}

class DatabaseManager {
  private data: DatabaseSchema;
  private saveTimer: NodeJS.Timeout | null = null;
  private writing = false;
  private dirty = false;

  public ready: Promise<void>;
  public storageMode: 'firestore' | 'local-json' = 'local-json';

  constructor() {
    this.data = getDefaultData();
    this.load();
    this.ready = this.initFirestore();
    this.migrateInlineMedia();
    const flush = () => {
      if (this.dirty || this.saveTimer) this.saveSync();
    };
    process.on('beforeExit', flush);
    process.on('SIGINT', () => { flush(); process.exit(0); });
    process.on('SIGTERM', () => { flush(); process.exit(0); });
  }

  private async initFirestore(): Promise<void> {
    if (!firestoreEnabled()) return;
    const remote = await loadStateFromFirestore();
    if (remote) {
      this.data = { ...getDefaultData(), ...remote } as DatabaseSchema;
      this.storageMode = 'firestore';
      console.log('[Chat House] Loaded state from Firestore');
    } else {
      // First run with credentials: seed Firestore from current (local) data.
      const ok = await saveStateToFirestore(this.data as unknown as Record<string, any>);
      if (ok) {
        this.storageMode = 'firestore';
        console.log('[Chat House] Seeded Firestore from local data');
      }
    }
  }

  private load() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      const seedFile = path.resolve(process.cwd(), 'data', 'chathouse.json');
      const sourceFile = fs.existsSync(DB_FILE) ? DB_FILE : (fs.existsSync(seedFile) ? seedFile : null);
      if (sourceFile) {
        const raw = fs.readFileSync(sourceFile, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = {
          ...getDefaultData(),
          ...parsed,
          botProfile: {
            ...INITIAL_BOT,
            ...(parsed.botProfile || {}),
            autoReplyEnabled: parsed.botProfile?.autoReplyEnabled !== false,
            autoReplyRules:
              Array.isArray(parsed.botProfile?.autoReplyRules) && parsed.botProfile.autoReplyRules.length > 0
                ? parsed.botProfile.autoReplyRules
                : INITIAL_BOT.autoReplyRules,
          },
          settings: { ...INITIAL_SETTINGS, ...(parsed.settings || {}) },
        };
      } else {
        this.saveSync();
      }
    } catch (err) {
      console.error('Failed to load database file, resetting to initial state:', err);
      this.data = getDefaultData();
      this.saveSync();
    }
  }

  /**
   * One-time automatic migration: moves huge inline base64 data URLs out of
   * chathouse.json into content-addressed files under data/uploads/.
   * Shrinks the DB from tens of MB down to a few KB without losing any media.
   */
  private migrateInlineMedia() {
    let migrated = 0;
    const swap = (val: string | undefined, prefix: string): string | undefined => {
      if (!val || !val.startsWith('data:')) return val;
      const next = externalizeDataUrl(val, prefix);
      if (next !== val) migrated += 1;
      return next;
    };

    for (const u of this.data.users) {
      u.avatarUrl = swap(u.avatarUrl, 'avatar') || '';
      if (u.coverUrl) u.coverUrl = swap(u.coverUrl, 'cover');
    }
    if (this.data.botProfile) {
      this.data.botProfile.avatarUrl = swap(this.data.botProfile.avatarUrl, 'bot') || '';
      if (this.data.botProfile.coverUrl) this.data.botProfile.coverUrl = swap(this.data.botProfile.coverUrl, 'botcover');
    }
    for (const g of this.data.groups) {
      g.logoUrl = swap(g.logoUrl, 'group') || '';
      if (g.coverUrl) g.coverUrl = swap(g.coverUrl, 'grpcover');
      for (const m of g.members || []) {
        m.avatarUrl = swap(m.avatarUrl, 'avatar') || '';
      }
    }
    for (const msg of this.data.messages) {
      msg.senderAvatar = swap(msg.senderAvatar, 'avatar') || '';
      if (msg.mediaUrl) msg.mediaUrl = swap(msg.mediaUrl, msg.type || 'media');
    }
    for (const dm of this.data.directMessages || []) {
      dm.senderAvatar = swap(dm.senderAvatar, 'avatar') || '';
      if (dm.mediaUrl) dm.mediaUrl = swap(dm.mediaUrl, dm.type || 'media');
    }
    for (const p of this.data.posts || []) {
      p.authorAvatar = swap(p.authorAvatar, 'avatar') || '';
      if (p.mediaUrl) p.mediaUrl = swap(p.mediaUrl, p.mediaType || 'post');
    }
    for (const c of this.data.comments || []) {
      c.authorAvatar = swap(c.authorAvatar, 'avatar') || '';
    }
    for (const st of this.data.stories || []) {
      st.authorAvatar = swap(st.authorAvatar, 'avatar') || '';
      if (st.mediaUrl) st.mediaUrl = swap(st.mediaUrl, 'story');
    }

    if (migrated > 0) {
      this.saveSync();
      console.log(`[Chat House] Optimized ${migrated} inline media blobs -> /api/uploads/`);
    }
  }

  public saveSync() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.dirty = false;
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data), 'utf-8');
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error('Failed to save database file:', err);
    }
  }

  public save() {
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flushAsync();
    }, 60);
  }

  private async flushAsync() {
    if (firestoreEnabled()) {
      // Write-through to Firestore; local file kept as cache/backup.
      saveStateToFirestore(this.data as unknown as Record<string, any>).catch(() => {});
    }
    if (this.writing || !this.dirty) return;
    this.writing = true;
    this.dirty = false;
    try {
      if (!fs.existsSync(DB_DIR)) {
        await fs.promises.mkdir(DB_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      await fs.promises.writeFile(tmpFile, JSON.stringify(this.data), 'utf-8');
      await fs.promises.rename(tmpFile, DB_FILE);
    } catch (err) {
      console.error('Failed to flush database file asynchronously:', err);
      this.dirty = true;
    } finally {
      this.writing = false;
      if (this.dirty) {
        this.save();
      }
    }
  }

  public get users(): DbUser[] {
    return this.data.users;
  }
  public get sessions(): UserSession[] {
    return this.data.sessions;
  }
  public get groups(): Group[] {
    return this.data.groups;
  }
  public get messages(): Message[] {
    return this.data.messages;
  }
  public get directMessages(): DirectMessage[] {
    if (!this.data.directMessages) this.data.directMessages = [];
    return this.data.directMessages;
  }
  public get reports(): MessageReport[] {
    if (!this.data.reports) this.data.reports = [];
    return this.data.reports;
  }
  public get posts(): SocialPost[] {
    return this.data.posts;
  }
  public get comments(): PostComment[] {
    return this.data.comments;
  }
  public get polls(): Poll[] {
    return this.data.polls;
  }
  public get pollRequests(): PollRequest[] {
    return this.data.pollRequests;
  }
  public get customCommands(): CustomCommand[] {
    return this.data.customCommands;
  }
  public get botProfile(): BotProfile {
    return this.data.botProfile;
  }
  public set botProfile(profile: BotProfile) {
    this.data.botProfile = profile;
    this.save();
  }
  public get auditLogs(): AuditLog[] {
    return this.data.auditLogs;
  }
  public get apiKeys(): ApiKey[] {
    return this.data.apiKeys;
  }
  public get webhooks(): WebhookConfig[] {
    return this.data.webhooks;
  }
  public get notifications(): AppNotification[] {
    return this.data.notifications;
  }
  public get settings(): AppSettings {
    return this.data.settings;
  }
  public get stories(): GroupStory[] {
    if (!this.data.stories) this.data.stories = [];
    return this.data.stories;
  }
  public set settings(s: AppSettings) {
    this.data.settings = s;
    this.save();
  }

  // Audit Log helper
  public addAuditLog(
    category: AuditLog['category'],
    actionType: string,
    actor: { id: string; name: string; role: UserRole },
    options: {
      targetId?: string;
      targetName?: string;
      groupId?: string;
      success: boolean;
      reason?: string;
      details?: Record<string, any>;
      ipOrOrigin?: string;
    }
  ): AuditLog {
    const entry: AuditLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      category,
      actionType,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      targetId: options.targetId,
      targetName: options.targetName,
      groupId: options.groupId,
      success: options.success,
      reason: options.reason,
      details: options.details,
      ipOrOrigin: options.ipOrOrigin,
    };
    this.data.auditLogs.unshift(entry);
    // Keep last 10,000 logs
    if (this.data.auditLogs.length > 10000) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 10000);
    }
    this.save();
    return entry;
  }

  // Notification helper
  public addNotification(
    userId: string,
    title: string,
    message: string,
    type: AppNotification['type'],
    link?: string
  ) {
    const notif: AppNotification = {
      id: crypto.randomUUID(),
      userId,
      title,
      message,
      type,
      link,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(notif);
    this.save();
    return notif;
  }

  public hashPassword(password: string): string {
    return crypto.createHash('sha256').update(`chat_house_salt_${password}`).digest('hex');
  }
}

export const db = new DatabaseManager();
