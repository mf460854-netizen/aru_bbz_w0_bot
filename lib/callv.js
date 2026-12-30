const fs = require('fs');
const path = require('path');
const { num } = require('./util');

const DIR = path.join(__dirname, '..', 'data', 'callv-videos');
const safe = (id) => num(String(id || '')).replace(/[^0-9]/g, '') || 'unknown';
const file = (id) => path.join(DIR, `${safe(id)}.mp4`);

const save = (id, buffer) => {
  if (!buffer || !buffer.length) throw new Error('empty video');
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file(id), buffer);
  return file(id);
};
const get = (id) => {
  const p = file(id);
  return fs.existsSync(p) ? p : '';
};
const clear = (id) => {
  const p = file(id);
  try { fs.unlinkSync(p); return true; } catch (_) { return false; }
};

// DexBaileys exposes createCallLink(type) on supported builds. Keep this
// optional: older aliased Baileys builds must continue using the media fallback.
const callLink = async (sock, type = 'video') => {
  if (!sock || typeof sock.createCallLink !== 'function') return '';
  if (type !== 'audio' && type !== 'video') throw new Error('invalid call type');
  const token = await sock.createCallLink(type);
  if (!token) return '';
  return `https://call.whatsapp.com/${type === 'video' ? 'video' : 'voice'}/${token}`;
};

module.exports = { save, get, clear, callLink };
