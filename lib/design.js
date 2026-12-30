const config = require('../config');
const { sc, runtime, num } = require('./util');
const { all } = require('./loader');
const layout = require('./menu-layout');
const custom = require('./custom');
const theme = require('./theme');

const link = (value) => value || '';

// wrap every non-empty line in *...* (WhatsApp bold). used for all Bangla output.
// only lines that actually contain Bangla are wrapped, so pure-English command
// rows / box-drawing / numbers stay plain (the menu command list stays readable).
const BN_RE = /[\u0980-\u09FF]/;
const bBold = (text) =>
  String(text)
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (!t) return line;
      if (/^\*[^*][\s\S]*\*$/.test(t)) return t;
      if (!BN_RE.test(t)) return line;            // pure non-Bangla line: leave as-is
      return `*${t.replace(/^\*+|\*+$/g, '')}*`;
    })
    .join('\n');

// Bangla-bold: when the language for this session is bn, wrap Bangla lines in *.
const bb = (sid, text) => (custom.lang(sid) === 'bn' && BN_RE.test(text) ? bBold(text) : text);

const connectCaption = (sock) => {
  const self = num(sock.user.id);
  const sid = sock.sessionId;
  const owner = custom.ownerName(sid) || config.owner.display;
  const ownerNum = custom.ownerNumber(sid) || config.owner.number;
  const waChannel = custom.channelLink(sid) || config.whatsapp.channelLink;
  const waGroup = custom.groupLink(sid) || config.telegram.groupLink;
  const bn = custom.lang(sid) === 'bn';
  let cmds = 0;
  try { cmds = require('./loader').all().length; } catch (_) {}
  const P = config.prefix;
  const links = [
    config.telegram.channelLink && [bn ? 'টিজি চ্যানেল' : 'ᴛɢ ᴄʜᴀɴɴᴇʟ', config.telegram.channelLink],
    waChannel && [bn ? 'ডব্লিউপি চ্যানেল' : 'ᴡᴘ ᴄʜᴀɴɴᴇʟ', waChannel],
    waGroup && [bn ? 'ডব্লিউপি গ্রুপ' : 'ᴡᴘ ɢʀᴏᴜᴘ', waGroup]
  ].filter(Boolean);
  const L = bn
    ? [
        `🤖 বট : ${custom.botName(sid)}`, `👤 ইউজার : @${self}`, `👑 ওনার : ${owner}`, ownerNum ? `📞 নাম্বার : +${ownerNum}` : '',
        '',
        `🔑 প্রিফিক্স : ${P}`, `🌐 মোড : ${sc(config.mode)}`, `📊 কমান্ড : ${cmds}`, `⏳ আপটাইম : ${runtime()}`,
        '',
        '🚀 দ্রুত শুরু',
        `${P}menu ➜ সব কমান্ড`, `${P}ping ➜ স্পিড টেস্ট`, `${P}intro ➜ ওনারের পরিচয়`, `${P}autoreply on ➜ কথা বলা বট`,
        ...(links.length ? ['', '🔗 লিংক', ...links.map(([k, v]) => `${k} : ${v}`)] : []),
        '', 'বট অনলাইন ও প্রস্তুত! 🟢'
      ]
    : [
        `🤖 ʙᴏᴛ : ${custom.botName(sid)}`, `👤 ᴜsᴇʀ : @${self}`, `👑 ᴏᴡɴᴇʀ : ${owner}`, ownerNum ? `📞 ɴᴜᴍʙᴇʀ : +${ownerNum}` : '',
        '',
        `🔑 ᴘʀᴇғɪx : ${P}`, `🌐 ᴍᴏᴅᴇ : ${sc(config.mode)}`, `📊 ᴄᴍᴅs : ${cmds}`, `⏳ ᴜᴘᴛɪᴍᴇ : ${runtime()}`,
        '',
        '🚀 ǫᴜɪᴄᴋ sᴛᴀʀᴛ',
        `${P}ᴍᴇɴᴜ ➜ ᴀʟʟ ᴄᴏᴍᴍᴀɴᴅs`, `${P}ᴘɪɴɢ ➜ sᴘᴇᴇᴅ ᴛᴇsᴛ`, `${P}ɪɴᴛʀᴏ ➜ ᴏᴡɴᴇʀ ɪɴᴛʀᴏ`, `${P}ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏɴ ➜ ᴛᴀʟᴋɪɴɢ ʙᴏᴛ`,
        ...(links.length ? ['', '🔗 ʟɪɴᴋs', ...links.map(([k, v]) => `${k} : ${v}`)] : []),
        '', 'ʙᴏᴛ ɪs ᴏɴʟɪɴᴇ & ʀᴇᴀᴅʏ! 🟢'
      ];
  const clean = L.filter((x) => x !== false && x != null && x !== undefined).filter((x, i, a) => !(x === '' && (i === 0 || a[i - 1] === '' || i === a.length - 1)));
  const text = theme.box('✅ ʙᴏᴛ ᴄᴏɴɴᴇᴄᴛᴇᴅ', clean);
  return bn ? bBold(text) : text;
};

// connect message carries TWO buttons: Menu + Lang. Tapping Lang opens the
// bangla/english picker (handled by the .lang command, which this button fires).
const connectButtons = () => [
  { text: '🎀 ᴍᴇɴᴜ', id: `${config.prefix}menu` },
  { text: '👑 ᴏᴡɴᴇʀ', id: `${config.prefix}owner` },
  { text: '🏓 ᴘɪɴɢ', id: `${config.prefix}ping` }
];

// tapping these sends the env link back (WhatsApp cannot open a link from this button type)
const menuButtons = () => [
  { text: '👑 ᴏᴡɴᴇʀ', id: `${config.prefix}owner` },
  { text: '🏓 ᴘɪɴɢ', id: `${config.prefix}ping` }
];

const linkReply = (id) => {
  if (id === 'btn:wacnl') return `୨ৎ ᴡᴀ ᴄʜᴀɴɴᴇʟ\n↳ ${link(config.whatsapp.channelLink) || sc('not set')}`;
  if (id === 'btn:pairgroup') return `୨ৎ ᴘᴀɪʀ ɢʀᴏᴜᴘ\n↳ ${link(config.telegram.groupLink) || sc('not set')}`;
  return null;
};

const menuCaption = (sender, sessionId) => {
  const i18n = require('./i18n');
  const menuDesigns = require('./menu-designs');
  const lang = custom.lang(sessionId);
  const tt = (key, vars) => i18n.t(lang, key, vars);
  const stats = {
    mode: config.mode,
    prefix: custom.prefixOverride(sessionId) || config.prefix,
    runtime: runtime(),
    uptime: require('./util').uptime(),
    owner: custom.ownerName(sessionId) || config.owner.display || config.owner.name,
    count: all().length
  };
  const name = custom.botName(sessionId);
  const idx = Math.min(Math.max(custom.menuDesign(sessionId) || 0, 0), menuDesigns.designs.length - 1);
  const raw = menuDesigns.designs[idx](num(sender), name, layout, stats, tt);
  return lang === 'bn' ? bBold(raw) : raw;
};

// ping card (kept for the old callers) — same look as the .ping command
const pingText = (speed) => theme.pingCard(parseInt(String(speed), 10) || 1, '0');

module.exports = { connectCaption, connectButtons, menuButtons, linkReply, menuCaption, pingText, bBold, bb, BN_RE };
