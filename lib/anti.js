const config = require('../config');
const badwords = require('../config/badwords');
const store = require('./store');
const reply = require('./reply');
const groups = require('./group');
const { sc, num } = require('./util');
const { unwrap, isViewOnce, extractText, contextInfo, protocol } = require('./message');

const MAX_WARN = 3;

// language of this session (lazy require: custom requires store, never anti — no cycle)
const langOf = (sessionId) => {
  try { return require('./custom').lang(sessionId) || 'en'; } catch (_) { return 'en'; }
};

/* ------------------------------------------------------------------ */
/* detectors                                                           */
/* ------------------------------------------------------------------ */

// catches every link shape: http(s)://, www., a bare domain (example.com, chat.whatsapp.com/xyz),
// and app deep-links (whatsapp://, tg://, market://) — not just WhatsApp group invite links.
const URL_RE = /(https?:\/\/|www\.)\S+|[a-z0-9][a-z0-9-]{0,62}\.(?:com|net|org|io|me|co|gg|to|xyz|info|live|tv|app|dev|link|click|site|online|shop|store|pro|biz|us|uk|ca|in|id|ru|cn|de|fr|ly|cc|vip|club|fun|top|icu|work|rest|cloud|page|website|group|chat)(?:\/\S*)?\b|\b\w+:\/\/\S+/i;
const GROUP_RE = /chat\.whatsapp\.com\/[A-Za-z0-9]+/i;
const CHANNEL_RE = /whatsapp\.com\/channel\/[A-Za-z0-9]+/i;
const BYPASS_RE = /(chat|wa)\s*[\.\(\[\{]?\s*(dot)?\s*[\)\]\}]?\s*whatsapp\s*[\.\(\[\{]?\s*(dot)?\s*[\)\]\}]?\s*com|h\s*t\s*t\s*p\s*s?\s*:\s*\/\s*\/|\b\w+\s*(\[\.\]|\(\.\)|\(dot\)|\[dot\])\s*(com|net|org|me|xyz)\b/i;
const NSFW_RE = /\b(porn|pornhub|xvideos|xnxx|xxx|nudes?|onlyfans|hentai|blowjob|sex\s*video|18\+)\b|চটি|নগ্ন/i;
const SCAM_RES = [
  /(double|triple)\s+(your\s+)?(money|investment|funds)/i,
  /guaranteed\s+(profit|returns?|income)/i,
  /\b(btc|bitcoin|usdt|crypto|forex)\b.*\b(invest|profit|earn|signals?|trading)\b/i,
  /(earn|make)\s+\$?\d+.{0,30}(daily|per\s*day|weekly|a\s*day)/i,
  /free\s+(recharge|robux|diamonds?|gift\s*cards?|v-?bucks|data)/i,
  /whatsapp\s+gold/i,
  /(send|share|give)\s+(me\s+)?(your\s+)?(otp|pin|password|verification\s*code)/i,
  /you(\s+have)?\s+won\s+(a\s+)?(prize|lottery|iphone)/i,
  /part[-\s]?time\s+job.{0,40}(earn|salary|commission)/i,
  /ঘরে\s*বসে\s*(ইনকাম|আয়)/,
  /ফ্রি\s*(ডায়মন্ড|রিচার্জ|ইনকাম)/,
  /(দ্বিগুণ|ডাবল)\s*টাকা/
];
const BAD_FILE_RE = /\.(apk|exe|bat|cmd|scr|vbs|msi|jar|ps1|dll|lnk|sh)$/i;
const CRASH_RE = /[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;
const MARKS_RE = /[\u0300-\u036f\u0483-\u0489\u064b-\u065f]/g;

const badwordRe = new RegExp(`\\b(${badwords.words.join('|')})\\b`, 'i');
const hasBadword = (text) => badwordRe.test(text) || badwords.substrings.some((w) => text.includes(w));

// rate state for spam / flood
const rate = new Map();
const touch = (key, sig) => {
  const now = Date.now();
  const list = (rate.get(key) || []).filter((e) => now - e.t < 30000);
  list.push({ t: now, sig });
  rate.set(key, list);
  return list;
};

const mentions = (c) => (contextInfo(c.m).mentionedJid || []).length;

// a group status-mention: WhatsApp drops a "@group was mentioned in a status" item into the
// group when a member posts a status that mentions the group. Baileys exposes it as
// groupStatusMentionMessage (or a protocolMessage of type STATUS_MENTION_MESSAGE = 25).
const STATUS_MENTION_KEY = /^(group)?status_?mention/i;
const isStatusMentionProto = (proto) =>
  Boolean(proto) && (proto.type === 25 || proto.type === 'STATUS_MENTION_MESSAGE');
const hasStatusMention = (raw, depth = 0) => {
  if (!raw || typeof raw !== 'object' || depth > 4) return false;
  if (isStatusMentionProto(raw.protocolMessage)) return true;
  for (const k of Object.keys(raw)) {
    if (STATUS_MENTION_KEY.test(k) || k.startsWith('groupStatus')) return true;
    if (raw[k] && typeof raw[k] === 'object' && raw[k].message && hasStatusMention(raw[k].message, depth + 1)) return true;
  }
  return false;
};

/* ------------------------------------------------------------------ */
/* feature table                                                       */
/* ------------------------------------------------------------------ */
// act    -> "please don't <act>!"        rule   -> "<rule>"
// reason -> "kicked for breaking <reason> rules!"
// detect -> (ctx) => boolean   (ctx: { m, raw, text, msg, members, key })
const F = (act, rule, reason, detect) => ({ act, rule, reason, detect });

const MEDIA_ANTI = new Set(['antiimage', 'antivideo', 'antigif', 'antivoice', 'antiaudio', 'antidocument', 'antisticker']);

const FEATURES = {
  antisticker: F('send stickers', 'Stickers are not allowed in this group.', 'sticker', (c) => Boolean(c.m.stickerMessage)),
  antiimage: F('send images', 'Images are not allowed in this group.', 'image', (c) => Boolean(c.m.imageMessage)),
  antivideo: F('send videos', 'Videos are not allowed in this group.', 'video', (c) => Boolean(c.m.videoMessage && !c.m.videoMessage.gifPlayback)),
  antigif: F('send gifs', 'Gifs are not allowed in this group.', 'gif', (c) => Boolean(c.m.videoMessage?.gifPlayback)),
  antivoice: F('send voice messages', 'Voice messages are not allowed in this group.', 'voice', (c) => Boolean(c.m.audioMessage?.ptt)),
  antilink: F('send links', 'Links are not allowed in this group.', 'link', (c) => URL_RE.test(c.text)),
  antigroup: F('send group links', 'Group links are not allowed in this group.', 'group link', (c) => GROUP_RE.test(c.text) || Boolean(c.m.groupInviteMessage)),
  antichannel: F('send channel links', 'Channel links are not allowed in this group.', 'channel', (c) =>
    CHANNEL_RE.test(c.text) || Boolean(contextInfo(c.m).forwardedNewsletterMessageInfo)),
  antiforward: F('forward messages', 'Forwarded messages are not allowed in this group.', 'forward', (c) => Boolean(contextInfo(c.m).isForwarded)),
  antionceview: F('send view once messages', 'View once messages are not allowed in this group.', 'view once', (c) => isViewOnce(c.raw)),
  antistatus: F('mention this group in status', 'Group status mentions are not allowed in this group.', 'status', (c) =>
    Object.keys(c.m).some((k) => k.startsWith('groupStatus')) || Boolean(c.raw.groupStatusMentionMessage)),
  antistatusmention: F('mention this group in status', 'Mentioning this group in a status is not allowed.', 'status mention', (c) => hasStatusMention(c.raw)),
  antimention: F('mass mention', 'Mass mentions are not allowed in this group.', 'mention', (c) => mentions(c) >= 5),
  antitagall: F('tag everyone', 'Tagging everyone is not allowed in this group.', 'tagall', (c) =>
    mentions(c) >= Math.max(5, Math.ceil(c.members * 0.7)) || /@(everyone|all)\b/i.test(c.text)),
  antibadword: F('use bad words', 'Bad words are not allowed in this group.', 'badword', (c) => hasBadword(c.text)),
  antiscam: F('send scam messages', 'Scam messages are not allowed in this group.', 'scam', (c) => SCAM_RES.some((re) => re.test(c.text))),
  antibypass: F('bypass the link filter', 'Hidden or obfuscated links are not allowed in this group.', 'bypass', (c) =>
    !URL_RE.test(c.text) && BYPASS_RE.test(c.text)),
  antinsfw: F('send nsfw content', 'NSFW content is not allowed in this group.', 'nsfw', (c) => NSFW_RE.test(c.text)),
  antivirus: F('send virus or crash files', 'Virus and crash messages are not allowed in this group.', 'virus', (c) =>
    BAD_FILE_RE.test(c.m.documentMessage?.fileName || '') ||
    c.text.length > 6000 ||
    (c.text.match(CRASH_RE) || []).length > 300 ||
    (c.text.match(MARKS_RE) || []).length > 400),
  antibot: F('use bots', 'Other bots are not allowed in this group.', 'bot', (c) => /^BAE5/.test(c.msg.key.id || '') && c.msg.key.id.length === 16),
  antispam: F('spam', 'Spamming is not allowed in this group.', 'spam', (c) => {
    const sig = c.text || Object.keys(c.m)[0] || '';
    const list = touch(`s:${c.key}`, sig);
    const same = list.filter((e) => e.sig === sig && Date.now() - e.t < 30000).length;
    if (same >= 4) { rate.delete(`s:${c.key}`); return true; }
    return false;
  }),
  antiflood: F('flood the chat', 'Flooding is not allowed in this group.', 'flood', (c) => {
    const list = touch(`f:${c.key}`, '');
    const recent = list.filter((e) => Date.now() - e.t < 6000).length;
    if (recent >= 6) { rate.delete(`f:${c.key}`); return true; }
    return false;
  }),
  // extra safe guards — admins & owner are exempt in scan()
  anticaps: F('shout in caps', 'Excessive capital letters are not allowed in this group.', 'caps', (c) => {
    const t = String(c.text || '');
    const letters = t.replace(/[^a-zA-Z]/g, '');
    if (letters.length < 20) return false; // too short to judge
    const caps = t.replace(/[^A-Z]/g, '').length;
    return caps / letters.length > 0.7;
  }),
  antilongtext: F('send huge texts', 'Overly long messages are not allowed in this group.', 'longtext', (c) => String(c.text || '').length > 3000),
  anticontact: F('send contacts', 'Sharing contacts is not allowed in this group.', 'contact', (c) =>
    Boolean(c.m.contactMessage || c.m.contactsArrayMessage)),
  antipoll: F('create polls', 'Polls are not allowed in this group.', 'poll', (c) =>
    Object.keys(c.m).some((k) => /^poll(Creation|Update)Message(V[0-9]+)?$/.test(k))),
  antiloc: F('share locations', 'Location sharing is not allowed in this group.', 'location', (c) =>
    Boolean(c.m.locationMessage || c.m.liveLocationMessage)),

  antiaudio: F('send audio files', 'Audio files are not allowed in this group.', 'audio', (c) => Boolean(c.m.audioMessage && !c.m.audioMessage.ptt)),
  antidocument: F('send documents', 'Documents are not allowed in this group.', 'document', (c) => Boolean(c.m.documentMessage)),
  antihashtag: F('use hashtags', 'Hashtags are not allowed in this group.', 'hashtag', (c) => /#\w+/.test(c.text)),
  antiarabic: F('send Arabic text', 'Arabic text is not allowed in this group.', 'arabic', (c) => /[\u0600-\u06FF]/.test(c.text)),
  antishorttext: F('send very short messages', 'Very short messages are not allowed in this group.', 'shorttext', (c) => { const t = String(c.text||'').trim(); return t.length > 0 && t.length <= 2; }),
  antizalgo: F('send zalgo text', 'Zalgo / corrupted text is not allowed in this group.', 'zalgo', (c) => (c.text.match(/[\u0300-\u036f\u0483-\u0489\u064b-\u065f\u0670]/g) || []).length > 30),
  antiquote: F('quote messages', 'Quoted messages are not allowed in this group.', 'quote', (c) => Boolean(require('./message').contextInfo(c.m).quotedMessage)),
  antiemoji: F('use excessive emoji', 'Excessive emoji are not allowed in this group.', 'emoji', (c) => { const e = (c.text.match(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/gu) || []).length; return e > 15; }),
  antireaction: F('send reactions', 'Reactions are not allowed in this group.', 'reaction', (c) => Boolean(c.m.reactionMessage)),
  antibold: F('use bold formatting', 'Bold formatting is not allowed in this group.', 'bold', (c) => /\*[^*]+\*/.test(c.text)),
  antispoiler: F('use spoiler formatting', 'Spoiler formatting is not allowed in this group.', 'spoiler', (c) => /\|\|[^|]+\|\|/.test(c.text)),
  antiadvertise: F('advertise', 'Advertising is not allowed in this group.', 'advertise', (c) => /(buy\s+now|sell|shop|order\s+now|price\s+\$|discount|offer|deal|promotion|wholesale|cash\s+on\s+delivery)/i.test(c.text)),
  antibegging: F('beg for money', 'Begging is not allowed in this group.', 'begging', (c) => /(please\s+(send|give)\s+(me\s+)?(money|cash|fund|btc|usdt|paypal|diamonds|robux))/i.test(c.text)),
  antipersonal: F('share personal info', 'Sharing personal info is not allowed in this group.', 'personal', (c) => /\b\d{10,}\b/.test(c.text) || /[\w.+-]+@[\w-]+\.[\w.-]+/.test(c.text)),
  antithread: F('send thread messages', 'Thread messages are not allowed in this group.', 'thread', (c) => Boolean(c.m.messageContextInfo?.threadInfo || c.m.messageContextInfo?.threadId)),
  antilive: F('go live', 'Live location is not allowed in this group.', 'live', (c) => Boolean(c.m.liveLocationMessage)),
  antireply: F('reply to messages', 'Replies are not allowed in this group.', 'reply', (c) => Boolean(require('./message').contextInfo(c.m).stanzaId)),
  antibotmention: F('mention the bot', 'Mentioning the bot is not allowed in this group.', 'botmention', (c) => { const ci = require('./message').contextInfo(c.m); const j = ci.mentionedJid || []; return j.some((x) => String(x).startsWith(String(c.msg.key?.participant || '').split('@')[0])); }),
  // event based — handled below, no per-message detector
  antidelete: F('delete messages', 'Deleting messages is not allowed in this group.', 'delete', null),
  antiedit: F('edit messages', 'Editing messages is not allowed in this group.', 'edit', null),
  antipromote: F('promote members', 'Promoting members is not allowed in this group.', 'promote', null),
  antidemote: F('demote admins', 'Demoting admins is not allowed in this group.', 'demote', null)
};

const NAMES = Object.keys(FEATURES);

/* ------------------------------------------------------------------ */
/* messages                                                            */
/* ------------------------------------------------------------------ */

const modeLabel = (mode) => sc(mode);
const head = (name) => `🛡️ ${sc(name)}`;

const BN_RE = /[\u0980-\u09FF]/;

// wrap every non-empty line in *...* (WhatsApp bold) unless it already is bold
const bold = (text) =>
  text
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (!t) return line;
      if (/^\*[^*][\s\S]*\*$/.test(t)) return t;
      return `*${t.replace(/^\*+|\*+$/g, '')}*`;
    })
    .join('\n');

