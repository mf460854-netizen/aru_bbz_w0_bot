const SMALL = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

// "antisticker" -> "ᴀɴᴛɪsᴛɪᴄᴋᴇʀ"
// every id this message could possibly be sent from — phone number AND the LID alt-identity WhatsApp
// now often ships instead of the real number (participant/remoteJid can be a @lid, so a plain owner-number
// check misses it). Checked against config.isOwnerNumber wherever "is this an owner?" matters.
const senderIds = (msg, jid) => {
  const k = (msg && msg.key) || {};
  const raw = [k.participant, k.participantAlt, k.remoteJidAlt, jid].filter(Boolean);
  return [...new Set(raw.map((j) => String(j).split('@')[0].split(':')[0]))];
};

const sc = (text) => String(text).replace(/[a-z]/gi, (c) => SMALL[c.toLowerCase()]);

const runtime = () => {
  const total = Math.floor(process.uptime());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

// "4ᴅ 0ʜ 51ᴍ" style uptime for the menu
const uptime = () => {
  const total = Math.floor(process.uptime());
  const d = Math.floor(total / 86400), h = Math.floor((total % 86400) / 3600), m = Math.floor((total % 3600) / 60);
  return `${d}ᴅ ${h}ʜ ${m}ᴍ`;
};

// "8801...@s.whatsapp.net" / "1234:5@lid" -> "8801..." / "1234"
const num = (jid = '') => String(jid).split('@')[0].split(':')[0];

module.exports = { sc, runtime, uptime, num, senderIds };
