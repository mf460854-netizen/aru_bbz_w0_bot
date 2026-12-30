// Central look of the whole bot:  ╭─❀ title メ ❒  /  ❏◦ ➫ line  /  ╰─✆ _ᴘᴏᴡᴇʀᴇᴅ ʙʏ : …_ メ ❒
// Every plain-text message the bot sends is wrapped by `auto()` (hooked into sock.sendMessage),
// and the new-style replies (ping, not found, errors …) are built with `box()` + funny lines.
const config = require('../config');
const { sc, num } = require('./util');

const RAW = '\u200b'; // invisible marker at the start of a text = "send exactly as written, do not wrap"
const DEFAULT_POWERED = process.env.POWERED_BY || 'ʀᴀᴅ sᴋʏ';
const powered = () => { try { return require('./custom').poweredBy() || DEFAULT_POWERED; } catch (_) { return DEFAULT_POWERED; } };

const nameOf = (sid) => {
  try { return require('./custom').botName(sid); } catch (_) { return config.botName; }
};

const header = (title) => `╭─❀ ${title} メ ❒`;
const footer = () => `╰─✆ _ᴘᴏᴡᴇʀᴇᴅ ʙʏ : ${powered()}_ メ ❒`;
const row = (line) => (line === '' || line == null ? '❏◦ ➫' : `❏◦ ➫ ${line}`);

// box('⚡ ᴘɪɴɢ ᴘᴏɴɢ', ['sᴛᴀᴛᴜs : ᴏɴʟɪɴᴇ', '', 'ʜᴇʏ!'])
const box = (title, lines = []) => [header(title), ...lines.map(row), footer()].join('\n');

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------- funny line pools (Banglish, small caps — same flavour as the ping / not-found cards) ---------- */
const FUNNY = {
  notFound: [
    ['ᴇɪ ᴄᴏᴍᴍᴀɴᴅᴛᴀ ʙᴏᴛᴇ ɴᴀɪ ʀᴇ!', 'ᴜʟᴛᴀ ᴘᴀʟᴛᴀ ᴅɪs ɴᴀ!'],
    ['ᴋᴀᴋᴀsʜɪ ᴇɪ ᴊᴜᴛsᴜ ᴊᴀɴᴇ ɴᴀ! 🥷', 'ᴀɢᴇ ᴍᴇɴᴜ ᴅᴇᴋʜ!'],
    ['ᴛᴏʀ ᴛʏᴘɪɴɢ ᴇʀ sᴘᴇᴇᴅ ᴀᴍᴀʀ ʙᴜᴅᴅʜɪʀ ᴄʜᴇʏᴇ ғᴀsᴛ!', 'ᴋɪɴᴛᴜ ᴄᴏᴍᴍᴀɴᴅ ᴛᴀ ᴠᴜʟ 😂']
  ],
  owner: [
    ['ᴏɪ ᴍᴀᴍᴀ! ᴇᴛᴀ ᴏᴡɴᴇʀ ᴇʀ ᴊɪɴɪs 😎', 'ᴛᴏʀ ʟᴀɢʙᴇ ɴᴀ!'],
    ['ᴏᴡɴᴇʀ ᴏɴʟʏ ᴢᴏɴᴇ! 🚫', 'ᴘʀᴇᴍ ʟɪʟᴀ ʙᴀᴅᴇ ᴅᴇ ʀᴇ!'],
    ['ʙʜᴀɪ ᴇᴛᴀ ᴏɴʟʏ ᴍᴏʙᴀɪʟ ᴏᴡɴᴇʀ ᴇʀ!', 'ᴛᴜɪ ᴛᴏ sᴀᴅʜᴀʀᴏɴ ᴍᴀɴᴜs 😹']
  ],
  admin: [
    ['ᴀᴅᴍɪɴ ᴊᴏɴᴏ ʀᴏᴏᴍ ʀᴇsᴇʀᴠᴇᴅ! 🔒', 'ᴛᴜɪ ᴀᴅᴍɪɴ ɴᴀ ʀᴇ ʙʜᴀɪ 😂'],
    ['ᴀᴅᴍɪɴ ʙᴏᴅʜᴏ ʜᴏʏᴇ ᴀᴀsʜᴀʀ ᴀɢᴇ ᴀᴅᴍɪɴ ʜᴏ!']
  ],
  botAdmin: [
    ['ᴀᴍᴀᴋᴇ ᴀɢᴇ ᴀᴅᴍɪɴ ʙᴀɴᴀ ʀᴇ!', 'ʙɪɴᴀ ᴘᴏᴡᴇʀ ᴇ ɴɪɴᴊᴀ ᴏ ᴋɪᴄʜᴜ ᴋᴏʀᴛᴇ ᴘᴀʀᴇ ɴᴀ! 🥷']
  ],
  group: [
    ['ᴇɪ ᴄᴏᴍᴍᴀɴᴅ ɢʀᴏᴜᴘ ᴇʀ ᴊᴏɴɴᴏ!', 'ɪɴʙᴏx ᴇ ᴋᴏɪ ᴊᴀɪʙᴏ? 😂']
  ],
  error: [
    ['ᴏʜ ɴᴏ! ᴊᴜᴛsᴜ ғᴀɪʟ ʜᴏʏᴇ ɢᴇʟᴏ 💥', 'ᴀʙᴀʀ ᴇᴋʙᴀʀ ᴛʀʏ ᴋᴏʀ!'],
    ['ʙᴏᴛ ᴇʀ ᴍᴀᴛʜᴀ ᴇʀ ᴛᴀʀ ᴘᴏʀᴇ ɢᴇʟᴏ 😵', 'ᴀʙᴀʀ ᴄʜᴇsᴛᴀ ᴋᴏʀ!']
  ],
  usage: [
    ['ᴇʙᴀʀ ᴅᴇᴋʜᴀʏ ᴅɪʟᴇ ʏᴜsᴀɢᴇ! 🥱'],
    ['ᴀʀᴇ ʙʜᴀɪ ᴊᴏsʜ ᴅᴀᴏ ᴛᴏ! 😂']
  ]
};
const funny = (kind) => {
  let on = true;
  try { on = require('./custom').funnyOn(); } catch (_) {}
  return on ? pick(FUNNY[kind] || FUNNY.error) : [];
};