// custom message -> final text
//  - @user is added automatically when missing
//  - Bangla text is bolded automatically (*...* before and after)
//  - warn counter line is added automatically when `count` is given
const render = (tpl, jid, count) => {
  const source = String(tpl).trim();
  const bn = BN_RE.test(source);
  let t = source;
  if (!/@user/i.test(t)) t = `@user ${t}`;
  if (bn) t = bold(t);
  t = t.replace(/@user/gi, `@${num(jid)}`);
  if (count) t += bn ? `\n⚠️ *সতর্কতা ➜ ${count}/${MAX_WARN}*` : `\n⚠️ ${sc('warning')} ➜ ${count}/${MAX_WARN}`;
  return t;
};

// language-aware defaults. English uses small-caps; Bangla is plain Bangla
// (the warn-counter line and the whole message are bolded by render()/bold()).
const defaultWarn = (def, jid, count, lang) => {
  if (lang === 'bn') {
    return `⚠️ @${num(jid)} অনুগ্রহ করে এই গ্রুপে এই কাজটি করবেন না!\n🚫 ${def.rule}\n⚠️ সতর্কতা ➜ ${count}/${MAX_WARN}`;
  }
  return `⚠️ @${num(jid)} ${sc(`please don't ${def.act}!`)}\n🚫 ${sc(def.rule)}\n⚠️ ${sc('warning')} ➜ ${count}/${MAX_WARN}`;
};

