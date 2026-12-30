// Backup of the bot's settings (data/ folder) sent to the owner on Telegram — every day at 03:00 and on /backup.
// /backup full also includes the WhatsApp sessions (they contain login keys: keep that file private!).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');

const make = (full) => new Promise((resolve, reject) => {
  const out = path.join(os.tmpdir(), `kakashi-backup-${full ? 'full-' : ''}${new Date().toISOString().slice(0, 10)}.tar.gz`);
  const parts = ['data', ...(full ? ['sessions'] : [])].filter((p) => fs.existsSync(path.join(ROOT, p)));
  if (!parts.length) return reject(new Error('nothing to back up'));
  execFile('tar', ['-czf', out, '-C', ROOT, ...parts], { timeout: 120000 }, (err) => {
    if (err) return reject(new Error(err.code === 'ENOENT' ? 'tar is not installed on this server' : err.message));
    resolve(out);
  });
});

const schedule = (sendFile) => {
  const tick = () => {
    const d = new Date();
    const wait = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() >= 3 ? 1 : 0), 3, 0, 5) - d;
    setTimeout(async () => { try { const f = await make(false); await sendFile(f, '🗂 Daily backup (settings)'); fs.unlink(f, () => {}); } catch (_) {} tick(); }, wait).unref();
  };
  tick();
};

module.exports = { make, schedule };
