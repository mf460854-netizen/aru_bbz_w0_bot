// Telegram owner panel -> WhatsApp BROADCAST engine
//   📣 DM members : every member of every group of the chosen connected number(s) gets a private message
//                   (numbers are found from the groups of each connected id, deduplicated, own/bot numbers skipped)
//   📢 Post in groups : the message is posted in every group of the chosen number(s)
// Text or a photo with caption. Preview + confirm first, live progress, ⛔ stop button.
// Sending is deliberately paced (random 1.5–3.5s, a rest every 40 DMs, a cap per number) because WhatsApp
// bans numbers that bulk-message too fast. Messages to people who never wrote to the number can still get it flagged — use with care.
const theme = require('./theme');
const tg = require('./tgtheme');
const config = require('../config');

const jobs = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const num = (j) => String(j || '').split('@')[0].split(':')[0];
const MAX_PER_NUMBER = Number(process.env.BROADCAST_MAX_PER_NUMBER) || 400;

const memberJid = (p) => (typeof p === 'string' ? p : (p && (p.phoneNumber || p.id)) || '');

// who will receive it
const selfJid = (sock) => `${num(sock.user.id)}@s.whatsapp.net`;

const buildAudience = async (d, scope, mode) => {
  const online = [];
  for (const id of d.sessions.list()) {
    const sock = d.sessions.active.get(String(id));
    if (!sock || !sock.user) continue;
    if (scope !== 'all' && d.linkedNumber(id) !== scope) continue;
    online.push({ sid: String(id), sock, self: num(sock.user.id) });
  }
  // mode "self": exactly where the "bot connected" message goes — every connected number's own chat (safe, no strangers)
  if (mode === 'self') {
    return { entries: online.map((o) => ({ sid: o.sid, sock: o.sock, jid: selfJid(o.sock), label: o.self })), numbers: online.length, groups: 0 };
  }
  const botNumbers = new Set(online.map((o) => o.self));
  const entries = [];
  const seen = new Set();
  let groupCount = 0;
  for (const o of online) {
    let groups = [];
    try { groups = Object.values(await Promise.race([o.sock.groupFetchAllParticipating(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 30000))])); }
    catch (_) { continue; }
    groupCount += groups.length;
    if (mode === 'groups') { for (const g of groups) entries.push({ sid: o.sid, sock: o.sock, jid: g.id, label: g.subject || g.id }); continue; }
    for (const g of groups) {
      for (const p of g.participants || []) {
        const jid = memberJid(p);
        const n = num(jid);
        if (!jid || !n || botNumbers.has(n) || seen.has(n) || config.isOwnerNumber(n)) continue;
        seen.add(n);
        entries.push({ sid: o.sid, sock: o.sock, jid: jid.includes('@') ? jid : `${n}@s.whatsapp.net`, label: n });
      }
    }
  }
  return { entries, numbers: online.length, groups: groupCount };
};

const payload = (job) => {
  const text = job.style === 'plain' ? job.content.text : theme.box('📢 ʙʀᴏᴀᴅᴄᴀsᴛ', job.content.text.split('\n'));
  return job.content.image ? { image: job.content.image, caption: text } : { text: job.style === 'plain' ? theme.RAW + text : text };
};

const preview = (d, job) => {
  const t = job.content.text;
  return [
    tg.box('📣 Broadcast Ready', []),
    '',
    `🎯 Mode: <b>${job.mode === 'self' ? 'Bot users (their connect chat)' : job.mode === 'dm' ? 'DM every group member' : 'Post in every group'}</b>`,
    `📱 Numbers: <b>${job.audience.numbers}</b> · 👥 Groups: <b>${job.audience.groups}</b>`,
    `✉️ Recipients: <b>${job.audience.entries.length}</b>${job.mode === 'dm' ? ' (unique people)' : job.mode === 'self' ? ' connected numbers' : ' groups'}`,
    `⏱ About <b>${Math.max(1, Math.round((job.audience.entries.length * (job.mode === 'dm' ? 2.6 : job.mode === 'self' ? 1.5 : 3.7)) / 60))}</b> min` + (job.mode === 'dm' ? ` · max ${MAX_PER_NUMBER} per number` : ''),
    `🖼 ${job.content.image ? 'with photo' : 'text only'} · style: <b>${job.style}</b>`,
    '',
    '<b>Preview:</b>',
    `<blockquote>${d.escape(t.length > 700 ? t.slice(0, 700) + '…' : t)}</blockquote>`,
    job.mode === 'dm' ? '\n⚠️ <i>WhatsApp can ban numbers that message many strangers. Sending is slowed down on purpose.</i>' : ''
  ].join('\n');
};