const defaultDelete = (def, jid, lang) => {
  if (lang === 'bn') {
    return `🚫 @${num(jid)} অনুগ্রহ করে এই গ্রুপে এই কাজটি করবেন না!\n🚫 ${def.rule}`;
  }
  return `🚫 @${num(jid)} ${sc(`please don't ${def.act}!`)}\n🚫 ${sc(def.rule)}`;
};

const defaultKick = (def, jid, lang) => {
  if (lang === 'bn') {
    return `🚫 @${num(jid)} গ্রুপের নিয়ম ভাঙার জন্য কিক করা হয়েছে! ⚠️`;
  }
  return `🚫 @${num(jid)} ${sc(`has been kicked for breaking ${def.reason} rules!`)} ⚠️`;
};

/* ------------------------------------------------------------------ */
/* punishment                                                          */
/* ------------------------------------------------------------------ */

const say = (sock, jid, text, offender) =>
  reply.send(sock, jid, { text, mentions: offender ? [offender] : [] }).catch(() => {});

const kickUser = async (sock, g, name, jid, offender, text) => {
  await say(sock, jid, text, offender);
  try { await sock.groupParticipantsUpdate(jid, [offender], 'remove'); } catch (_) {}
  if (g.warns[name]) delete g.warns[name][num(offender)];
};

