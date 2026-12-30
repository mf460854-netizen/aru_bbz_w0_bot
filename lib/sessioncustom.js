// PER-SESSION branding for premium users: unlike lib/custom.js (one shared identity for every connected bot, master
// owner only), this lets the premium owner of ONE connected number change THAT number's own display name and intro
// video — never anything global, never anyone else's session.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'sessioncustom.json');
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 400); };
const row = (sid) => (db[sid] = db[sid] || {});

const name = (sid) => row(sid).name || '';
const setName = (sid, v) => { row(sid).name = String(v || '').slice(0, 40); save(); };
const videoPath = (sid) => { const p = row(sid).video; return p && fs.existsSync(p) ? p : ''; };
const setVideo = (sid, buffer) => {
  const dir = path.join(__dirname, '..', 'data', 'custom-videos'); fs.mkdirSync(dir, { recursive: true });
  const p = path.join(dir, `${sid}.mp4`); fs.writeFileSync(p, buffer); row(sid).video = p; save(); return p;
};
const clearVideo = (sid) => { try { if (row(sid).video) fs.unlinkSync(row(sid).video); } catch (_) {} delete row(sid).video; save(); };
module.exports = { name, setName, videoPath, setVideo, clearVideo };
