// Support tickets: members send .report, owners answer from WhatsApp (.replyticket) or the web panel.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'tickets.json');
let db = { next: 1, list: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 500); };
const add = ({ from, name, text, where }) => { const tk = { id: db.next++, from, name: name || '', text: String(text).slice(0, 1500), where: where || 'dm', at: Date.now(), status: 'open', replies: [] }; db.list.push(tk); save(); return tk; };
const get = (id) => db.list.find((x) => x.id === Number(id));
const open = () => db.list.filter((x) => x.status === 'open');
const close = (id) => { const tk = get(id); if (tk) { tk.status = 'closed'; save(); } return tk; };
const answer = async (sock, id, text, by = 'owner') => {
  const tk = get(id); if (!tk) throw new Error('ticket not found');
  await sock.sendMessage(tk.from, { text: `📩 *Support reply — ticket #${tk.id}*\n\n${text}\n\n_Reply with .report to open a new ticket._` });
  tk.replies.push({ by, text: String(text).slice(0, 1500), at: Date.now() }); save(); return tk;
};
module.exports = { add, get, open, close, answer, all: () => db.list };