// deleteKey: message to remove (message based features); afterDelete: extra work (antidelete recovery)
const punish = async (sock, sessionId, jid, offender, name, { deleteKey, afterDelete } = {}) => {
  const def = FEATURES[name];
  const g = store.group(sessionId, jid);
  const cfg = g.anti[name];
  const mode = cfg?.mode;
  if (!mode || mode === 'off') return;

  const lang = langOf(sessionId);

  if (deleteKey) { try { await sock.sendMessage(jid, { delete: deleteKey }); } catch (_) {} }

  const msgs = cfg.msgs || {};

  if (mode === 'delete') {
    await say(sock, jid, msgs.delete ? render(msgs.delete, offender) : defaultDelete(def, offender, lang), offender);
    if (afterDelete) await afterDelete();
    return;
  }

  if (mode === 'warn') {
    const table = (g.warns[name] = g.warns[name] || {});
    const key = num(offender);
    table[key] = (table[key] || 0) + 1;
    const count = table[key];
    store.save(sessionId);

    if (count >= MAX_WARN) {
      const text = msgs.kick ? render(msgs.kick, offender, count) : defaultKick(def, offender, lang);
      await kickUser(sock, g, name, jid, offender, text);
    } else {
      const text = msgs.warn ? render(msgs.warn, offender, count) : defaultWarn(def, offender, count, lang);
      await say(sock, jid, text, offender);
      if (afterDelete) await afterDelete();
    }
    store.save(sessionId);
    return;
  }

  if (mode === 'kick') {
    const text = msgs.kick ? render(msgs.kick, offender) : defaultKick(def, offender, lang);
    await kickUser(sock, g, name, jid, offender, text);
    store.save(sessionId);
  }
};

