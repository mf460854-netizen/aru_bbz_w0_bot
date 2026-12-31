export type UserRole = 'owner' | 'admin' | 'moderator' | 'member' | 'bot';

export interface User {
  id: string;
  email: string;
  phone?: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  coverUrl?: string;
  bio: string;
  role: UserRole;
  points: number;
  messagesCount: number;
  postsCount: number;
  likesReceivedCount: number;
  online: boolean;
  lastSeen: string;
  createdAt: string;
  warningsCount: number;
  isMuted: boolean;
  muteExpiresAt?: string | null;
  isBanned: boolean;
  banExpiresAt?: string | null; // null means permanent
  banReason?: string;
  privacy: {
    showLastSeen: boolean;
    showOnlineStatus: boolean;
  };
  blockedUserIds?: string[];
}

export interface GroupMember {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  role: UserRole;
  joinedAt: string;
  warnings: number;
  isMuted: boolean;
  muteExpiresAt?: string | null;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  logoUrl: string;
  coverUrl?: string;
  ownerId: string;
  rules: string[];
  members: GroupMember[];
  inviteCode: string;
  isLocked: boolean;
  isAnnouncementMode: boolean;
  slowModeSeconds: number;
  linkModeration: {
    enabled: boolean;
    allowedDomains: string[];
    blockedDomains: string[];
  };
  pinnedMessageId?: string | null;
  requireJoinApproval?: boolean;
  onlyAdminsEditSettings?: boolean;
  onlyAdminsSendMessages?: boolean;
  storyMode?: 'all' | 'admins' | 'off';
  autoReplyEnabled?: boolean | null; // null = inherit global bot setting
  pendingRequests?: GroupJoinRequest[];
  createdAt: string;
}

export interface GroupJoinRequest {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  requestedAt: string;
}

export interface GroupStory {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  type: 'image' | 'text';
  mediaUrl?: string;
  caption?: string;
  bgColor?: string;
  viewers: string[];
  createdAt: string;
  expiresAt: string;
}

export type MessageType = 
  | 'text' 
  | 'image' 
  | 'video' 
  | 'audio' 
  | 'voice' 
  | 'document' 
  | 'poll' 
  | 'system';

export interface MessageReaction {
  emoji: string;
  userIds: string[];
}

