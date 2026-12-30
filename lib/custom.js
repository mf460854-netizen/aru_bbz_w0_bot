// Global customization: ONE menu image / reply card / bot name / design for ALL connected bots.
// Only the master owner can change it (Telegram customize panel, no password).
const fs = require('fs');
const path = require('path');
const config = require('../config');
const store = require('./store');
const media = require('./media');
const { sc, num } = require('./util');

const DIR = path.join(__dirname, '..', 'data', 'custom');
const TTL = 3 * 60 * 1000; // how long the bot waits for the answer to a prompt
const pending = new Map();

// ONE shared design for EVERY connected bot: all settings live under the fixed id GLOBAL,
// so when the master owner changes something (Telegram customize panel) it changes on all bots at once.
const GLOBAL = '_global';

const data = () => {
  const db = store.load(GLOBAL);
  if (!db.custom) db.custom = {};
  return db.custom;
};

const update = (id, patch) => {
  Object.assign(data(), patch);
  store.save(GLOBAL);
};

/* ---------- values ---------- */

const ownBotName = (id) => data(id).botName || '';
// a premium owner's .mybotname override (one connected number) wins over the shared/global name below
const botName = (id) => { try { const own = require('./sessioncustom').name(id); if (own) return own; } catch (_) {} return ownBotName(id) || config.botName; };

const card = (id) => {
  const c = data(id).card || {};
  return { number: c.number || '', name: c.name || '' };
};

const replyEnabled = (id) =>
  typeof data(id).replyEnabled === 'boolean' ? data(id).replyEnabled : config.replyCard.enabled;

const imageFile = () => path.join(DIR, `${GLOBAL}-menu.jpg`);

const menuImage = (id) => {
  try {
    return data(id).menuImage ? fs.readFileSync(imageFile(id)) : null;
  } catch (_) {
    return null;
  }
};

/* ---------- setters ---------- */

const setBotName = (id, name) => update(id, { botName: name });
const setCard = (id, number, name) => update(id, { card: { number, name } });
const setReplyEnabled = (id, on) => update(id, { replyEnabled: Boolean(on) });

const setMenuImage = (id, buffer) => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(imageFile(id), buffer);
  update(id, { menuImage: true });
};

/* ---------- extra customizable fields (Telegram customize panel) ---------- */

const menuDesign = (id) => (typeof data(id).menuDesign === 'number' ? data(id).menuDesign : require('./menu-designs').defaultDesign);
const description = (id) => data(id).description || '';
const channelLink = (id) => data(id).channelLink || '';
const ownerName = (id) => data(id).ownerName || '';
const prefixOverride = (id) => data(id).prefix || '';
const lang = (id) => data(id).lang || 'en';

const videoFile = () => path.join(DIR, `${GLOBAL}-menu.mp4`);

const menuVideo = (id) => {
  try {
    return data(id).menuVideo ? fs.readFileSync(videoFile(id)) : null;
  } catch (_) {
    return null;
  }
};

const setMenuDesign = (id, n) => update(id, { menuDesign: Number(n) || 0 });
const setDescription = (id, v) => update(id, { description: String(v || '').slice(0, 400) });
const setChannelLink = (id, v) => update(id, { channelLink: String(v || '').slice(0, 200) });
const setOwnerName = (id, v) => update(id, { ownerName: String(v || '').slice(0, 40) });
const setPrefix = (id, v) => update(id, { prefix: String(v || '').slice(0, 3) });
const setLang = (id, v) => update(id, { lang: ['bn', 'en', 'hn'].includes(v) ? v : 'en' });

/* ---------- full reply-card customization (number / name / owner / channel / group) ---------- */
const cardName = (id) => (data(id).card && data(id).card.name) || '';
const cardNumber = (id) => (data(id).card && data(id).card.number) || '';
const ownerNumber = (id) => data(id).ownerNumber || '';
const groupLink = (id) => data(id).groupLink || '';
// merge a single card field without losing the other
const setCardName = (id, name) => { const c = data(id).card || {}; update(id, { card: { ...c, name: String(name || '').slice(0, 30) } }); };
const setCardNumber = (id, number) => { const digits = String(number || '').replace(/\D/g, ''); const c = data(id).card || {}; update(id, { card: { ...c, number: digits } }); };
const setOwnerNumber = (id, v) => update(id, { ownerNumber: String(v || '').replace(/\D/g, '').slice(0, 15) });
const setGroupLink = (id, v) => update(id, { groupLink: String(v || '').slice(0, 200) });

const setMenuVideo = (id, buffer) => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(videoFile(id), buffer);
  update(id, { menuVideo: true });
};