/* ------------------------------------------------------------------ */
/* message scanning                                                    */
/* ------------------------------------------------------------------ */

const recent = new Map(); // `${session}:${id}` -> msg   (for antidelete recovery)
const remember = (sessionId, msg) => {
  recent.set(`${sessionId}:${msg.key.id}`, msg);
  if (recent.size > 2500) recent.delete(recent.keys().next().value);
};

const enabledNames = (g) => NAMES.filter((n) => g.anti[n] && g.anti[n].mode && g.anti[n].mode !== 'off');

const ownerNumber = config.owner.number;

// returns true when the message was handled as a violation
const scan = async (sock, msg, sessionId) => {
  const jid = msg.key.remoteJid;
  if (!jid?.endsWith('@g.us') || msg.key.fromMe || !msg.message) return false;

  const g = store.group(sessionId, jid);
  // groups protected with .anti all / .antimedia / .protect: antilink is ALWAYS on and ALWAYS kicks
  if (g.antilinkLock) { const c = (g.anti.antilink = g.anti.antilink || { mode: 'off', msgs: {} }); if (c.mode !== 'kick') c.mode = 'kick'; }
  const active = enabledNames(g);
  if (!active.length) return false;

  const sender = msg.key.participant;
  if (!sender) return false;

  const raw = msg.message;
  const proto = protocol(raw);

  if (g.anti.antidelete?.mode && g.anti.antidelete.mode !== 'off' && !proto) remember(sessionId, msg);

  let md;
  try { md = await groups.meta(sock, jid); } catch (_) { return false; }
  if (!groups.botAdmin(sock, md.participants)) return false;

  const ids = groups.identities(md.participants, sender, msg.key.participantAlt);
  const author = groups.find(md.participants, sender, msg.key.participantAlt);
  if (groups.isAdminP(author) || [...ids].some((x) => config.isOwnerNumber(x))) return false;

  /* ---- protocol messages: revoke (antidelete) / edit (antiedit) ---- */
  if (proto && !isStatusMentionProto(proto)) {
    const type = proto.type;
    const isRevoke = type === 0 || type === 'REVOKE';
    const isEdit = type === 14 || type === 'MESSAGE_EDIT';

    if (isRevoke && active.includes('antidelete')) {
      const original = recent.get(`${sessionId}:${proto.key?.id}`);
      await punish(sock, sessionId, jid, sender, 'antidelete', {
        afterDelete: async () => {
          if (!original) return;
          const lbl = langOf(sessionId) === 'bn' ? 'এই মেসেজটি ডিলিট করেছে:' : sc('deleted this message:');
          await say(sock, jid, `🗑️ @${num(sender)} ${lbl}`, sender);
          try { await sock.sendMessage(jid, { forward: original }); } catch (_) {}
        }
      });
      return true;
    }

    if (isEdit && active.includes('antiedit') && proto.key?.id) {
      const key = { remoteJid: jid, fromMe: false, id: proto.key.id, participant: sender };
      await punish(sock, sessionId, jid, sender, 'antiedit', { deleteKey: key });
      return true;
    }
    return false;
  }

  /* ---- ordinary messages ---- */
  const m = unwrap(raw);
  const ctx = {
    m,
    raw,
    msg,
    text: extractText(raw),
    members: md.participants.length,
    key: `${sessionId}:${jid}:${num(sender)}`
  };

  // a "1 view" photo / video / voice is NOT an image / video / voice violation — only .antionceview may remove it
  const viewOnce = isViewOnce(raw);
  for (const name of active) {
    const def = FEATURES[name];
    if (!def.detect) continue;
    if (viewOnce && MEDIA_ANTI.has(name)) continue;
    let hit = false;
    try { hit = def.detect(ctx); } catch (_) {}
    if (hit) {
      // last safety net before punishing: ask WhatsApp again (cache bypassed) — admins / the group owner / bot owners are NEVER touched
      try {
        groups.invalidate(jid);
        const fresh = await groups.meta(sock, jid);
        const a2 = groups.find(fresh.participants, sender, msg.key.participantAlt);
        const ids2 = groups.identities(fresh.participants, sender, msg.key.participantAlt);
        const creator = fresh.owner && num(fresh.owner);
        if (groups.isAdminP(a2) || (creator && ids2.has(creator)) || [...ids2].some((x) => config.isOwnerNumber(x))) return false;
      } catch (_) { /* keep the first decision */ }
      await punish(sock, sessionId, jid, sender, name, { deleteKey: msg.key });
      return true;
    }
  }
  return false;
};