export interface Message {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  senderRole: UserRole;
  type: MessageType;
  content: string; // text or caption or system text
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: number;
  mediaDuration?: number; // for audio/voice in seconds
  mediaThumb?: string; // album art thumbnail for music cards
  mediaArtist?: string; // artist name for music cards
  externalUrl?: string; // link to open full track
  youtubeVideoId?: string; // full-song embedded YouTube video ID
  forwardedFrom?: string; // original sender name if forwarded
  replyToId?: string;
  replyToSnippet?: string;
  replyToSender?: string;
  reactions: MessageReaction[];
  isPinned?: boolean;
  isEdited?: boolean;
  isRejected?: boolean;
  rejectedBy?: string;
  rejectedReason?: string;
  deletedForEveryone?: boolean;
  deletedForUserIds?: string[];
  pollId?: string;
  botCard?: {
    type: 'botinfo' | 'menu';
    name: string;
    username: string;
    avatarUrl: string;
    coverUrl?: string;
    version: string;
    description: string;
    themeColor?: string;
    autoReplyEnabled: boolean;
    totalCommands: number;
    customCommandsCount: number;
    uptimeSec: number;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  receiverId: string;
  type: MessageType;
  content: string;
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: number;
  mediaDuration?: number;
  forwardedFrom?: string;
  replyToId?: string;
  replyToSnippet?: string;
  replyToSender?: string;
  reactions: MessageReaction[];
  isEdited?: boolean;
  deletedForEveryone?: boolean;
  deletedForUserIds?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface MessageReport {
  id: string;
  messageId: string;
  groupId: string;
  groupName: string;
  messageSnippet: string;
  messageSenderId: string;
  messageSenderName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'pending' | 'dismissed' | 'deleted';
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: string[]; // user IDs
}

export interface Poll {
  id: string;
  groupId: string;
  creatorId: string;
  creatorName: string;
  question: string;
  options: PollOption[];
  isMultiChoice: boolean;
  expiresAt: string;
  isClosed: boolean;
  totalVotes: number;
  createdAt: string;
}

export type PollRequestStatus = 'pending' | 'approved' | 'rejected' | 'used' | 'expired';

export interface PollRequest {
  id: string;
  groupId: string;
  groupName: string;
  requesterId: string;
  requesterName: string;
  question: string;
  options: string[];
  isMultiChoice: boolean;
  durationMinutes: number;
  status: PollRequestStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  approvalToken?: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorRole: UserRole;
  content: string;
  mediaType?: 'image' | 'selfie' | 'video';
  mediaUrl?: string;
  tags: string[];
  likes: string[]; // user IDs
  bookmarks: string[]; // user IDs
  commentsCount: number;
  createdAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface CustomCommand {
  id: string;
  command: string; // e.g. "/welcome"
  alias?: string;
  description: string;
  usageExample: string;
  permission: 'everyone' | 'moderator' | 'admin' | 'owner';
  responseType: 'text' | 'rich' | 'event';
  responseTemplate: string; // e.g. "Welcome {user} to {group}!"
  rateLimitSeconds: number;
  enabled: boolean;
  executionCount: number;
  createdAt: string;
}

export interface BotProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  coverUrl?: string;
  description: string;
  version: string;
  themeColor: string;
  welcomeMessage: string;
  enabled: boolean;
  status: 'online' | 'busy' | 'offline';
  rateLimitPerMinute: number;
  autoReplyEnabled?: boolean;
  autoReplyRules?: AutoReplyRule[];
}

export interface AutoReplyRule {
  id: string;
  trigger: string;
  response: string;
  enabled: boolean;
}

export interface BotEventPayload {
  eventId: string;
  sourceBotId: string;
  targetBotId: string;
  eventType: 'MEMBER_JOIN' | 'STATS_UPDATE' | 'CUSTOM_TRIGGER' | 'BROADCAST';
  data: Record<string, any>;
  depth: number;
  timestamp: string;
}

export type AuditLogCategory = 
  | 'AUTH' 
  | 'MESSAGE' 
  | 'MODERATION' 
  | 'BOT' 
  | 'SYSTEM' 
  | 'API';

export interface AuditLog {
  id: string;
  timestamp: string;
  category: AuditLogCategory;
  actionType: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  targetId?: string;
  targetName?: string;
  groupId?: string;
  success: boolean;
  reason?: string;
  details?: Record<string, any>;
  ipOrOrigin?: string;
}

export interface ApiKey {
  id: string;
  keyPrefix: string;
  secretHash: string;
  ownerId: string;
  ownerName: string;
  name: string;
  scopes: ('read:messages' | 'write:messages' | 'admin:moderation' | 'bot:trigger' | 'read:stats')[];
  expiresAt: string;
  lastUsedAt?: string;
  revoked: boolean;
  createdAt: string;
}

export interface WebhookConfig {
  id: string;
  ownerId: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'mention' | 'reply' | 'reaction' | 'admin' | 'warning' | 'poll' | 'bot' | 'like';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  appNameBn: string;
  maintenanceMode: boolean;
  allowPublicRegistration: boolean;
  maxSlowModeSeconds: number;
  defaultSlowModeSeconds: number;
  linkModerationGlobal: boolean;
  warningRules: {
    firstWarning: 'notice';
    secondWarning: 'temp_mute_15m';
    thirdWarning: 'temp_ban_24h';
  };
  pointsConfig: {
    messageSent: number;
    postCreated: number;
    likeReceived: number;
    pollVote: number;
  };
}
