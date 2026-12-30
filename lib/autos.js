// Automatic behaviours (owner switches, per connected number):
//   .autoreact   react to everybody's messages with a fitting emoji
//   .autotyping  show "typing..." for 6s whenever a message arrives — and send nothing
//   .autorecord  show "recording audio..." for 6s — and send nothing
//   .autoread    mark every incoming message as read (blue ticks)
const store = require('./store');

const cfg = (sid) => { const db = store.load(sid); db.autos = db.autos || {}; return db.autos; };
const get = (sid, key) => cfg(sid)[key];
const set = (sid, key, value) => { cfg(sid)[key] = value; store.save(sid); };

const DEFAULT_EMOJIS = ['❤️', '😂', '🔥', '👍', '😍', '🥰', '😎', '💯', '🙌', '✨', '😁', '🤩', '💗', '👏', '🫶'];
const BY_TEXT = [
  [/(হাহা|haha|lol|😂|🤣|হা হা|funny|মজা)/i, ['😂', '🤣', '😆']],
  [/(ভালোবাসি|love|❤|💕|💖|miss|মিস|জান|jan)/i, ['❤️', '😍', '🥰', '💗']],
  [/(sad|কষ্ট|মন খারাপ|😭|😢|কান্না|দুঃখ)/i, ['🥺', '🫂', '😢']],
  [/(congrat|অভিনন্দন|মুবারক|শুভ|happy|বার্থডে|birthday|🎉)/i, ['🎉', '🥳', '👏']],
  [/(thanks|thank|ধন্যবাদ|shukria|জাযাকাল্লাহ)/i, ['🙏', '🥰', '💯']],
  [/(সালাম|assalam|salam)/i, ['🤲', '🌸', '❤️']],
  [/(good morning|সুপ্রভাত|শুভ সকাল|gm)/i, ['☀️', '🌅', '❤️']],
  [/(good night|শুভ রাত্রি|gn|ঘুম)/i, ['🌙', '😴', '💤']],
  [/(wow|awesome|great|দারুণ|সুন্দর|nice|osm|mashallah|মাশাআল্লাহ)/i, ['🔥', '💯', '🤩', '👏']],
  [/(\?|কেন|কীভাবে|কি করে|why|how)/i, ['🤔', '👀']],
  [/(bot|বট|kakashi|কাকাশি)/i, ['🤖', '🥷', '⚡']]
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const emojiFor = (text, sid) => {
  const custom = get(sid, 'reactEmojis');
  for (const [re, list] of BY_TEXT) if (text && re.test(text) && !(custom && custom.length)) return pick(list);
  return pick(custom && custom.length ? custom : DEFAULT_EMOJIS);
};

const busy = new Map(); // chat -> until (typing / recording burst)
const lastReact = new Map();

const textOf = (msg) => {
  const m = msg.message || {};
  const inner = (m.ephemeralMessage && m.ephemeralMessage.message) || m;
  return inner.conversation || (inner.extendedTextMessage && inner.extendedTextMessage.text) || (inner.imageMessage && inner.imageMessage.caption) || (inner.videoMessage && inner.videoMessage.caption) || '';
};

// called for every incoming message — only schedules things, never waits
const onMessage = (sock, msg, sid, prefix) => {
  const key = msg.key;
  if (!key || key.fromMe || !key.remoteJid || key.remoteJid.endsWith('@newsletter')) return;
  const a = cfg(sid);
  if (key.remoteJid === 'status@broadcast') { // somebody's status
    if (a.viewStatus) sock.readMessages([key]).catch(() => {});
    if (a.likeStatus && key.participant && sock.user) {
      setTimeout(() => sock.sendMessage('status@broadcast', { react: { text: pick(['❤️', '🔥', '😍', '👍', '💯']), key } }, { statusJidList: [key.participant, `${String(sock.user.id).split(':')[0].split('@')[0]}@s.whatsapp.net`] }).catch(() => {}), 1500 + Math.random() * 3000);
    }
    return;
  }
  if (!(a.read || a.react || a.typing || a.recording)) return;
  const jid = key.remoteJid;

  if (a.read) sock.readMessages([key]).catch(() => {});

  // typing / recording: one 6 second burst per chat, then 4s rest
  const mode = a.typing ? 'composing' : a.recording ? 'recording' : null;
  if (mode && Date.now() > (busy.get(jid) || 0)) {
    busy.set(jid, Date.now() + 10000);
    sock.sendPresenceUpdate(mode, jid).catch(() => {});
    setTimeout(() => sock.sendPresenceUpdate('paused', jid).catch(() => {}), 6000).unref();
  }

  // react to everybody (commands get their own matching reaction, so they are skipped here)
  if (a.react) {
    const text = textOf(msg);
    if (prefix && text.startsWith(prefix)) return;
    if (Date.now() - (lastReact.get(jid) || 0) < 400) return; // never a reaction wall, but otherwise instant
    lastReact.set(jid, Date.now());
    sock.sendMessage(jid, { react: { text: emojiFor(text, sid), key } }).catch(() => {});
  }
};

module.exports = { onMessage, get, set, DEFAULT_EMOJIS };