/* ------------------------------------------------------------------ */
/* promote / demote events                                             */
/* ------------------------------------------------------------------ */

const revertCounts = new Map(); // `${jid}:${name}` -> timestamps, caps a runaway loop of auto promote/demote
const within5min = (jid, name) => {
  const key = `${jid}:${name}`; const now = Date.now();
  const arr = (revertCounts.get(key) || []).filter((t) => now - t < 5 * 60 * 1000);
  if (arr.length >= 4) { revertCounts.set(key, arr); return false; }
  arr.push(now); revertCounts.set(key, arr); return true;
};

const onParticipants = async (sock, sessionId, event) => {
  const jid = event.id;
  groups.invalidate(jid);
  const { action, author } = event;
  if (action !== 'promote' && action !== 'demote') return;

  const name = action === 'promote' ? 'antipromote' : 'antidemote';
  const g = store.group(sessionId, jid);
  const mode = g.anti[name]?.mode;
  if (!mode || mode === 'off' || !author) return;

  groups.invalidate(jid); // force a FRESH fetch: a cached copy taken right before this event can misname the creator
  let md;
  try { md = await groups.meta(sock, jid); } catch (_) { return; }
  if (!groups.botAdmin(sock, md.participants)) return;

  const authorIds = groups.identities(md.participants, author);
  const botNums = groups.botIds(sock).map(num);
  if (botNums.some((b) => authorIds.has(b))) return; // our own revert
  // only the GROUP's own owner (creator) and the bot itself may promote / demote while this is ON — everyone else, reverted + demoted.
  // when the creator can NOT be confirmed (md.owner missing, as happens for some community-linked / old groups), do nothing rather than
  // guess — guessing wrong here is what randomly re-promotes or demotes a real member, so "unsure" must mean "leave it alone".
  const creatorNum = md.owner ? num(md.owner) : null;
  const authorP = groups.find(md.participants, author);
  const isCreator = (creatorNum && authorIds.has(creatorNum)) || (authorP && authorP.admin === 'superadmin');
  if (isCreator) return;
  if (!creatorNum) { console.error(`[anti] ${name}: could not confirm the real group owner of ${jid}, skipping the auto-revert to be safe`); return; }
  if (!within5min(jid, name)) return; // breaker: never more than 4 auto-reverts per group / feature / 5 minutes

  const targets = (event.participants || []).map((p) => (typeof p === 'string' ? p : p.id)).filter(Boolean)
    .filter((t) => !(name === 'antidemote' && botNums.includes(num(t))));

  // 1) undo the role change on the target (back to how it was)
  if (targets.length) {
    try { await sock.groupParticipantsUpdate(jid, targets, action === 'promote' ? 'demote' : 'promote'); } catch (_) {}
  }
  // 2) the one who tried it loses their own admin role too (not removed from the group)
  let authorDemoted = false;
  if (authorP && authorP.admin) {
    try { await sock.groupParticipantsUpdate(jid, [author], 'demote'); authorDemoted = true; } catch (_) {}
  }
  groups.invalidate(jid);

  // 3) explain: this was not allowed
  const lang = langOf(sessionId);
  const verb = action === 'promote' ? (lang === 'bn' ? 'প্রোমোট' : 'promote') : (lang === 'bn' ? 'ডিমোট' : 'demote');
  const text = lang === 'bn'
    ? `⚠️ *অনুমোদিত নয়!*\n@${num(author)} কাউকে ${verb} করার চেষ্টা করেছে — এটা অনুমোদিত নয়।\nশুধু *গ্রুপ owner* এবং *বট* ${verb} করতে পারবে।${authorDemoted ? '\n\n🔻 তাই @' + num(author) + '-কে admin থেকে নামিয়ে দেওয়া হলো।' : ''}`
    : `⚠️ *Not allowed!*\n@${num(author)} tried to ${verb} someone — this is not permitted here.\nOnly the *group owner* and the *bot* may ${verb}.${authorDemoted ? '\n\n🔻 So @' + num(author) + ' was removed from admin.' : ''}`;
  await say(sock, jid, text, author);
};

