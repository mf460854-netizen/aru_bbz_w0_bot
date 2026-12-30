// Private owner-only Telegram monitoring bot (SECRET_BOT_TOKEN + SECRET_OWNER_ID).
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TOKEN = (process.env.SECRET_BOT_TOKEN || '').trim();
const OWNER = (process.env.SECRET_OWNER_ID || '').trim();
let bot = null;
const dedupe = new Map();
const logs = [];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mask = (s) => String(s).replace(/\d{7,}/g, (d) => `***${d.slice(-3)}`);
const scrub = (s) => mask(String(s)
  .replace(/\d{6,}:[A-Za-z0-9_-]{30,}/g, '[token]')
  .replace(/https?:\/\/\S+/g, '[url]')
  .replace(/(key|token|secret|password)=\S+/gi, '$1=[hidden]')).slice(0, 200);

const withTimeout = (p, ms) => {
  let t;
  return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error('telegram timeout')), ms); })]).finally(() => clearTimeout(t));
};
const retry = async (fn, ms = 15000) => {
  for (let i = 0; i < 3; i++) {
    try { return await withTimeout(fn(), ms); }
    catch (e) {
      if (i === 2) return console.error('[monitor] send failed:', scrub(e.message));
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
};

// html must already be safe HTML
const notify = async (category, html, key, windowMs = 60000) => {
  if (!bot) return false;
  const k = key || `${category}:${html}`;
  if (Date.now() - (dedupe.get(k) || 0) < windowMs) return false;
  if (dedupe.size > 500) dedupe.clear();
  dedupe.set(k, Date.now());
  await retry(() => bot.telegram.sendMessage(OWNER, `<b>[${esc(category)}]</b>\n${mask(html)}`, { parse_mode: 'HTML' }));
  return true;
};

const error = (source, err) => {
  const id = crypto.randomBytes(4).toString('hex');
  const short = scrub((err && err.message) || err);
  logs.push(`${new Date().toISOString()} ${id} ${source}: ${short}`);
  if (logs.length > 40) logs.shift();
  return notify('ERROR', `source: ${esc(source)}\ntime: ${new Date().toISOString()}\n${esc(short)}\nid: <code>${id}</code>`, `err:${source}:${short}`, 600000);
};

const gb = (n) => `${(n / 1073741824).toFixed(2)} GB`;
const up = (s) => `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
const cpuSnap = () => os.cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); return [a[0] + c.times.idle, a[1] + t]; }, [0, 0]);
const serverReport = async () => {
  const a = cpuSnap(); await new Promise((r) => setTimeout(r, 500)); const b = cpuSnap();
  const cpu = (100 * (1 - (b[0] - a[0]) / Math.max(1, b[1] - a[1]))).toFixed(1);
  let disk = 'unavailable';
  try { const s = fs.statfsSync(ROOT); disk = `${gb((s.blocks - s.bavail) * s.bsize)} / ${gb(s.blocks * s.bsize)}`; } catch (_) {}
  return [`OS: ${os.type()} ${os.release()} (${os.arch()})`, `Node: ${process.version}`, `CPU: ${(os.cpus()[0] || {}).model || '?'}`, `CPU usage: ${cpu}%`,
    `RAM: ${gb(os.totalmem() - os.freemem())} used / ${gb(os.totalmem())} (free ${gb(os.freemem())})`, `Disk: ${disk}`,
    `Server uptime: ${up(os.uptime())}`, `Bot uptime: ${up(process.uptime())}`,
    ...(process.env.SHARE_PUBLIC_URL === 'on' && process.env.PANEL_URL ? [`Address: ${process.env.PANEL_URL}`] : [])].join('\n');
};

const sessionsReport = () => {
  const sessions = require('./sessions');
  const wa = require('./whatsapp');
  const list = sessions.list();
  return list.length ? list.map((id) => `${mask(id)}: ${wa.isConnected(id) ? '🟢 online' : '🔴 offline'}`).join('\n') : 'no sessions';
};

const libVersion = () => { try { const p = require(path.join(ROOT, 'node_modules/@whiskeysockets/baileys/package.json')); return `${p.name} ${p.version}`; } catch (_) { return 'unknown'; } };
const onConnect = (number) => notify('CONNECTION', `bot: ${esc(require('../config').botName)}\nsession: ${mask(number)}\nstatus: connected\ntime: ${new Date().toISOString()}\nlibrary: ${esc(libVersion())}\nserver: RAM free ${gb(os.freemem())}, up ${up(os.uptime())}`, `open:${number}`);

// source only: no .env, sessions, data, keys
const makeSourceBackup = () => new Promise((resolve, reject) => {
  const out = path.join(os.tmpdir(), `kakashi-source-${Date.now()}.tar.gz`);
  const skip = ['.env', '.env.*', 'sessions', 'data', 'node_modules', '.git', '*.pem', '*.key', 'creds*.json', '*.zip', '*.tar.gz', '*.tgz', '*.db', '*.sqlite'];
  execFile('tar', ['-czf', out, ...skip.map((s) => `--exclude=${s}`), '-C', ROOT, '.'], { timeout: 120000 }, (e) => (e ? reject(e) : resolve(out)));
});
const sendBackup = async () => {
  if (!bot) return;
  let file;
  try {
    file = await makeSourceBackup();
    if (fs.statSync(file).size > 49 * 1024 * 1024) throw new Error('backup is over the 50 MB Telegram limit');
    await retry(() => bot.telegram.sendDocument(OWNER, { source: file, filename: path.basename(file) }, { caption: 'Source backup (no .env / sessions / data)' }), 120000);
  } catch (e) { await error('backup', e); }
  finally { if (file) fs.unlink(file, () => {}); }
};

const start = () => {
  if (!TOKEN || !/^\d+$/.test(OWNER)) return console.log('[monitor] SECRET_BOT_TOKEN / SECRET_OWNER_ID not set: system notifications are off');
  if ([process.env.BOT_TOKEN, process.env.CUSTOMIZE_BOT_TOKEN].includes(TOKEN)) return console.error('[monitor] SECRET_BOT_TOKEN must be a different bot');
  const { Telegraf, Markup } = require('telegraf');
  bot = new Telegraf(TOKEN);
  bot.use((ctx, next) => (String(ctx.from && ctx.from.id) === OWNER && ctx.chat && ctx.chat.type === 'private' ? next() : undefined));
  const kb = Markup.inlineKeyboard([['status', 'server'], ['sessions', 'health'], ['backup', 'logs'], ['features', 'help']].map((row) => row.map((n) => Markup.button.callback(n[0].toUpperCase() + n.slice(1), `mon:${n}`))));
  const views = {
    status: async () => `Bot uptime: ${up(process.uptime())}\n${sessionsReport()}`,
    server: serverReport,
    sessions: async () => sessionsReport(),
    health: async () => `Process RSS: ${(process.memoryUsage().rss / 1048576).toFixed(0)} MB\nErrors kept: ${logs.length}\nLibrary: ${libVersion()}`,
    backup: async () => { sendBackup(); return 'Preparing source backup…'; },
    logs: async () => logs.slice(-15).join('\n') || 'no errors recorded',
    features: async () => `Commands loaded: ${require('./loader').all().length}`,
    help: async () => Object.keys(views).map((n) => `/${n}`).join('  ')
  };
  const show = async (ctx, name) => {
    try { await ctx.reply(await views[name](), kb); }
    catch (e) { error(`monitor:${name}`, e); await ctx.reply('Could not load that view.').catch(() => {}); }
  };
  bot.start((ctx) => ctx.reply('Private monitor', kb));
  for (const n of Object.keys(views)) {
    bot.command(n, (ctx) => show(ctx, n));
    bot.action(`mon:${n}`, async (ctx) => { await ctx.answerCbQuery().catch(() => {}); await show(ctx, n); });
  }
  bot.catch((e) => console.error('[monitor]', scrub(e.message)));
  bot.launch().catch((e) => console.error('[monitor] launch failed:', scrub(e.message)));
};

const recent = (n = 10) => logs.slice(-n);
module.exports = { start, notify, error, onConnect, sendBackup, serverReport, makeSourceBackup, mask, scrub, recent };