const confirmKb = (d, id) => d.KB([d.G('✅ Send now', `dmcast:go:${id}`)], [d.B('🎨 Style: box / plain', `dmcast:style:${id}`), d.R('❌ Cancel', `dmcast:no:${id}`)]);

const run = async (d, ctx, job, progressMsg) => {
  const total = job.audience.entries.length;
  const perNumber = new Map();
  let sent = 0, failed = 0, skipped = 0, streak = 0, lastEdit = 0;
  const edit = async (final) => {
    if (!final && Date.now() - lastEdit < 6000) return;
    lastEdit = Date.now();
    const bar = '█'.repeat(Math.round(((sent + failed + skipped) / Math.max(1, total)) * 12)).padEnd(12, '░');
    const text = `${final ? (job.stop ? '⛔ <b>Stopped</b>' : '✅ <b>Finished</b>') : '📨 <b>Sending…</b>'}\n\n${bar} ${sent + failed + skipped}/${total}\n✅ sent: <b>${sent}</b>   ❌ failed: <b>${failed}</b>   ⏭ skipped: <b>${skipped}</b>`;
    try { await ctx.telegram.editMessageText(progressMsg.chat.id, progressMsg.message_id, undefined, text, { parse_mode: 'HTML', ...(final ? {} : d.KB([d.R('⛔ Stop', `dmcast:stop:${job.id}`)])) }); } catch (_) { /* unchanged text */ }
  };
  for (const e of job.audience.entries) {
    if (job.stop) break;
    const used = perNumber.get(e.sid) || 0;
    if (job.mode === 'dm' && used >= MAX_PER_NUMBER) { skipped++; continue; }
    try {
      await e.sock.sendMessage(e.jid, payload(job));
      sent++; streak = 0; perNumber.set(e.sid, used + 1);
    } catch (_) {
      failed++; streak++;
      if (streak >= 12) { job.stop = true; job.reason = 'too many errors in a row'; break; }
    }
    await edit(false);
    if (job.mode === 'dm') {
      await sleep(rand(1500, 3500));
      if ((sent + failed) % 40 === 0) await sleep(rand(25000, 40000)); // a rest, like a human
    } else if (job.mode === 'self') await sleep(rand(700, 1500));
    else await sleep(rand(2500, 5000));
  }
  await edit(true);
  jobs.delete(job.id);
  if (job.reason) await ctx.reply(`⚠️ stopped: ${job.reason}`).catch(() => {});
};

// every group of the connected number(s): query = number / session id / group name part / jid part / "all"
const jidExplorer = async (d, query) => {
  const q = String(query || '').trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const out = [];
  for (const id of d.sessions.list()) {
    const sock = d.sessions.active.get(String(id));
    if (!sock || !sock.user) continue;
    const number = d.linkedNumber(id) || num(sock.user.id);
    const sessionHit = !q || q === 'all' || (digits.length >= 4 && number.includes(digits)) || String(id).toLowerCase().includes(q);
    let groups = [];
    try { groups = Object.values(await Promise.race([sock.groupFetchAllParticipating(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 30000))])); } catch (_) { continue; }
    const rows = groups.filter((g) => sessionHit || String(g.subject || '').toLowerCase().includes(q) || String(g.id).toLowerCase().includes(q));
    if (rows.length) out.push({ number, rows: rows.sort((a, b) => String(a.subject).localeCompare(String(b.subject))) });
  }
  return out;
};

