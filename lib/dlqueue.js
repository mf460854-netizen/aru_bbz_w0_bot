// Download traffic control: keeps YouTube / Instagram / Facebook / TikTok ... downloads from overloading the server.
//  - at most DL_CONCURRENCY downloads run at the same time (default 3), the rest wait in a queue (default max 40)
//  - one person can have at most 2 downloads running/waiting, so nobody can flood it
//  - people in the queue get their position; a stuck download frees its slot after DL_TIMEOUT seconds (default 600)
const MAX = Math.max(1, Number(process.env.DL_CONCURRENCY || 3));
const QMAX = Math.max(5, Number(process.env.DL_QUEUE || 40));
const PER_USER = Math.max(1, Number(process.env.DL_PER_USER || 2));
const TIMEOUT = Math.max(60, Number(process.env.DL_TIMEOUT || 600)) * 1000;

const NAMES = new Set(['apk','facebook','fbdl','gdrive','igdl','instagram','mediafire','mega','pinterest','play','song','soundcloud','spotify','tiktok','tt','ttdl','twitterdl','video','yta','ytmp3','ytmp4','ytv']);
const isDownload = (command) => Boolean(command && (NAMES.has(command.name) || command.category === 'downloader'));

let active = 0;
const queue = [];
const perUser = new Map();
const who = (ctx) => String(ctx.sender || '').split('@')[0].split(':')[0];
const bump = (u, d) => { const n = (perUser.get(u) || 0) + d; if (n <= 0) perUser.delete(u); else perUser.set(u, n); };

const next = () => {
  while (active < MAX && queue.length) {
    const job = queue.shift();
    active++;
    job.start();
  }
};

const run = (ctx, task) => new Promise((resolve, reject) => {
  const u = who(ctx);
  if (!ctx.isOwner && (perUser.get(u) || 0) >= PER_USER) {
    ctx.reply('⏳ ' + 'ᴘʟᴇᴀsᴇ ᴡᴀɪᴛ — ʏᴏᴜʀ ᴘʀᴇᴠɪᴏᴜs ᴅᴏᴡɴʟᴏᴀᴅ ɪs sᴛɪʟʟ ʀᴜɴɴɪɴɢ').catch(() => {});
    return resolve();
  }
  if (queue.length >= QMAX) {
    ctx.reply('🚦 ' + 'ᴛʜᴇ ᴅᴏᴡɴʟᴏᴀᴅ ᴍᴀᴄʜɪɴᴇ ɪs ᴠᴇʀʏ ʙᴜsʏ — ᴘʟᴇᴀsᴇ ᴛʀʏ ᴀɢᴀɪɴ ɪɴ ᴀ ᴍɪɴᴜᴛᴇ').catch(() => {});
    return resolve();
  }
  bump(u, 1);
  let freed = false;
  const free = () => { if (freed) return; freed = true; bump(u, -1); active = Math.max(0, active - 1); next(); };
  const job = {
    start: () => {
      const timer = setTimeout(() => { free(); }, TIMEOUT);
      Promise.resolve().then(task).then(resolve, reject).finally(() => { clearTimeout(timer); free(); });
    }
  };
  if (active < MAX) { active++; job.start(); return; }
  queue.push(job);
  ctx.reply(`⏳ ǫᴜᴇᴜᴇ ᴘᴏsɪᴛɪᴏɴ #${queue.length} — ʏᴏᴜʀ ᴅᴏᴡɴʟᴏᴀᴅ sᴛᴀʀᴛs sᴏᴏɴ`).catch(() => {});
});

const stats = () => ({ active, queued: queue.length, max: MAX });
module.exports = { run, isDownload, stats };
