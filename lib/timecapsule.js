// Time Capsule: lock a message today, the bot delivers it back automatically on the exact future date — to the
// same chat, @mentioning whoever sealed it. Works for a private "note to future me" or a whole group.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'timecapsule.json');
let db = { next: 1, list: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 500); };

const seal = ({ sessionId, jid, by, text, openAt }) => { const c = { id: db.next++, sessionId, jid, by, text: String(text).slice(0, 1500), sealedAt: Date.now(), openAt, delivered: false }; db.list.push(c); save(); return c; };
const mine = (sessionId, jid) => db.list.filter((c) => c.sessionId === sessionId && c.jid === jid && !c.delivered);
const due = () => db.list.filter((c) => !c.delivered && c.openAt <= Date.now());
const markDelivered = (id) => { const c = db.list.find((x) => x.id === id); if (c) c.delivered = true; save(); };

let timer = null;
const start = (findSock) => {
  if (timer) return;
  timer = setInterval(async () => {
    for (const c of due()) {
      markDelivered(c.id);
      try {
        const sock = findSock(c.sessionId); if (!sock) continue;
        await sock.sendMessage(c.jid, { text: `📬 *Time Capsule opened!*\n\nSealed on ${new Date(c.sealedAt).toLocaleDateString()} by @${c.by}\n\n"${c.text}"`, mentions: [c.by + '@s.whatsapp.net'] });
      } catch (e) { console.error('[timecapsule]', e.message); }
    }
  }, 5 * 60000);
  timer.unref();
};
module.exports = { seal, mine, start };