const tagOf = (jid) => `@${num(jid)}`;

/* ---------- ready-made cards ---------- */
const notFoundCard = (sender) =>
  box('❌ ᴄᴏᴍᴍᴀɴᴅ ɴᴏᴛ ғᴏᴜɴᴅ', [
    'sᴛᴀᴛᴜs : ɴᴏᴛ ғᴏᴜɴᴅ',
    `ᴜsᴇʀ : ${tagOf(sender)}`,
    '',
    ...funny('notFound'),
    `${config.prefix}ᴍᴇɴᴜ ʟɪᴋʜᴇ ᴅᴇᴋʜᴇ ɴᴇ! 😂`
  ]);

// shown to everybody except the owners while the bot is in PRIVATE mode (switch: .privatenotice on / off)
const privateCard = () =>
  box('🖕🏼 ʙᴏᴛ ᴘʀɪᴠᴀᴛᴇ 🖕🏼', [
    'ғʀᴇᴇ ʙᴏᴛ ᴘᴀɪᴄᴏs ɴᴀᴋɪ?',
    'ʙᴏᴛ ᴘʀɪᴠᴀᴛᴇ ᴋᴏʀᴀ ʀᴀᴋʜsɪ!',
    'ᴄᴏᴍᴍᴀɴᴅ ᴅɪʟᴇ ᴅʜᴜʏᴇ ᴅɪʙᴇ!',
    'ʙᴇsʜɪ ᴘᴀᴋɴᴀᴍɪ ᴋᴏʀʟᴇ',
    'ᴋʜᴇʟᴀ ᴋʜᴏᴛᴏᴍ! ☠️🔪'
  ]);