/* ---------- owners (3), footer text, funny replies, welcome picture ---------- */
const MASTER = require('../config/master');
const DEFAULT_OWNERS = config.owners.map((o) => ({ ...o }));
const DEFAULT_MASTER = { number: config.owner.number, display: config.owner.display, name: config.owner.name };

// push the saved owners into the live config (owner command, menu, greetings, owner-only checks)
const MAX_OWNERS = 10;
// config.owners is rebuilt from the saved list every time it changes: defaults (1-4) first, then any extra owner (5-10) added from the panel
const applyOwners = () => {
  const saved = data().owners || [];
  const len = Math.max(DEFAULT_OWNERS.length, saved.length);
  const built = [];
  for (let i = 0; i < Math.min(len, MAX_OWNERS); i++) {
    const def = DEFAULT_OWNERS[i];
    const sv = saved[i];
    if (!sv && !def) continue; // a removed extra slot
    built.push({ name: (sv && sv.name) || (def && def.name) || `ᴏᴡɴᴇʀ ${i + 1}`, number: (sv && sv.number) || (def && def.number) || '', role: (sv && sv.role) || (def && def.roleEn) || (def && def.role) || 'Owner' });
  }
  if (built.length) built[0].number = MASTER.number; else built.unshift({ name: MASTER.name, number: MASTER.number, role: MASTER.role });
  config.owners.length = 0;
  config.owners.push(...built.filter((o) => o.number));
  config.owner.number = MASTER.number; // the master owner can never be replaced
  config.owner.display = (saved[0] && saved[0].name) || DEFAULT_MASTER.display;
  config.owner.name = config.owner.display;
};
const setOwner = (id, index, name, number, role) => {
  const list = [...(data().owners || [])];
  while (list.length <= index) list.push(null);
  const cur = list[index] || {};
  list[index] = { name: name ? String(name).slice(0, 40) : cur.name, number: index === 0 ? MASTER.number : (number ? String(number).replace(/\D/g, '').slice(0, 15) : cur.number), role: role ? String(role).slice(0, 40) : cur.role };
  update(id, { owners: list });
  applyOwners();
};
const removeOwner = (id, index) => {
  if (index < DEFAULT_OWNERS.length) return false; // the first 4 are permanent, only editable
  const list = [...(data().owners || [])];
  if (list[index]) { list[index] = null; update(id, { owners: list }); applyOwners(); }
  return true;
};
const ownerCount = () => Math.max(DEFAULT_OWNERS.length, (data().owners || []).length);
const poweredBy = () => data().poweredBy || '';
const setPoweredBy = (id, v) => update(id, { poweredBy: String(v || '').slice(0, 40) });
const funnyOn = () => data().funny !== false;
const setFunny = (id, on) => update(id, { funny: Boolean(on) });
/* ---------- intro (.intro / .setintro): text + picture + video + voice note, shared by all bots ---------- */
const INTRO_DEFAULT = `╭─ׂ┄─̇─̣┄─̇─̣─᛭
│ 🎀 ᴍʏ ɪɴᴛʀᴏ 🎀
│─̇─̣┄┄┄┄┄┄┄┄┄┄┄─̇─̣
│ 👑 ɴᴀᴍᴇ : ᴀʀɪʏᴀɴ ʙʙᴢ
│ 🇧🇩 ғʀᴏᴍ : ʙᴀɴɢʟᴀᴅᴇsʜ
│ 🔥 ᴅɪsᴛʀɪᴄᴛ : ᴄʜɪᴛᴛᴀɢᴏɴɢ
│ 💼 ᴡᴏʀᴋ : ᴊᴏʙ
│ 🩸 ʙʟᴏᴏᴅ : ᴏ+
│ 👑 ʀᴇʟᴀᴛɪᴏɴsʜɪᴘ : sɪɴɢʟᴇ
│ 😈 ᴀᴛᴛɪᴛᴜᴅᴇ : 1000%
│ 🤖 ʟᴏᴠᴇ : ʙᴏᴛ
│ 🎮 ʜᴏʙʙʏ : ᴅᴇᴠᴇʟᴏᴘɪɴɢ + ɢᴀᴍɪɴɢ
│ 🔫 ғᴀᴠ ɢᴀᴍᴇ : ғғ / ᴘᴜʙɢ
│ 🤤 ғᴀᴠ ғᴏᴏᴅ : ʙɪʀɪʏᴀɴɪ
│ ❤️ ʙᴇsᴛ ғʀɪᴇɴᴅ : sᴀʟᴍᴀɴ
│ 🚀 ᴅʀᴇᴀᴍ : ʙɪɢ ᴅᴇᴠᴇʟᴏᴘᴇʀ
╰┄─̣┄─̇─̣┄─̇─̣─᛭

🌐 ᴍʏ ᴡᴏʀʟᴅ : https://rsariyan-3ee3f8.pages.dev

> *✦ ᴇɴᴊᴏʏ ʏᴏᴜʀ ᴅᴀʏ 💖 ✦*`;
const INTRO_PIC = path.join(__dirname, '..', 'assets', 'intro-default.jpg');
const introFile = (kind) => path.join(DIR, `${GLOBAL}-intro.${kind === 'image' ? 'jpg' : kind === 'video' ? 'mp4' : 'ogg'}`);

