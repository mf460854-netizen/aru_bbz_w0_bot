// Extra Telegram commands (work in private chat AND in any group the bot is in):
//   /ai <question>   /song <name|link>   /video <name|link>   /tts <text>   /ping
//   group only:  /top  /groupinfo   — used in a private chat the bot answers "add me to your group as admin first"
const fs = require('fs');
const path = require('path');
const config = require('../config');
const mediaurl = require('./mediaurl');
const tg = require('./tgtheme');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const FILE = path.join(__dirname, '..', 'data', 'tg-activity.json');

// ---------- message counter for /top (groups) ----------
let counts = {};
try { counts = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (_) { counts = {}; }
let dirty = false;
const record = (ctx) => {
  if (!ctx.chat || !ctx.from || ctx.from.is_bot || !/group/.test(ctx.chat.type)) return;
  const g = (counts[ctx.chat.id] = counts[ctx.chat.id] || { users: {} });
  const u = (g.users[ctx.from.id] = g.users[ctx.from.id] || { n: 0, name: '' });
  u.n++; u.name = [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' ') || ctx.from.username || String(ctx.from.id);
  dirty = true;
};
setInterval(() => { if (!dirty) return; dirty = false; try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(counts)); } catch (_) {} }, 30000).unref();

const addToGroupMsg = (ctx) => {
  const user = ctx.botInfo && ctx.botInfo.username;
  return ctx.reply(
    tg.box('👥 Group-Only Command', ['এটা শুধু গ্রুপের কমান্ড।', '', 'আগে আপনার গ্রুপে <b>অ্যাডমিন</b> দিয়ে বট অ্যাড করুন, তারপর কমান্ড দিন।', 'Add me to your group as admin first, then use the command.']),
    { parse_mode: 'HTML', ...(user ? { reply_markup: { inline_keyboard: [[{ text: '➕ Add me to a group', url: `https://t.me/${user}?startgroup=true&admin=delete_messages+invite_users+pin_messages+restrict_members` }]] } } : {}) }
  );
};
const inGroup = (ctx) => /group/.test((ctx.chat || {}).type || '');

const argOf = (ctx) => String((ctx.message && ctx.message.text) || '').replace(/^\/\w+(@\w+)?\s*/, '').trim();