/* ------------------------------------------------------------------ */
/* command factory                                                     */
/* ------------------------------------------------------------------ */

// command factory — every response is language-aware. Bangla mode renders the
// full status / usage / errors in Bangla and wraps Bangla lines in * (bold).
const makeAnti = (name) => {
  const def = FEATURES[name];

  return {
    name,
    category: 'protection',
    description: `${name} on | off | warn | kick | set | setwarn | setkick`,
    run: async (ctx) => {
      const { sock, jid, sender, send, args, raw, sessionId } = ctx;
      const tag = `@${num(sender)}`;
      const me = [sender];
      const lang = langOf(sessionId);
      const bn = lang === 'bn';
      const n = sc(name);
      // wrap text in Bangla-bold when the session is in Bangla mode
      const out = (text, extra) => send({ text: bn ? bold(text) : text, ...(extra || {}) });
      const headBn = () => `🛡️ ${name}`;
      const H = bn ? headBn() : head(name);
      const modeBn = (m) => (bn ? (m === 'off' ? 'বন্ধ' : m) : modeLabel(m));

      if (!ctx.isGroup) {
        return out(bn ? '👥 এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যায়! ❌' : `👥 ${sc('this command can only be used in groups!')} ❌`);
      }

      groups.invalidate(jid);
      let md;
      try { md = await groups.meta(sock, jid); } catch (_) {
        return out(bn ? '⚠️ গ্রুপ তথ্য পড়া যায়নি, আবার চেষ্টা করুন!' : `⚠️ ${sc('could not read group info, try again!')}`);
      }

      const ids = groups.identities(md.participants, sender, ctx.msg.key.participantAlt);
      const isAdmin = groups.isAdminP(groups.find(md.participants, sender, ctx.msg.key.participantAlt));
      const allowed = ctx.isOwner || isAdmin || [...ids].some((x) => config.isOwnerNumber(x));

      if (!allowed) {
        return out(bn ? `🔒 হেই ${tag}! এটি শুধু ওনারের কমান্ড! ❌` : `🔒 ${sc('hey')} ${tag}! ${sc('this is an owner-only command!')} ❌`, { mentions: me });
      }
      if (!groups.botAdmin(sock, md.participants)) {
        return out(bn ? `⚠️ হেই ${tag}! বট অ্যাডমিন হতে হবে এই কমান্ড ব্যবহার করতে! 🔒` : `⚠️ ${sc('hey')} ${tag}! ${sc('bot must be an admin to use this command!')} 🔒`, { mentions: me });
      }

      const g = store.group(sessionId, jid);
      const cfg = (g.anti[name] = g.anti[name] || { mode: 'off', msgs: {} });
      cfg.msgs = cfg.msgs || {};
      const sub = (args[0] || '').toLowerCase();
      const body = (raw || '').replace(/^\S+\s*/, '').trim(); // text after the sub command, newlines kept

      if (name === 'antilink' && g.antilinkLock && sub && sub !== 'status') {
        return out(`🔒 ${H} ${sc('is locked: always ON + kick in this group')}\n💡 ${sc('the owner can unlock it with')} .anti unlock`);
      }

      const MODES = { on: 'delete', enable: 'delete', warn: 'warn', kick: 'kick' };
      if (MODES[sub]) {
        const next = MODES[sub];
        // plain "on" never overrides a mode that is already active
        if (cfg.mode !== 'off' && (next === 'delete' || cfg.mode === next)) {
          return out(bn
            ? `${H} ইতিমধ্যে চালু আছে! ✅\n⚙️ মোড ➜ ${modeBn(cfg.mode)}\n💡 .${name} warn · kick দিন মোড পরিবর্তন করতে`
            : `${H} ${sc('is already enabled!')} ✅\n⚙️ ${sc('mode')} ➜ ${modeLabel(cfg.mode)}\n💡 .${name} ${sc('warn · kick to change the mode')}`);
        }
        cfg.mode = next;
        store.save(sessionId);
        return out(bn
          ? `${H} ${cfg.mode === next && sub !== 'on' && sub !== 'enable' ? 'মোড পরিবর্তন হয়েছে!' : 'চালু হয়েছে!'} ✅\n⚙️ মোড ➜ ${modeBn(cfg.mode)} মোড সক্রিয়! ✅`
          : `${H} ${sc(cfg.mode === next && sub !== 'on' && sub !== 'enable' ? 'mode changed!' : 'has been enabled!')} ✅\n⚙️ ${sc('mode')} ➜ ${modeLabel(cfg.mode)} ${sc('mode active!')} ✅`);
      }

      if (['off', 'disable'].includes(sub)) {
        if (cfg.mode === 'off') {
          return out(bn
            ? `${H} ইতিমধ্যে বন্ধ আছে! ❌\n💡 .${name} on দিন চালু করতে।`
            : `${H} ${sc('is already disabled!')} ❌\n💡 ${sc(`use .${name} on to enable it.`)}`);
        }
        cfg.mode = 'off';
        store.save(sessionId);
        return out(bn
          ? `${H} বন্ধ হয়েছে! ❌\n⚙️ মোড ➜ বন্ধ`
          : `${H} ${sc('has been disabled!')} ❌\n⚙️ ${sc('mode')} ➜ ${sc('off')}`);
      }

      // set -> delete message | setwarn -> warn message | setkick -> kick message
      // each one also switches the anti to that mode automatically
      const SETTERS = { set: 'delete', setwarn: 'warn', setkick: 'kick' };
      if (SETTERS[sub]) {
        const kind = SETTERS[sub];
        if (body) cfg.msgs[kind] = body;
        cfg.mode = kind;
        store.save(sessionId);

        const shown = cfg.msgs[kind]
          ? render(cfg.msgs[kind], sender, kind === 'warn' ? 1 : 0)
          : kind === 'warn' ? defaultWarn(def, sender, 1, lang) : kind === 'kick' ? defaultKick(def, sender, lang) : defaultDelete(def, sender, lang);

        const kindBn = { delete: 'ডিলিট', warn: 'সতর্কতা', kick: 'কিক' }[kind];
        return out(bn
          ? `${H} ${kindBn} মেসেজ ${body ? 'আপডেট হয়েছে' : 'সক্রিয়'}! ✅\n⚙️ মোড ➜ ${modeBn(cfg.mode)} ✅\n💬 ${shown}\n\n💡 .${name} ${sub} <মেসেজ>`
          : `${H} ${sc(`${kind} message ${body ? 'updated' : 'active'}!`)} ✅\n⚙️ ${sc('mode')} ➜ ${modeLabel(cfg.mode)} ✅\n💬 ${shown}\n\n💡 .${name} ${sub} ${sc('<message>')}`,
          { mentions: me });
      }

      // no / unknown sub command -> status + usage
      return out(bn
        ? [
            `${H} স্ট্যাটাস`,
            `⚙️ মোড ➜ ${cfg.mode === 'off' ? 'বন্ধ ❌' : `${modeBn(cfg.mode)} ✅`}`,
            '',
            `💡 .${name} on · off · warn · kick`,
            `💡 .${name} set · setwarn · setkick <মেসেজ>`
          ].join('\n')
        : [
            `${H} ${sc('status')}`,
            `⚙️ ${sc('mode')} ➜ ${cfg.mode === 'off' ? `${sc('off')} ❌` : `${modeLabel(cfg.mode)} ✅`}`,
            '',
            `💡 .${name} ${sc('on · off · warn · kick')}`,
            `💡 .${name} ${sc('set · setwarn · setkick <message>')}`
          ].join('\n'));
    }
  };
};

module.exports = { makeAnti, scan, onParticipants, FEATURES, NAMES, langOf };
