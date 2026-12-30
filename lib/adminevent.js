// "who promoted / demoted whom" — a card in the group every time an admin changes.
//   .adminevent on|off   (group admin / owner)  — default ON
const store = require('./store');
const theme = require('./theme');
const config = require('../config');
const groups = require('./group');
const { num } = require('./util');

const cfg = (sid, jid) => { const g = store.group(sid, jid); if (g.adminEvent === undefined) g.adminEvent = true; return g; };
const jidOf = (p) => (typeof p === 'string' ? p : (p && (p.phoneNumber || p.id)) || '');

const clock = () => new Date().toLocaleString('en-GB', { timeZone: process.env.TZ || 'Asia/Dhaka', hour12: true, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

const FUNNY = {
  promote: ['ʙʜᴀɪ ᴇᴋʜᴏɴ ᴛᴜɪ ʙᴏss! 😎👑', 'ᴘᴏᴡᴇʀ ᴘᴇʏᴇ ᴘᴀɢᴀʟ ʜᴏʏᴏ ɴᴀ ʙʜᴀɪ 😂', 'ᴍᴜʙᴀʀᴀᴋ ʜᴏᴋ, ᴀᴅᴍɪɴ ᴘᴀɴᴀ! 🎉', 'ᴄʜᴀʙɪ ᴛᴀ ᴀᴍᴀʀ ᴋᴀᴄʜᴇ ᴊᴀʙᴇ... sᴀᴠᴅʜᴀɴ! 🥷'],
  demote: ['ᴋᴏɪ ᴛᴜɪ ᴇᴋʜᴏɴ ᴀᴅᴍɪɴ ɴᴀ ʀᴇ! 😹', 'ᴘᴏᴡᴇʀ ɢᴇʟᴏ, ɴᴏʀᴍᴀʟ ʜᴏʏᴇ ᴊᴀ! 😂', 'ᴀᴅᴍɪɴ ʙᴀᴅᴇʀ ᴋᴀɢᴏᴊ ғᴇʀᴏᴛ! 📄', 'sᴀᴍᴀɴʏᴏ ᴍᴇᴍʙᴇʀ ʙʜᴀɪ... ʙʜᴀʟᴏ ᴛʜᴀᴋᴏ 🫡']
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const onEvent = async (sock, sid, event) => {
  const action = event.action;
  if (action !== 'promote' && action !== 'demote') return;
  const jid = event.id;
  if (!jid || !cfg(sid, jid).adminEvent) return;
  const targets = (event.participants || []).map(jidOf).filter(Boolean);
  if (!targets.length) return;
  const actor = jidOf(event.author || event.actor || event.by);
  let name = '—';
  try { name = (await groups.meta(sock, jid)).subject || '—'; } catch (_) {}
  const botIds = [sock.user && sock.user.id, sock.user && sock.user.lid].filter(Boolean).map(num);
  const tag = (j) => {
    const n = num(j);
    const o = config.isOwnerNumber(n) ? ' 👑' : botIds.includes(n) ? ' 🤖' : '';
    return `@${n}${o}`;
  };
  const up = action === 'promote';
  const lines = [
    `ɢʀᴏᴜᴘ : ${name}`,
    `${up ? 'ᴘʀᴏᴍᴏᴛᴇᴅ' : 'ᴅᴇᴍᴏᴛᴇᴅ'} ʙʏ : ${actor ? tag(actor) : 'ᴜɴᴋɴᴏᴡɴ'}`,
    ...targets.map((t, i) => `${up ? 'ɴᴇᴡ ᴀᴅᴍɪɴ' : 'ʀᴇᴍᴏᴠᴇᴅ'}${targets.length > 1 ? ' ' + (i + 1) : ''} : ${tag(t)}`),
    `ʀᴏʟᴇ : ${up ? 'ᴍᴇᴍʙᴇʀ ➜ ᴀᴅᴍɪɴ 🛡️' : 'ᴀᴅᴍɪɴ ➜ ᴍᴇᴍʙᴇʀ 👤'}`,
    `ᴛɪᴍᴇ : ${clock()}`,
    '',
    pick(FUNNY[action])
  ];
  await sock.sendMessage(jid, { text: theme.box(up ? '👑 ᴀᴅᴍɪɴ ᴘʀᴏᴍᴏᴛᴇᴅ' : '⬇️ ᴀᴅᴍɪɴ ᴅᴇᴍᴏᴛᴇᴅ', lines), mentions: [...(actor ? [actor] : []), ...targets] });
};

module.exports = { onEvent, cfg };
