const { num } = require('./util');

const TTL = 60 * 1000;
const cache = new Map();

const meta = async (sock, jid, options = {}) => {
  const hit = cache.get(jid);
  if (!options.fresh && hit && Date.now() - hit.at < TTL) return hit.data;
  const data = await sock.groupMetadata(jid);
  cache.set(jid, { at: Date.now(), data });
  return data;
};

const invalidate = (jid) => cache.delete(jid);

// every id (pn / lid) a participant is known by
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(num);

const find = (participants, ...jids) => {
  const wanted = new Set(jids.filter(Boolean).map(num));
  return participants.find((p) => idsOf(p).some((id) => wanted.has(id)));
};

const isAdminP = (p) => Boolean(p && (p.admin === 'admin' || p.admin === 'superadmin'));

// all numeric ids that identify `jid` (+ alt) inside the group, including phone number for LID senders
const identities = (participants, jid, alt) => {
  const set = new Set([jid, alt].filter(Boolean).map(num));
  const p = find(participants, jid, alt);
  if (p) idsOf(p).forEach((id) => set.add(id));
  return set;
};

const botIds = (sock) => [sock.user?.id, sock.user?.lid].filter(Boolean);

const botAdmin = (sock, participants) => isAdminP(find(participants, ...botIds(sock)));

module.exports = { meta, invalidate, find, isAdminP, identities, botIds, botAdmin };