const register = (bot, d) => {
  // 1) choose scope -> ask for the content
  bot.action(/^dmcast:start:([^:]+):(dm|groups|self)$/, async (ctx) => {
    if (!d.isAdmin(ctx)) return ctx.answerCbQuery('🔒', { show_alert: true }).catch(() => {});
    await ctx.answerCbQuery().catch(() => {});
    const [, scope, mode] = ctx.match;
    d.pending.set(String(ctx.from.id), { type: 'dmbc', scope, mode, exp: Date.now() + 10 * 60 * 1000 });
    return d.render(ctx, `📣 <b>${mode === 'self' ? 'Broadcast to bot users' : mode === 'dm' ? 'DM every group member' : 'Post in every group'}</b> — ${scope === 'all' ? 'ALL connected numbers' : '+' + d.escape(scope)}\n\nSend the message now: <b>text</b>, or a <b>photo with a caption</b>.\n(Your news / notice — it is sent as you type it.)`, d.KB([d.R('↩️ Cancel', 'panel:back')]));
  });
  bot.action(/^dmcast:style:(\w+)$/, async (ctx) => {
    const job = jobs.get(ctx.match[1]); if (!job || String(job.owner) !== String(ctx.from.id)) return ctx.answerCbQuery('expired', { show_alert: true }).catch(() => {});
    job.style = job.style === 'box' ? 'plain' : 'box';
    await ctx.answerCbQuery(job.style).catch(() => {});
    return d.render(ctx, preview(d, job), confirmKb(d, job.id));
  });
  bot.action(/^dmcast:no:(\w+)$/, async (ctx) => { jobs.delete(ctx.match[1]); await ctx.answerCbQuery('cancelled').catch(() => {}); return d.render(ctx, '❌ Broadcast cancelled.', d.KB([d.B('↩️ Panel', 'panel:back')])); });
  bot.action(/^dmcast:stop:(\w+)$/, async (ctx) => { const j = jobs.get(ctx.match[1]); if (j) j.stop = true; return ctx.answerCbQuery('⛔ stopping…').catch(() => {}); });
  bot.action(/^dmcast:go:(\w+)$/, async (ctx) => {
    const job = jobs.get(ctx.match[1]);
    if (!job || String(job.owner) !== String(ctx.from.id) || !d.isAdmin(ctx)) return ctx.answerCbQuery('expired', { show_alert: true }).catch(() => {});
    if (job.running) return ctx.answerCbQuery('already running').catch(() => {});
    job.running = true;
    await ctx.answerCbQuery('🚀 started').catch(() => {});
    const msg = await ctx.reply('📨 <b>Sending…</b>', { parse_mode: 'HTML', ...d.KB([d.R('⛔ Stop', `dmcast:stop:${job.id}`)]) });
    run(d, ctx, job, msg).catch((e) => ctx.reply('⚠️ ' + e.message).catch(() => {}));
  });
};

// the owner sent the content (text or photo + caption)
const onContent = async (d, ctx, p) => {
  const m = ctx.message || {};
  const text = String(m.text || m.caption || '').trim();
  if (!text) { await ctx.reply('⚠️ Send some text (or a photo with a caption).'); return true; }
  let image = null;
  if (m.photo && m.photo.length) {
    try {
      const link = await ctx.telegram.getFileLink(m.photo[m.photo.length - 1].file_id);
      image = Buffer.from(await (await fetch(link.href || String(link))).arrayBuffer());
    } catch (e) { await ctx.reply('⚠️ could not read the photo: ' + e.message); return true; }
  }
  d.pending.delete(String(ctx.from.id));
  const wait = await ctx.reply('🔎 Collecting groups and members…');
  const audience = await buildAudience(d, p.scope, p.mode);
  if (!audience.entries.length) {
    await ctx.telegram.editMessageText(wait.chat.id, wait.message_id, undefined, '⚠️ Nobody to send to — is the number online and in groups?').catch(() => {});
    return true;
  }
  const job = { id: Math.random().toString(36).slice(2, 10), owner: ctx.from.id, mode: p.mode, scope: p.scope, content: { text, image }, audience, style: 'box', stop: false };
  jobs.set(job.id, job);
  setTimeout(() => jobs.delete(job.id), 30 * 60 * 1000).unref();
  await ctx.telegram.editMessageText(wait.chat.id, wait.message_id, undefined, preview(d, job), { parse_mode: 'HTML', ...confirmKb(d, job.id) });
  return true;
};

module.exports = { register, onContent, buildAudience, jidExplorer };