const introText = () => data().introText || INTRO_DEFAULT;
const setIntroText = (id, v) => update(id, { introText: String(v || '').slice(0, 3000) });
const introMedia = (kind) => {
  try {
    if (kind === 'image' && !data().introImage) return fs.readFileSync(INTRO_PIC); // the default picture
    return data()[`intro${kind[0].toUpperCase()}${kind.slice(1)}`] ? fs.readFileSync(introFile(kind)) : null;
  } catch (_) { return null; }
};
const setIntroMedia = (id, kind, buffer) => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(introFile(kind), buffer);
  update(id, { [`intro${kind[0].toUpperCase()}${kind.slice(1)}`]: true });
};
const delIntroMedia = (id, kind) => {
  try { fs.rmSync(introFile(kind), { force: true }); } catch (_) {}
  update(id, { [`intro${kind[0].toUpperCase()}${kind.slice(1)}`]: false });
};
const resetIntro = (id) => {
  for (const k of ['image', 'video', 'audio']) { try { fs.rmSync(introFile(k), { force: true }); } catch (_) {} }
  const c = data(); delete c.introText; delete c.introImage; delete c.introVideo; delete c.introAudio; store.save(GLOBAL);
};
const introHas = (kind) => Boolean(data()[`intro${kind[0].toUpperCase()}${kind.slice(1)}`]);

const mediaLink = (key) => (data().mediaLinks || {})[key] || '';
const setMediaLink = (id, key, url) => { const m = { ...(data().mediaLinks || {}) }; if (url) m[key] = String(url).trim().slice(0, 600); else delete m[key]; update(id, { mediaLinks: m }); };
const setMode = (id, mode) => { config.mode = mode === 'private' ? 'private' : 'public'; update(id, { mode: config.mode }); };
try { const m = data().mode; if (m === 'private' || m === 'public') config.mode = m; } catch (_) {}
// group bans (from the Telegram panel, by jid) — affects EVERY connected number, bot leaves on sight
const bannedGroups = () => data().bannedGroups || [];
const isGroupBanned = (jid) => bannedGroups().includes(jid);
const banGroup = (id, jid) => { const l = [...new Set([...bannedGroups(), jid])]; update(id, { bannedGroups: l }); };
const unbanGroup = (id, jid) => { update(id, { bannedGroups: bannedGroups().filter((j) => j !== jid) }); };

const privateNoticeOn = () => data().privateNotice !== false;
const setPrivateNotice = (id, on) => update(id, { privateNotice: Boolean(on) });
const welcomeCardOn = () => data().welcomeCard !== false;
const setWelcomeCard = (id, on) => update(id, { welcomeCard: Boolean(on) });
const WELCOME_STYLES = require('./welcomecard').STYLES; // classic, royal, gold, nx, kakashi2 ...
const welcomeStyle = (id) => (WELCOME_STYLES.includes(data(id).welcomeStyle) ? data(id).welcomeStyle : 'classic');
const setWelcomeStyle = (id, style) => update(id, { welcomeStyle: WELCOME_STYLES.includes(style) ? style : 'classic' });
const nextWelcomeStyle = (id) => { const i = WELCOME_STYLES.indexOf(welcomeStyle(id)); return WELCOME_STYLES[(i + 1) % WELCOME_STYLES.length]; };
const welcomeNote = () => data().welcomeNote || '';
const setWelcomeNote = (id, v) => update(id, { welcomeNote: String(v || '').slice(0, 300) });
try { applyOwners(); } catch (_) { /* store not ready yet */ }