// a group-only command used in a private chat (or the bot's inbox)
const groupFirstCard = (sender) =>
  box('👥 ᴀɢᴇ ɢʀᴏᴜᴘ ᴇ ᴀᴅᴅ ᴋᴏʀᴏ', [
    `ᴜsᴇʀ : ${tagOf(sender)}`,
    '',
    'ᴀɢᴇ ᴀᴘɴᴀʀ ɢʀᴏᴜᴘ ᴇ ᴀᴍᴀᴋᴇ ᴀᴅᴍɪɴ ᴅɪʏᴇ ᴀᴅᴅ ᴋᴏʀᴜɴ,',
    'ᴛᴀʀᴘᴏʀ ᴄᴏᴍᴍᴀɴᴅ ᴅɪɴ! 🥷',
    '',
    'আগে আপনার গ্রুপে অ্যাডমিন দিয়ে বট অ্যাড করুন, তারপর কমান্ড দিন'
  ]);

const pingingText = () => `${RAW}_ᴘɪɴɢɪɴɢ..... 🐱_`;

const pingCard = (ms, sender) =>
  box('⚡ ᴘɪɴɢ ᴘᴏɴɢ', [
    'sᴛᴀᴛᴜs : ᴏɴʟɪɴᴇ',
    `sᴘᴇᴇᴅ : ${ms}ᴍs`,
    `ᴜsᴇʀ : ${tagOf(sender)}`,
    '',
    'ʙᴏᴛ ᴅᴏᴜʀᴀɪᴛᴇsᴇ ʀᴇ!',
    'ᴛᴏʀ ɴᴇᴛ ᴇʀ ᴛʜᴇᴋᴇ ᴏ ғᴀsᴛ! 😂',
    'ᴋᴀᴋᴀsʜɪ ᴀʟᴡᴀʏs ғᴀsᴛ!'
  ]);

const denyCard = (kind, sender) =>
  box(kind === 'group' ? '👥 ɢʀᴏᴜᴘ ᴏɴʟʏ' : kind === 'botAdmin' ? '⚠️ ɴᴇᴇᴅ ᴀᴅᴍɪɴ ᴘᴏᴡᴇʀ' : kind === 'admin' ? '🔒 ᴀᴅᴍɪɴ ᴏɴʟʏ' : '🔒 ᴏᴡɴᴇʀ ᴏɴʟʏ', [
    'sᴛᴀᴛᴜs : ᴅᴇɴɪᴇᴅ ❌',
    `ᴜsᴇʀ : ${tagOf(sender)}`,
    '',
    ...funny(kind)
  ]);

const errorCard = (name) =>
  box('💥 ᴏᴏᴘs', [`ᴄᴏᴍᴍᴀɴᴅ : ${config.prefix}${sc(name)}`, '', ...funny('error')]);

const usageCard = (usage) => box('💡 ᴜsᴀɢᴇ', [usage, '', ...funny('usage')]);

/* ---------- automatic wrapping of every plain text ---------- */
const DECOR = /^[╭├╰┃┊│┏┗║╔╚╠┌└]+[─━═]*\s*/;
const SKIP_START = /^[╭╔┏┌◆≈⬢]/; // already a designed box / menu

const auto = (text, sid) => {
  let t = String(text);
  if (t.startsWith(RAW)) return t.slice(1);                 // explicit raw
  if (SKIP_START.test(t.trimStart())) return t;             // already designed
  if (t.length > 6000) return t;                            // huge dumps stay readable
  const lines = t.replace(/\s+$/g, '').split('\n');
  let title = `◈ ${nameOf(sid)}`;
  const head = lines[0].replace(/[*_~]/g, '').trim();
  if (lines.length > 1 && head.length > 0 && head.length <= 38 && !/@\d/.test(head) && !/https?:/.test(head) && !/[.!?:]$/.test(head)) {
    title = sc(head.replace(/[✦「」〔〕【】]/g, '').trim());
    lines.shift();
  }
  while (lines.length && !lines[0].trim()) lines.shift();
  const body = lines.map((l) => l.replace(DECOR, '').replace(/\s+$/g, ''));
  return box(title, body);
};

module.exports = { RAW, get POWERED() { return powered(); }, box, header, footer, row, funny, auto, tagOf, nameOf,
  notFoundCard, groupFirstCard, privateCard, pingingText, pingCard, denyCard, errorCard, usageCard };