const register = (bot) => {
  // count every group message (the gate in telegram.js lets only commands through, so the counter listens first)
  bot.use(async (ctx, next) => { try { record(ctx); } catch (_) {} return next(); });

  bot.command('ping', async (ctx) => {
    const t0 = Date.now();
    const m = await ctx.reply('🏓 pinging…');
    const ms = Date.now() - t0;
    const text = tg.box('⚡ Ping Pong', [`Speed: <b>${ms} ms</b>`, `Status: <b>Online</b> 🟢`, `Prefix: <code>${esc(config.prefix)}</code>`]);
    const v = config.media.pingVideo;
    try { if (v) { await ctx.replyWithVideo(mediaurl.tg(v), { caption: text, parse_mode: 'HTML' }); return ctx.telegram.deleteMessage(m.chat.id, m.message_id).catch(() => {}); } } catch (_) { /* video refused */ }
    return ctx.telegram.editMessageText(m.chat.id, m.message_id, undefined, text, { parse_mode: 'HTML' }).catch(() => {});
  });

  bot.command('ai', async (ctx) => {
    const q = argOf(ctx) || String((ctx.message.reply_to_message && (ctx.message.reply_to_message.text || ctx.message.reply_to_message.caption)) || '');
    if (!q) return ctx.reply(tg.box('🤖 Ask AI', ['Usage: <code>/ai your question</code>', 'Or reply to a message with /ai']), { parse_mode: 'HTML' });
    ctx.sendChatAction('typing').catch(() => {});
    const { askAI } = require('./ai');
    const r = await askAI(q.slice(0, 1500), { system: 'You are a smart, friendly assistant. Answer in the SAME language the user writes (Bengali, Banglish, English...). Be accurate and concise.' });
    return ctx.reply(r.ok ? tg.box('🤖 AI', [tg.esc(r.text)]) : tg.box('😵 AI Busy', ['Try again in a moment.']), { parse_mode: 'HTML', reply_to_message_id: ctx.message.message_id });
  });

  const media = (kind) => async (ctx) => {
    const q = argOf(ctx);
    if (!q) return ctx.reply(kind === 'video' ? '🎬 /video <name or YouTube link>' : '🎵 /song <name or YouTube link>');
    const yt = require('./youtube');
    const wait = await ctx.reply(kind === 'video' ? '🎬 searching…' : '🎵 searching…');
    try {
      const v = await yt.resolve(q);
      if (!v) return ctx.telegram.editMessageText(wait.chat.id, wait.message_id, undefined, '❌ nothing found').catch(() => {});
      await ctx.telegram.editMessageText(wait.chat.id, wait.message_id, undefined, `⬇️ ${v.title}`).catch(() => {});
      const got = await yt.download(v.url, kind === 'video' ? 'video' : 'audio');
      const name = String(v.title || 'youtube').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60);
      if (kind === 'video') await ctx.replyWithVideo({ source: got.buffer, filename: `${name}.mp4` }, { caption: `🎬 ${v.title}`, supports_streaming: true });
      else await ctx.replyWithAudio({ source: got.buffer, filename: `${name}.mp3` }, { title: v.title, performer: v.author || 'YouTube', caption: `🎵 ${v.title}` });
      ctx.telegram.deleteMessage(wait.chat.id, wait.message_id).catch(() => {});
    } catch (e) { ctx.telegram.editMessageText(wait.chat.id, wait.message_id, undefined, `💥 failed: ${String(e.message).slice(0, 80)}`).catch(() => {}); }
  };
  bot.command(['song', 'play', 'music'], media('audio'));
  bot.command(['video', 'ytmp4'], media('video'));

  bot.command('tts', async (ctx) => {
    const text = argOf(ctx) || String((ctx.message.reply_to_message && ctx.message.reply_to_message.text) || '');
    if (!text) return ctx.reply('🗣 /tts <text>   (Bangla, English, Hindi …)');
    ctx.sendChatAction('record_voice').catch(() => {});
    try {
      const { speak } = require('./voice');
      const { buffer } = await speak(text);
      return ctx.replyWithAudio({ source: buffer, filename: 'voice.mp3' }, { title: 'TTS', performer: config.botName.normalize('NFKC') });
    } catch (e) { return ctx.reply('💥 tts failed: ' + String(e.message).slice(0, 80)); }
  });

  // ---------- group only ----------
  bot.command('top', async (ctx) => {
    if (!inGroup(ctx)) return addToGroupMsg(ctx);
    const g = counts[ctx.chat.id];
    const rows = g ? Object.values(g.users).sort((a, b) => b.n - a.n).slice(0, 15) : [];
    if (!rows.length) return ctx.reply(tg.box('🏆 Top Members', ['No messages counted yet — chat a bit first!']), { parse_mode: 'HTML' });
    const total = Object.values(g.users).reduce((s, u) => s + u.n, 0);
    const medal = ['🥇', '🥈', '🥉'];
    const bar = (n) => '█'.repeat(Math.max(1, Math.round((n / rows[0].n) * 8))).padEnd(8, '░');
    return ctx.reply(tg.box('🏆 Top Members', [`Group: <b>${esc(ctx.chat.title || '')}</b>`, `Messages: <b>${total}</b>`, '', ...rows.map((u, i) => `${medal[i] || String(i + 1).padStart(2, '0') + '.'} ${esc(u.name)} — <b>${u.n}</b> (${Math.round((u.n / total) * 100)}%)`)]), { parse_mode: 'HTML' });
  });

  bot.command(['groupinfo', 'ginfo'], async (ctx) => {
    if (!inGroup(ctx)) return addToGroupMsg(ctx);
    try {
      const [chat, count, admins] = await Promise.all([ctx.telegram.getChat(ctx.chat.id), ctx.telegram.getChatMembersCount(ctx.chat.id), ctx.telegram.getChatAdministrators(ctx.chat.id)]);
      const owner = admins.find((a) => a.status === 'creator');
      const nm = (a) => esc([a.user.first_name, a.user.last_name].filter(Boolean).join(' ') || a.user.username || a.user.id);
      return ctx.reply([
        `👥 <b>${esc(chat.title)}</b>`, `🆔 <code>${chat.id}</code>`, `👤 Members: <b>${count}</b>`,
        owner ? `👑 Owner: ${nm(owner)}` : '',
        `🛡️ Admins (${admins.filter((a) => a.status !== 'creator').length}): ${admins.filter((a) => a.status !== 'creator' && !a.user.is_bot).map(nm).join(', ') || '—'}`,
        chat.description ? `\n📝 ${esc(chat.description).slice(0, 300)}` : ''
      ].filter(Boolean).join('\n'), { parse_mode: 'HTML' });
    } catch (e) { return ctx.reply('⚠️ ' + e.message); }
  });
};

module.exports = { register, addToGroupMsg };