// back to the defaults from .env
const reset = (id) => {
  try { fs.rmSync(imageFile(id), { force: true }); } catch (_) {}
  try { fs.rmSync(videoFile(id), { force: true }); } catch (_) {}
  const c = data(id);
  delete c.botName;
  delete c.card;
  delete c.menuImage;
  delete c.menuVideo;
  delete c.menuDesign;
  delete c.description;
  delete c.channelLink;
  delete c.ownerName;
  delete c.ownerNumber;
  delete c.groupLink;
  delete c.prefix;
  delete c.lang;
  delete c.replyEnabled;
  delete c.owners;
  delete c.poweredBy;
  delete c.funny;
  delete c.welcomeCard;
  delete c.welcomeStyle;
  delete c.privateNotice;
  delete c.mediaLinks;
  delete c.welcomeNote;
  store.save(GLOBAL);
  applyOwners();
};

/* ---------- prompts: the next message of the same person in the same chat is the answer ---------- */

const keyOf = (sessionId, jid, sender) => `${sessionId}|${num(jid)}|${num(sender)}`;

const ask = (ctx, type, step = '') =>
  pending.set(keyOf(ctx.sessionId, ctx.jid, ctx.sender), { type, step, data: {}, at: Date.now() });

const validNumber = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? digits : '';
};

const texts = {
  askImage: () => `🖼️ ${sc('send me a picture now')}\n♡ ${sc('it becomes your menu image.')}`,
  askNumber: () => `💌 ${sc('send the reply card number')}\n♡ ${sc('example')} ➜ 8801XXXXXXXXX`,
  badNumber: () => `⚠️ ${sc('invalid number, send again (digits only, with country code).')}`,
  askCardName: () => `💌 ${sc('now send the reply card name')}`,
  askName: () => `✏️ ${sc('send the new bot name')}`,
  doneImage: () => `✅ ${sc('menu image updated!')}\n♡ ${sc('type')} ${config.prefix}${sc('menu')} ${sc('to see it.')}`,
  doneCard: (number, name) => `✅ ${sc('reply card updated!')}\n📱 ${number}\n👤 ${name}`,
  doneName: (name) => `✅ ${sc('bot name updated!')}\n✨ ${name}`
};

// called for every incoming message; returns true when the message was the answer to a prompt
const consume = async ({ msg, jid, sender, sessionId, text, reply }) => {
  const key = keyOf(sessionId, jid, sender);
  const item = pending.get(key);
  if (!item) return false;
  if (Date.now() - item.at > TTL) {
    pending.delete(key);
    return false;
  }
  // typing a command cancels the prompt and the command runs normally
  if (text && text.startsWith(config.prefix)) {
    pending.delete(key);
    return false;
  }

  if (item.type === 'image') {
    const file = await media.fromMessage(msg.message);
    if (!file || file.type !== 'image') return false;
    setMenuImage(sessionId, file.buffer);
    pending.delete(key);
    await reply(texts.doneImage());
    return true;
  }

  const value = String(text || '').trim();
  if (!value) return false;

  if (item.type === 'name') {
    const name = value.slice(0, 30);
    setBotName(sessionId, name);
    pending.delete(key);
    await reply(texts.doneName(name));
    return true;
  }

  if (item.type === 'card') {
    if (item.step === 'number') {
      const number = validNumber(value);
      if (!number) {
        await reply(texts.badNumber());
        return true;
      }
      item.data.number = number;
      item.step = 'name';
      item.at = Date.now();
      await reply(texts.askCardName());
      return true;
    }
    const name = value.slice(0, 30);
    setCard(sessionId, item.data.number, name);
    pending.delete(key);
    await reply(texts.doneCard(item.data.number, name));
    return true;
  }

  return false;
};

module.exports = {
  bannedGroups, isGroupBanned, banGroup, unbanGroup,
  setMode,
  mediaLink, setMediaLink,
  introText, setIntroText, introMedia, setIntroMedia, delIntroMedia, resetIntro, introHas, INTRO_DEFAULT,
  privateNoticeOn, setPrivateNotice, setOwner, removeOwner, ownerCount, MAX_OWNERS, applyOwners, poweredBy, setPoweredBy, funnyOn, setFunny, welcomeCardOn, nextWelcomeStyle, setWelcomeCard, welcomeStyle, setWelcomeStyle, welcomeNote, setWelcomeNote,
  botName, ownBotName, card, cardName, cardNumber, replyEnabled, menuImage, menuVideo,
  menuDesign, description, channelLink, ownerName, ownerNumber, groupLink, prefixOverride, lang,
  setBotName, setCard, setCardName, setCardNumber, setReplyEnabled, setMenuImage, setMenuVideo,
  setMenuDesign, setDescription, setChannelLink, setOwnerName, setOwnerNumber, setGroupLink, setPrefix, setLang,
  reset, ask, consume, validNumber, texts
};
