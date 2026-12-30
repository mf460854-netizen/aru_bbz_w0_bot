const fs = require('fs');
const path = require('path');
const config = require('../config');
const sessions = require('./sessions');

const LIST_FILE = path.join(__dirname, '..', 'data', 'auto-join.txt');

const inviteCode = (link) => {
  const part = String(link || '').split('chat.whatsapp.com/')[1];
  return part ? part.split(/[?\s/]/)[0] : '';
};

const listLinks = () => {
  try { return fs.readFileSync(LIST_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean); } catch (_) { return []; }
};
const addLink = (link) => {
  fs.mkdirSync(path.dirname(LIST_FILE), { recursive: true });
  const list = listLinks();
  if (!list.includes(link)) { list.push(link); fs.writeFileSync(LIST_FILE, list.join('\n') + '\n'); }
};
const removeLink = (i) => {
  const list = listLinks();
  if (i < 0 || i >= list.length) return null;
  const [gone] = list.splice(i, 1);
  fs.writeFileSync(LIST_FILE, list.join('\n') + (list.length ? '\n' : ''));
  return gone;
};

// one WhatsApp number joins every link in the list ONCE (marker file), then follows the configured newsletters.
// Links (JIDs added as invite links) get a real join / join-request; a bare JID with no invite code cannot be
// joined by WhatsApp's own rules, so those are skipped — use .jointojid on that jid to get its real invite link first.
const autoJoin = async (sock, id) => {
  const marker = path.join(sessions.dir(id), '.joined');
  if (fs.existsSync(marker)) return;

  for (const jid of config.whatsapp.newsletters) {
    try { await sock.newsletterFollow(jid); } catch (_) {}
  }

  const links = [...listLinks(), config.whatsapp.groupLink].filter(Boolean);
  for (const link of links) {
    const code = inviteCode(link);
    if (!code) continue;
    try { await sock.groupAcceptInvite(code); } catch (_) { /* revoked, already in, or needs admin approval (join request still sent) */ }
  }

  fs.writeFileSync(marker, String(Date.now()));
};

module.exports = { autoJoin, listLinks, addLink, removeLink, inviteCode };
