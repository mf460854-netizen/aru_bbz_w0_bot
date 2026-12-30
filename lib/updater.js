// Safe self-update.  Two ways (the first that applies is used):
//   1. git   — the bot folder is a git clone:   git pull --ff-only
//   2. zip   — UPDATE_ZIP_URL in .env points to a zip of the new version (e.g. a GitHub "Download ZIP" link)
// Never touched by an update: .env, sessions/, data/, node_modules/, .git/  (your numbers, settings and money stay).
// A copy of the code is saved first as data/backups/code-before-update-<time>.tgz so an update can be undone.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const axios = require('axios');

const ROOT = path.join(__dirname, '..');
const PROTECT = ['.env', 'sessions', 'data', 'node_modules', '.git'];
const run = (cmd, args, cwd, timeout = 180000) => new Promise((ok, bad) => execFile(cmd, args, { cwd, timeout, maxBuffer: 8 * 1024 * 1024 }, (e, out, err) => (e ? bad(new Error((err || e.message).toString().trim().slice(0, 300))) : ok(String(out).trim()))));
const sha = (f) => { try { return crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex'); } catch (_) { return ''; } };
const version = (root = ROOT) => { try { return JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version; } catch (_) { return '?'; } };

const mode = (root = ROOT) => (fs.existsSync(path.join(root, '.git')) ? 'git' : process.env.UPDATE_ZIP_URL ? 'zip' : 'none');

const check = async (root = ROOT) => {
  const m = mode(root);
  if (m === 'git') {
    await run('git', ['fetch', '--quiet'], root, 60000);
    const behind = Number(await run('git', ['rev-list', '--count', 'HEAD..@{u}'], root).catch(() => '0')) || 0;
    const log = behind ? await run('git', ['log', '-5', '--pretty=%s', 'HEAD..@{u}'], root).catch(() => '') : '';
    return { mode: m, version: version(root), behind, notes: log.split('\n').filter(Boolean) };
  }
  return { mode: m, version: version(root), behind: m === 'zip' ? null : 0, notes: [] };
};

const backup = async (root = ROOT) => {
  const dir = path.join(root, 'data', 'backups'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `code-before-update-${Date.now()}.tgz`);
  const keep = fs.readdirSync(root).filter((n) => !PROTECT.includes(n));
  await run('tar', ['-czf', file, ...keep], root, 120000);
  const old = fs.readdirSync(dir).filter((n) => n.startsWith('code-before-update-')).sort().slice(0, -3); // keep the last 3
  for (const o of old) try { fs.unlinkSync(path.join(dir, o)); } catch (_) {}
  return file;
};

const fromZip = async (root) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kk_update_'));
  try {
    const zip = path.join(tmp, 'new.zip');
    const r = await axios.get(process.env.UPDATE_ZIP_URL, { responseType: 'arraybuffer', timeout: 120000, maxContentLength: 200 * 1024 * 1024, headers: { 'User-Agent': 'kakashi-updater' } });
    fs.writeFileSync(zip, Buffer.from(r.data));
    const out = path.join(tmp, 'x'); fs.mkdirSync(out);
    await run('unzip', ['-q', '-o', zip, '-d', out], tmp, 120000);
    let src = out; const top = fs.readdirSync(out);
    if (top.length === 1 && fs.statSync(path.join(out, top[0])).isDirectory()) src = path.join(out, top[0]);
    if (!fs.existsSync(path.join(src, 'package.json')) || !fs.existsSync(path.join(src, 'index.js'))) throw new Error('that zip does not look like the bot (no package.json / index.js)');
    let files = 0;
    fs.cpSync(src, root, { recursive: true, force: true, filter: (from) => { const rel = path.relative(src, from); if (!rel) return true; const first = rel.split(path.sep)[0]; if (PROTECT.includes(first)) return false; if (fs.statSync(from).isFile()) files++; return true; } });
    return files;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
};

const apply = async (root = ROOT) => {
  const m = mode(root);
  if (m === 'none') throw new Error('no update source: use a git clone, or set UPDATE_ZIP_URL in .env');
  const before = version(root), pkgBefore = sha(path.join(root, 'package.json'));
  const saved = await backup(root);
  let detail = '';
  if (m === 'git') detail = (await run('git', ['pull', '--ff-only'], root, 120000)).split('\n').slice(-2).join(' ');
  else detail = (await fromZip(root)) + ' files updated';
  let installed = false;
  if (sha(path.join(root, 'package.json')) !== pkgBefore) { await run('npm', ['install', '--no-audit', '--no-fund'], root, 600000); installed = true; }
  return { mode: m, before, after: version(root), detail, installed, backup: path.basename(saved) };
};
module.exports = { mode, check, apply, version, backup };
