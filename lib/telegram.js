// PAIR bot (token = BOT_TOKEN). Handles WhatsApp pairing (/pair), the owner
// control panel (/panel) and admin tools (/status /restart /logout /ping).
// Panel navigation edits the SAME message (one tap = back, no new messages).
// Video header shows ONLY on /start. Buttons are color-coded.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { Telegraf, Markup } = require('telegraf');
const config = require('../config');
const sessions = require('./sessions');
const wa = require('./whatsapp');
const pair = require('./pair');
const phone = require('./phone');
const store = require('./store');
const dmcast = require('./dmcast');
const tgcmds = require('./tgcmds');

const RESTART_FILE = path.join(__dirname, '..', 'restart.json');

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bold = (v) => String(v).replace(/\d/g, (d) => String.fromCodePoint(0x1d7ce + Number(d)));
const mention = (u) => `<a href="tg://user?id=${u.id}">${escape(u.username ? '@' + u.username : u.first_name)}</a>`;
const numberOf = (jid) => (jid ? String(jid).split('@')[0].split(':')[0] : null);
const shortName = () => require('./custom').botName().replace(/⟡/g, '').trim();

const adminIds = () => String(config.telegram.ownerId).split(',').map((id) => id.trim()).filter(Boolean);
const isAdmin = (ctx) => adminIds().includes(String(ctx.from.id));

const linkedNumber = (id) => {
  const sock = sessions.active.get(String(id));
  const live = sock && sock.user && numberOf(sock.user.id);
  if (live) return live;
  try {
    const creds = JSON.parse(fs.readFileSync(path.join(sessions.dir(id), 'creds.json'), 'utf8'));
    return numberOf(creds && creds.me && creds.me.id);
  } catch (_) { return null; }
};
const removeSession = async (id) => { await pair.cancel(id).catch(() => {}); await wa.logout(id); };

/* ---------- sending: video ONLY on /start, plain text everywhere else ---------- */
const extra = (markup = {}) => ({ parse_mode: 'HTML', ...(markup && markup.reply_markup ? markup : {}) });
// one-message navigation: edit the message the button is on (callbacks), else send new (command)
const render = async (ctx, body, markup = {}) => {
  if (ctx.callbackQuery) {
    try { return await ctx.editMessageText(body, extra(markup)); }
    catch (e) { if (/not modified/i.test(e.message)) return; /* fall back to a new message */ }
  }
  return ctx.reply(body, extra(markup));
};
const startCard = async (ctx, body, markup = {}) => {
  const e = extra(markup);
  const v = config.media.dmVideo, i = config.media.dmImage;
  try { if (v) return await ctx.replyWithVideo(require('./mediaurl').tg(v), { ...e, caption: body }); if (i) return await ctx.replyWithPhoto(require('./mediaurl').tg(i), { ...e, caption: body }); } catch (e2) { console.error('[telegram] start media:', e2.message); }
  return ctx.reply(body, e);
};

/* ---------- color buttons — REAL Telegram button colors (Bot API `style`)
   success = green · primary = blue · danger = red. No emoji squares. */
const KB = (...rows) => Markup.inlineKeyboard(rows.map((r) => [].concat(r).filter(Boolean)).filter((r) => r.length));
const mk = (style) => (t, d) => ({ text: t, callback_data: d, style });
const R = mk('danger');   // red   — destructive / cancel
const G = mk('success');  // green — primary action
const B = mk('primary');  // blue  — secondary / navigation
const urlBtn = (text, url, style = 'primary') => (url && /^https?:\/\//i.test(url) ? { text, url, style } : null);
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg || 'timeout')), ms))]);

const dmWelcome = (ctx) => {
  if (!isAdmin(ctx)) return [
    `🦋 ${mention(ctx.from)}`,
    '',
    `✨ ${escape(shortName())}`,
    '',
    '🎀 WhatsApp pairing happens in our pair group.',
    '',
    '🎨 The look of the bot is managed by the owner.'
  ].join('\n');
  const list = sessions.list();
  const online = list.filter((id) => wa.isConnected(id)).length;
  return [
    '𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳',
    'ᴀᴅᴠᴀɴᴄᴇᴅ ᴡʜᴀᴛsᴀᴘᴘ ᴀɪ ᴍᴀɴᴀɢᴇᴍᴇɴᴛ sʏsᴛᴇᴍ',
    '',
    `📦 Version: ${require('./updater').version()}`,
    `🟢 Status: online`,
    `📱 Sessions: ${list.length} (${online} connected)`,
    `👑 Owner: ${escape(config.owner.display || config.owner.name)}`,
    `🧩 Features: ${require('./loader').all().length} WhatsApp commands`,
    `⏱ Server uptime: ${Math.floor(process.uptime() / 3600)}h ${Math.floor((process.uptime() % 3600) / 60)}m`
  ].join('\n');
};
const dmKb = (ctx) => {
  if (!isAdmin(ctx)) return KB([urlBtn('🎀 Pair Group', config.telegram.groupLink, 'primary')]);
  return KB(
    [B('📊 Dashboard', 'hub:dashboard'), B('🤖 AI Center', 'hub:ai')],
    [B('📱 Session Manager', 'hub:sessions'), B('👥 Group Manager', 'hub:groups')],
    [B('🧩 Plugin Management', 'hub:plugins'), B('⚙️ Automation', 'hub:automation')],
    [B('🛡 Security Center', 'hub:security'), B('🖥 Server Monitoring', 'hub:server')],
    [B('🗂 Backup Center', 'hub:backup'), B('📜 Logs', 'hub:logs')],
    [B('🔧 Bot Configuration', 'hub:settings'), B('❓ Help & Support', 'hub:help')]
  );
};

/* ---------- admin hub pages (Part 8) ---------- */
const hubBack = () => KB([B('⬅️ Back', 'home')]);
const hubLoading = async (ctx) => { try { await ctx.answerCbQuery('Loading…').catch(() => {}); } catch (_) {} };
const hubPages = {
  dashboard: async () => {
    const list = sessions.list();
    const online = list.filter((id) => wa.isConnected(id)).length;
    return ['📊 <b>Dashboard</b>', '',
      `📱 Sessions: ${list.length} (${online} online)`,
      `🧩 Commands loaded: ${require('./loader').all().length}`,
      `🧠 AI users tracked: ${require('./aimemory').stats().users} (groups: ${require('./aimemory').stats().groups})`,
      `🎟 Open tickets: ${require('./tickets').open().length}`,
      `💎 Pending orders: ${require('./shop').list('pending').length}`,
      `⏱ Bot uptime: ${Math.floor(process.uptime() / 3600)}h ${Math.floor((process.uptime() % 3600) / 60)}m`].join('\n');
  },
  ai: async () => [
    '🤖 <b>AI Center</b>', '',
    'Chat AI: /ai &lt;question&gt; (also .chat on WhatsApp — remembers context, .persona to set a tone, .see to read an image)',
    'Providers: Groq / Gemini — set GROQ_API_KEY / GEMINI_API_KEYS in .env',
    '', '<i>Multi-provider auto-fallback, group AI limits and a full AI dashboard are planned for a later phase.</i>'
  ].join('\n'),
  sessions: async () => {
    const list = sessions.list();
    const lines = list.length ? list.map((id) => `• <code>${escape(linkedNumber(id) || id)}</code> — ${wa.isConnected(id) ? '🟢 online' : '🔴 offline'}`) : ['No sessions yet.'];
    return ['📱 <b>Session Manager</b>', '', ...lines, '', 'Full controls: /panel'].join('\n');
  },
  groups: async () => ['👥 <b>Group Manager</b>', '', 'Broadcast, group list and group tools live in /panel → pick a number → Groups / Broadcast.'].join('\n'),
  downloads: async () => ['📥 <b>Download Center</b>', '', 'WhatsApp: .play / .song / .ytmp3 / .ytmp4 / .tiktok / .igdl / .fbdl', 'Queue: ' + (process.env.DL_CONCURRENCY || 3) + ' concurrent, ' + (process.env.DL_TIMEOUT || 600) + 's timeout.'].join('\n'),
  security: async () => {
    const security = require('./security');
    const log = security.recent(6).map((l) => escape(l)).join('\n') || 'no events yet';
    return ['🛡 <b>Security Center</b>', '',
      '• Telegram admin access: numeric OWNER_ID only',
      '• WA send rate limiter: RL_RATE/RL_BURST (anti-ban)',
      '• Web panel: per-IP rate limit + expiring keys + audit log',
      `• Maintenance mode: ${security.maintenanceOn() ? '🔴 ON (only owner gets replies)' : '🟢 off'}  (/maintenance on WhatsApp)`,
      '', '<b>Recent audit events</b>', log, '', 'Full session backups never leave through the private monitor bot.'].join('\n');
  },
  automation: async () => {
    const auto = require('./automation');
    const rep = auto.scheduledReport();
    const log = auto.recent(6).map((r) => escape(`${new Date(r.at).toLocaleTimeString()} [${r.kind}] ${r.detail}`));
    return ['⚙️ <b>Automation Studio</b>', '',
      '• Daily recurring messages: .schedule',
      '• One-time announcements: .announce',
      '• Reminders: .remind',
      '• Event rules (if message X, do Y): .automation',
      `• Daily server report to this bot: ${rep ? 'ON at ' + String(rep.hh).padStart(2, '0') + ':' + String(rep.mm).padStart(2, '0') : 'off'} (.scheduledreport)`,
      '', '<b>Recent activity</b>', log.length ? log.join('\n') : 'none yet', '', 'Full history: .automationlog'].join('\n');
  },
  plugins: async () => {
    const plugins = require('./plugins');
    const rows = plugins.list();
    if (!rows.length) return ['🧩 <b>Plugin Management</b>', '', 'No plugin files yet — drop a .js plugin into plugins/available/ on the server, then use .plugin activate &lt;file&gt; on WhatsApp.'].join('\n');
    const lines = rows.map((r) => `• <b>${escape(r.manifest ? r.manifest.name : r.file)}</b>${r.manifest ? ' v' + escape(r.manifest.version) : ''} — ${r.active ? '🟢 active' : (r.ok ? '⚪ installed' : '🔴 broken: ' + escape(r.error))}${r.updateAvailable ? ' ⬆️' : ''}`);
    return ['🧩 <b>Plugin Management</b>', '', ...lines, '', 'Manage with .plugin activate/deactivate/health on WhatsApp.'].join('\n');
  },
  analytics: async () => ['📊 <b>Analytics</b>', '', `Sessions: ${sessions.list().length}`, `Commands: ${require('./loader').all().length}`, '<i>Per-command / per-group usage analytics are planned for a later phase.</i>'].join('\n'),
  server: async () => { const m = require('./monitor'); return '🖥 <b>Server Status</b>\n\n' + escape(await m.serverReport()).replace(/\n/g, '\n'); },
  backup: async (ctx) => { require('./monitor').sendBackup(); return '🗂 <b>Backup Center</b>\n\nA source backup is on its way to the private monitor bot.\nSettings/full backup: /backup or /backup full here.'; },
  settings: async () => ['🔧 <b>Settings</b>', '', `Prefix: ${config.prefix}`, `Mode: ${config.mode}`, config.customizeBot && config.customizeBot.link ? `Customize panel: ${escape(config.customizeBot.link)}` : 'Customize panel: not configured'].join('\n'),
  help: async () => COMMANDS_TEXT(),
  logs: async () => {
    const security = require('./security');
    const mon = require('./monitor');
    const sec = security.recent(10).map(escape);
    const err = (mon.recent ? mon.recent(10) : []).map(escape);
    return ['📜 <b>Logs</b>', '', '<b>Security</b>', sec.length ? sec.join('\n') : 'none', '', '<b>Errors</b>', err.length ? err.join('\n') : 'none'].join('\n');
  }
};

/* ---------- pending (broadcast text only) ---------- */
const pending = new Map();
const INPUT_TTL = 3 * 60 * 1000;

/* ---------- owner panel ---------- */
const panelState = {};
const collect = () => Promise.all(sessions.list().map(async (id) => {
  const number = linkedNumber(id) || '-';
  const sock = sessions.active.get(String(id));
  return { id, number, online: !!(sock && sock.user) };
}));
// restart-proof lookup: every callback encodes the PHONE NUMBER (not a fragile
// array index), so a click still resolves even after the bot restarted and the
// in-memory panelState was wiped. panelState only caches the group/member lists.
const findUser = (number) => {
  for (const id of sessions.list()) {
    if (linkedNumber(id) === number) return { id, number };
  }
  return null;
};
const cacheOf = (ctx) => {
  panelState[ctx.from.id] = panelState[ctx.from.id] || { groups: {}, members: {} };
  return panelState[ctx.from.id];
};
const groupCache = new Map();
const groupsOf = async (sock) => {
  const key = String(sock.user && sock.user.id);
  const hit = groupCache.get(key);
  if (hit && Date.now() - hit.t < 45000) return hit.v;
  const all = Object.values(await withTimeout(sock.groupFetchAllParticipating(), 20000, 'WhatsApp took too long — try again'));
  const out = all.map((g) => ({ name: g.subject || '-', jid: g.id, members: (g.participants || []).length, participants: g.participants || [] }));
  groupCache.set(key, { t: Date.now(), v: out });
  return out;
};
const inviteLink = async (sock, gid) => {
  try { const code = await withTimeout(sock.groupInviteCode(gid), 8000); return code ? 'https://chat.whatsapp.com/' + code : '—'; }
  catch (_) { return '—'; }
};
// is the WA account (the paired user) an admin of this group?
const userIsAdmin = (sock, participants) => {
  const me = String(sock.user && sock.user.id || '').split('@')[0].split(':')[0];
  return participants.some((p) => p.admin && String(p.id).split('@')[0].split(':')[0] === me);
};
// bot on/off in a group (per-session, per-group). default ON.
const botOnOf = (sid, gid) => { try { return store.group(sid, gid).botOn !== false; } catch (_) { return true; } };
const toggleBotOn = (sid, gid) => { const g = store.group(sid, gid); g.botOn = g.botOn === false ? true : false; store.save(sid); return g.botOn; };

const panelUsers = async (ctx) => {
  if (!isAdmin(ctx)) return render(ctx, '<b>🔒 Access denied</b>');
  if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
  if (!sessions.list().length) return render(ctx, `✦「 🛰️ ${bold('PANEL')} 」✦\n\n╰─ 🔴 ${bold('No Users Yet!')}`);
  const users = await collect();
  cacheOf(ctx).users = users;
  const online = users.filter((u) => u.online).length;
  const listed = users.filter((u) => u.number !== '-');
  const head = [
    '╭━━━〔 🛰️ ᴏᴡɴᴇʀ ᴘᴀɴᴇʟ 〕━━━╮',
    '',
    `├ 👥 ${bold('Connected numbers')} ➜ ${bold(listed.length)}`,
    `├ 🟢 ${bold('Online')} ➜ ${bold(online)}`,
    `╰ 🔴 ${bold('Offline')} ➜ ${bold(listed.length - online)}`,
    '',
    ...listed.slice(0, 40).map((u, i) => `${i + 1}. ${u.online ? '🟢' : '🔴'} +${escape(u.number)}`),
    listed.length > 40 ? `… +${listed.length - 40} more` : '',
    '',
    '👇 tap a number to manage / unlink'
  ].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
  const rows = users.map((u) => (u.number === '-'
    ? [R(`⚠️ not linked (${String(u.id).slice(0, 14)}) — remove`, 'panel:rmid:' + u.id)]
    : [u.online ? G(`🟢  +${u.number}`, 'panel:u:' + u.number) : R(`🔴  +${u.number}`, 'panel:u:' + u.number)]));
  rows.push([G('📣 Broadcast To Bot Users', 'dmcast:start:all:self')]);
  rows.push([G('📣 DM Group Members ⚠️', 'dmcast:start:all:dm'), G('📢 Post In All Groups', 'dmcast:start:all:groups')]);
  rows.push([B('🔄 Refresh', 'panel:back')]);
  return render(ctx, head, KB(...rows));
};

// user info: groups count, admin count, jid, link + group list. number-based.
const panelUserInfo = async (ctx, number) => {
  if (!isAdmin(ctx)) return render(ctx, '<b>🔒 Access denied</b>');
  const u = findUser(number);
  if (!u) {
    await ctx.answerCbQuery('User not found — refresh with /panel.', { show_alert: true }).catch(() => {});
    return panelUsers(ctx);
  }
  const sock = sessions.active.get(String(u.id));
  await ctx.answerCbQuery().catch(() => {});
  if (!sock || !sock.user) {
    return render(ctx, `🔴 <b>+${escape(number)}</b>\n\n⚠️ session offline — reconnect it on WhatsApp to manage groups.`, KB([R('🗑 Unlink this number', 'panel:unl:' + number)], [B('↩️ Back', 'panel:back')]));
  }
  let groups;
  try { groups = await groupsOf(sock); }
  catch (e) {
    return render(ctx, `⚠️ <b>+${escape(number)}</b>\n\n${escape(e.message || 'failed to load groups')}`, KB([G('🔄 Retry', 'panel:u:' + number)], [B('↩️ Back', 'panel:back')]));
  }
  cacheOf(ctx).groups[number] = groups;
  const adminCount = groups.filter((g) => userIsAdmin(sock, g.participants)).length;
  const me = sock.user.id;
  const link = groups.length ? await inviteLink(sock, groups[0].jid) : '—';
  const head = [
    '╭━━━〔 👤 ᴜsᴇʀ ɪɴғᴏ 〕━━━╮',
    '',
    `├ 📱 ${bold('Number')} ➜ +${escape(number)}`,
    `├ 👥 ${bold('Groups')} ➜ ${bold(groups.length)}`,
    `├ ★ ${bold('Admin in')} ➜ ${bold(adminCount)}`,
    `├ 🆔 ${bold('JID')} ➜ <code>${escape(me)}</code>`,
    `╰ 🔗 ${bold('Link')} ➜ ${escape(link)}`,
    '',
    groups.length ? '👇 pick a group' : '⚠️ no groups'
  ].join('\n');
  if (!groups.length) return render(ctx, head, KB([R('🗑 Unlink this number', 'panel:unl:' + number)], [B('↩️ Back', 'panel:back')]));
  const rows = groups.slice(0, 30).map((g, i) => [B(`👥 ${(g.name || '').slice(0, 22)} (${g.members})`, 'panel:g:' + number + ':' + i)]);
  rows.push([G('📨 Broadcast', 'panel:bcuser:' + number), R('🗑 Unlink', 'panel:unl:' + number)]);
  rows.push([G('📣 Message This Number', 'dmcast:start:' + number + ':self')]);
  rows.push([G('📣 DM Group Members ⚠️', 'dmcast:start:' + number + ':dm'), G('📢 Post In All Groups', 'dmcast:start:' + number + ':groups')]);
  rows.push([B('↩️ Back', 'panel:back')]);
  return render(ctx, head, KB(...rows));
};

// group detail: jid, link, members + A-to-Z controls. number-based (restart-proof).
const panelGroup = async (ctx, number, gIdx) => {
  const u = findUser(number);
  const st = cacheOf(ctx);
  const g = st.groups[number] && st.groups[number][gIdx];
  if (!u || !g) {
    await ctx.answerCbQuery('Expired — reopening user.', { show_alert: true }).catch(() => {});
    return u ? panelUserInfo(ctx, number) : panelUsers(ctx);
  }
  const sock = sessions.active.get(String(u.id));
  if (!sock) return ctx.answerCbQuery('offline', { show_alert: true });
  await ctx.answerCbQuery().catch(() => {});
  const link = await inviteLink(sock, g.jid);
  const on = botOnOf(String(u.id), g.jid);
  const admin = userIsAdmin(sock, g.participants);
  const head = [
    `╭━━━〔 👥 ${escape(g.name)} 〕━━━╮`,
    '',
    `├ 🆔 ${bold('JID')} ➜ <code>${escape(g.jid)}</code>`,
    `├ 👥 ${bold('Members')} ➜ ${bold(g.members)}`,
    `├ 🔗 ${bold('Invite')} ➜ ${escape(link)}`,
    `├ ★ ${bold('Bot admin')} ➜ ${admin ? 'YES' : 'NO'}`,
    `╰ ⚡ ${bold('Bot')} ➜ ${on ? '🟢 ON' : '🔴 OFF'}`,
    '',
    '⚙️ A-to-Z controls 👇'
  ].join('\n');
  const K = `${number}:${gIdx}`;
  const rows = [
    [B('👥 Members', `panel:gm:${K}`), G('📨 Broadcast', `panel:bcgrp:${K}`)],
    [G('🔓 Open GC', `panel:open:${K}`), R('🔒 Close GC', `panel:close:${K}`)],
    [G('🔐 Lock GC', `panel:lock:${K}`), B('🔓 Unlock GC', `panel:unlock:${K}`)],
    [B('♻️ Revoke Link', `panel:revoke:${K}`)],
    [on ? R('⚡ Bot: ON → OFF', `panel:onoff:${K}`) : G('⚡ Bot: OFF → ON', `panel:onoff:${K}`)],
    [R('🚪 Leave', `panel:leave:${K}`), B('↩️ Back', `panel:u:${number}`)]
  ];
  return render(ctx, head, KB(...rows));
};

const panelMembers = async (ctx, number, gIdx) => {
  const u = findUser(number);
  const st = cacheOf(ctx);
  const g = st.groups[number] && st.groups[number][gIdx];
  if (!u || !g) {
    await ctx.answerCbQuery('Expired — reopening user.', { show_alert: true }).catch(() => {});
    return u ? panelUserInfo(ctx, number) : panelUsers(ctx);
  }
  const sock = sessions.active.get(String(u.id));
  if (!sock) return ctx.answerCbQuery('offline', { show_alert: true });
  await ctx.answerCbQuery().catch(() => {});
  let parts = g.participants || [];
  try { const meta = await sock.groupMetadata(g.jid); parts = (meta.participants || []).slice(0, 40); }
  catch (e) { /* use cached */ }
  st.members[`${number}:${gIdx}`] = parts;
  if (!parts.length) return render(ctx, `<b>${escape(g.name)}</b> — no members`, KB([B('↩️ Back', `panel:g:${number}:${gIdx}`)]));
  const rows = parts.map((m, i) => [(m.admin ? G : B)(`${m.admin ? '★' : '👤'} +${numberOf(m.id)}`, `panel:m:${number}:${gIdx}:${i}`)]);
  rows.push([B('↩️ Back', `panel:g:${number}:${gIdx}`)]);
  return render(ctx, `<b>${escape(g.name)}</b> — ${parts.length} members`, KB(...rows));
};

const panelMember = async (ctx, number, gIdx, mIdx) => {
  const u = findUser(number);
  const st = cacheOf(ctx);
  const mem = st.members[`${number}:${gIdx}`] && st.members[`${number}:${gIdx}`][mIdx];
  const g = st.groups[number] && st.groups[number][gIdx];
  if (!u || !mem || !g) {
    await ctx.answerCbQuery('Expired — reopening group.', { show_alert: true }).catch(() => {});
    return panelGroup(ctx, number, gIdx);
  }
  await ctx.answerCbQuery().catch(() => {});
  return render(ctx, `👤 +${numberOf(mem.id)}${mem.admin ? ' (admin)' : ''}\n👥 ${escape(g.name)}`, KB([
    G('➕ Promote', `panel:promote:${number}:${gIdx}:${mIdx}`),
    R('➖ Demote', `panel:demote:${number}:${gIdx}:${mIdx}`),
    R('🦵 Kick', `panel:kick:${number}:${gIdx}:${mIdx}`),
    B('↩️ Back', `panel:gm:${number}:${gIdx}`)
  ]));
};

const panelAction = async (ctx, number, gIdx, mIdx, action) => {
  const u = findUser(number);
  const st = cacheOf(ctx);
  const mem = st.members[`${number}:${gIdx}`] && st.members[`${number}:${gIdx}`][mIdx];
  const g = st.groups[number] && st.groups[number][gIdx];
  if (!u || !mem || !g) {
    await ctx.answerCbQuery('Expired — reopening group.', { show_alert: true }).catch(() => {});
    return panelGroup(ctx, number, gIdx);
  }
  const sock = sessions.active.get(String(u.id));
  if (!sock) return ctx.answerCbQuery('offline', { show_alert: true });
  try {
    await sock.groupParticipantsUpdate(g.jid, [mem.id], action);
    await ctx.answerCbQuery('✅ ' + action, { show_alert: true });
  } catch (e) { await ctx.answerCbQuery('⚠️ ' + e.message, { show_alert: true }); }
  return panelMember(ctx, number, gIdx, mIdx);
};

const startBroadcast = async (ctx, key) => { pending.set(String(ctx.from.id), { type: 'bc', key, exp: Date.now() + INPUT_TTL }); return render(ctx, '📨 Send the broadcast text:', KB([R('↩️ Cancel', 'panel:back')])); };
const doBroadcast = async (ctx, p) => {
  const text = String(ctx.message.text || '').trim();
  if (!text) return ctx.reply('⚠️ empty');
  const [number, gIdx, tag] = p.key.split(':');
  const u = findUser(number);
  if (!u) return ctx.reply('⚠️ session not found');
  const sock = sessions.active.get(String(u.id));
  if (!sock) return ctx.reply('⚠️ user offline');
  const st = cacheOf(ctx);
  const target = tag === 'g' ? (st.groups[number] && st.groups[number][Number(gIdx)] && st.groups[number][Number(gIdx)].jid) : (numberOf(sock.user.id) + '@s.whatsapp.net');
  if (!target) return ctx.reply('⚠️ group not found, reopen the panel');
  try { await sock.sendMessage(target, { text }); return ctx.reply(`✅ sent to ${target}`); }
  catch (e) { return ctx.reply('⚠️ ' + e.message); }
};
const dcDeps = () => ({ isAdmin, sessions, linkedNumber, render, KB, G, B, R, escape, pending });
const consumePending = async (ctx) => {
  const id = String(ctx.from.id);
  const p = pending.get(id);
  if (!p || Date.now() > (p.exp || 0)) { if (p) pending.delete(id); return false; }
  if (p.type === 'dmbc') { if (!isAdmin(ctx)) { pending.delete(id); return false; } if (ctx.message && ctx.message.text && ctx.message.text.startsWith('/')) { pending.delete(id); return false; } return dmcast.onContent(dcDeps(), ctx, p); }
  const text = String((ctx.message && ctx.message.text) || '').trim();
  if (!text || text.startsWith('/')) { if (text.startsWith('/')) pending.delete(id); return false; }
  if (p.type === 'bc') { pending.delete(id); await doBroadcast(ctx, p); return true; }
  return false;
};

/* ---------- restart ---------- */
const saveRestart = (ref) => fs.writeFileSync(RESTART_FILE, JSON.stringify(ref));
const readRestart = () => { try { return JSON.parse(fs.readFileSync(RESTART_FILE, 'utf8')); } catch (_) { return null; } };
const relaunch = () => {
  const managed = process.env.pm_id !== undefined || process.env.DYNO || process.env.RESTART_MODE === 'exit';
  if (!managed) spawn(process.argv[0], process.argv.slice(1), { cwd: process.cwd(), detached: true, stdio: 'inherit', env: process.env }).unref();
  process.exit(0);
};
const announceRestart = async (bot) => {
  const ref = readRestart();
  if (!ref) return;
  try { fs.unlinkSync(RESTART_FILE); } catch (_) {}
  for (let i = 0; i < 5; i++) {
    try { await bot.telegram.editMessageText(ref.chatId, ref.messageId, undefined, '✅ Restart success — bot is online!', { parse_mode: 'HTML' }); return; }
    catch (e) { if (/not modified/i.test(e.message)) return; await sleep(2000); }
  }
};

/* ---------- bot ---------- */
const startTelegram = () => {
  require('./mediaurl').ready(); // turn the .env / panel links into real media files
  // .settoken bot <token> (WhatsApp, master owner) stores a token OUTSIDE .env — it wins over BOT_TOKEN when set.
  const token = require('./settings').get('botToken') || config.telegram.token;
  if (!token) { console.error('BOT_TOKEN is missing — set it in .env, or send .settoken bot <token> on WhatsApp'); return null; }
  const bot = new Telegraf(token);
  require('./startupnotice').setTelegramBot(bot);
  require('./alerts').setBot(bot, adminIds);

  // safety net: any error inside a button now shows an alert instead of a dead click
  bot.use(async (ctx, next) => {
    try { await next(); }
    catch (e) {
      console.error('[telegram]', e.message);
      if (ctx.callbackQuery) await ctx.answerCbQuery('⚠️ ' + String(e.message || 'failed').slice(0, 180), { show_alert: true }).catch(() => {});
    }
  });

  bot.use(async (ctx, next) => {
    if (!ctx.chat || !ctx.from) return;
    if (ctx.chat.type === 'private') {
      if (ctx.callbackQuery) return next();
      if (await consumePending(ctx)) return;
      if (ctx.message && ctx.message.text && ctx.message.text.startsWith('/')) return next();
      return ctx.reply(dmWelcome(ctx), extra(dmKb()));
    }
    // any group / supergroup the bot was added to: slash-commands and button taps work (plain chat is ignored)
    if (ctx.callbackQuery) return next();
    if (ctx.message && ctx.message.text && ctx.message.text.startsWith('/')) return next();
    return;
  });

  bot.start((ctx) => startCard(ctx, dmWelcome(ctx), dmKb(ctx)));
  bot.action('home', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, dmWelcome(ctx), dmKb(ctx)); });
  bot.action(/^hub:(\w+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { require('./security').log('TG_UNAUTHORIZED', `from=${ctx.from && ctx.from.id}`); return ctx.answerCbQuery('🔒', { show_alert: true }).catch(() => {}); }
    const name = ctx.match[1];
    if (!hubPages[name]) return ctx.answerCbQuery().catch(() => {});
    await hubLoading(ctx);
    try { return render(ctx, await hubPages[name](ctx), hubBack()); }
    catch (e) { console.error('[hub]', name, e.message); return render(ctx, `❌ Could not load ${escape(name)}: ${escape(String(e.message).slice(0, 150))}`, hubBack()); }
  });

  bot.command('panel', panelUsers);

  // /id — your Telegram id + this chat's id (use it for OWNER_ID / TELEGRAM_GROUP_ID in .env)
  bot.command('id', (ctx) => ctx.reply(`🆔 <b>Your id:</b> <code>${ctx.from.id}</code>\n💬 <b>Chat id:</b> <code>${ctx.chat.id}</code>${ctx.from.username ? `\n👤 @${escape(ctx.from.username)}` : ''}`, { parse_mode: 'HTML' }));

  // /commands · /help — every Telegram command, grouped by who may use it
  const COMMANDS_TEXT = () => [
    '📜 <b>Bot commands</b>', '',
    '<b>👥 Everyone (private chat or any group)</b>',
    '/pair <code>8801XXXXXXXXX</code> — link your WhatsApp number',
    '/menu — browse ALL WhatsApp commands by category',
    '/ai <code>question</code> · /song <code>name</code> · /video <code>name</code> · /tts <code>text</code>',
    '/top · /groupinfo — group only (private chat → “add me to your group as admin first”)',
    '/commands — this list', '/ping — speed test', '/id — your id & chat id', '/start — welcome',
    '', '<b>👑 Owner only</b>',
    '/panel — connected numbers · groups · broadcast · unlink',
    '/users — total connected + every number', '/status — sessions status',
    '/logout <code>number | all</code> — remove a session', '/restart — restart the bot', '/backup — settings backup · /backup full (with sessions)',
    '', `🎨 Customize panel: ${config.customizeBot && config.customizeBot.link ? escape(config.customizeBot.link) : 'the customize bot (owner only)'}`
  ].join('\n');
  bot.command(['commands', 'help', 'cmds'], (ctx) => ctx.reply(COMMANDS_TEXT(), { parse_mode: 'HTML', disable_web_page_preview: true }));

  // /menu — the WhatsApp commands, one category per button
  const layout = () => require('./menu-layout');
  const catList = () => layout().map((c, i) => ({ i, icon: c.icon, title: c.title, names: c.names.filter(Boolean) }));
  const menuHome = (ctx) => {
    const cats = catList();
    const rows = []; for (let k = 0; k < cats.length; k += 2) rows.push(cats.slice(k, k + 2).map((c) => B(`${c.icon} ${c.title} (${c.names.length})`.slice(0, 40), 'wm:' + c.i)));
    const total = cats.reduce((n, c) => n + c.names.length, 0);
    return render(ctx, `📜 <b>WhatsApp commands</b>\n\nPrefix: <code>${escape(config.prefix)}</code> · ${total} commands in ${cats.length} categories\nTap a category 👇`, KB(...rows));
  };
  bot.command('menu', menuHome);
  bot.action('wm:home', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return menuHome(ctx); });
  bot.action(/^wm:(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const c = catList()[Number(ctx.match[1])];
    if (!c) return menuHome(ctx);
    const body = c.names.map((n) => `<code>${escape(config.prefix + n)}</code>`).join('  ');
    return render(ctx, `${c.icon} <b>${escape(c.title)}</b> — ${c.names.length}\n\n${body.slice(0, 3800)}`, KB([B('↩️ Categories', 'wm:home')]));
  });
  // /users — total connected + every number (numbers are tappable in /panel)
  bot.command('users', async (ctx) => {
    if (!isAdmin(ctx)) return ctx.reply('<b>🔒 Access denied</b>', { parse_mode: 'HTML' });
    const users = await collect();
    const linked = users.filter((u) => u.number !== '-');
    const on = linked.filter((u) => u.online).length;
    const lines = linked.map((u, i) => `${i + 1}. ${u.online ? '🟢' : '🔴'} +${u.number}`);
    return ctx.reply(`<b>👥 Total connected:</b> ${linked.length}\n🟢 Online: ${on}   🔴 Offline: ${linked.length - on}\n\n${lines.join('\n') || '—'}\n\n/panel — manage or unlink`, { parse_mode: 'HTML' });
  });

  const admin = (h) => (ctx) => (isAdmin(ctx) ? h(ctx) : ctx.reply('<b>🔒 Access denied</b>', { parse_mode: 'HTML' }));
  bot.command('status', admin((ctx) => {
    const ids = sessions.list();
    const connected = ids.filter((id) => wa.isConnected(id)).length;
    return ctx.reply(`✦「 📊 STATUS 」✦\n\n╭─ 👥 Total ➜ ${bold(ids.length)}\n├─ 🟢 Connected ➜ ${bold(connected)}\n╰─ ⚙️ Prefix ➜ ${escape(config.prefix)}`);
  }));
  bot.command('restart', admin(async (ctx) => {
    const m = await ctx.reply('♻️ Restarting...');
    saveRestart({ chatId: m.chat.id, messageId: m.message_id });
    await sleep(1000); try { bot.stop('RESTART'); } catch (_) {} relaunch();
  }));
  bot.command('logout', admin(async (ctx) => {
    const arg = (ctx.message.text.split(/\s+/)[1] || '').trim();
    if (!arg) return ctx.reply('<b>/logout 8801XXXXXXXXX</b>\n<b>/logout all</b>');
    if (arg.toLowerCase() === 'all') { const ids = sessions.list(); for (const id of ids) { try { await removeSession(id); } catch (e) {} } return ctx.reply(`🗑️ Removed ${ids.length} sessions`); }
    const number = phone.normalize(arg) || arg.replace(/\D/g, '');
    const id = number && sessions.list().find((s) => linkedNumber(s) === number);
    if (!id) return ctx.reply('⚠️ session not found');
    await removeSession(id); return ctx.reply(`🗑️ Session +${number} removed`);
  }));

  /* owner panel callbacks — every screen edits the SAME message (one-tap back).
     Callback data carries the PHONE NUMBER (not an array index), so a tap still
     resolves after a bot restart. Number is the first capture, gIdx/mIdx follow. */
  bot.action('panel', panelUsers);
  bot.action('panel:back', panelUsers);
  bot.action('panel:na', (ctx) => ctx.answerCbQuery('⚠️ This session is not linked to a WhatsApp number yet.', { show_alert: true }));
  bot.action(/^panel:u:([^:]+)$/, (ctx) => panelUserInfo(ctx, ctx.match[1]));
  // unlink a number: confirm first, then log it out of WhatsApp and delete its session
  bot.action(/^panel:unl:([^:]+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { require('./security').log('TG_UNAUTHORIZED', `from=${ctx.from && ctx.from.id}`); return ctx.answerCbQuery('🔒', { show_alert: true }).catch(() => {}); }
    const number = ctx.match[1];
    await ctx.answerCbQuery().catch(() => {});
    if (!findUser(number)) return panelUsers(ctx);
    return render(ctx, `⚠️ <b>Unlink +${escape(number)} ?</b>\n\nThe bot will be logged out of this WhatsApp number and its session deleted. The user has to pair again to come back.`,
      KB([R('✅ Yes, unlink', 'panel:unly:' + number)], [B('↩️ Cancel', 'panel:u:' + number)]));
  });
  bot.action(/^panel:unly:([^:]+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { require('./security').log('TG_UNAUTHORIZED', `from=${ctx.from && ctx.from.id}`); return ctx.answerCbQuery('🔒', { show_alert: true }).catch(() => {}); }
    const number = ctx.match[1];
    const u = findUser(number);
    if (!u) { await ctx.answerCbQuery('already removed', { show_alert: true }).catch(() => {}); return panelUsers(ctx); }
    try { await removeSession(u.id); await ctx.answerCbQuery('🗑 +' + number + ' unlinked', { show_alert: true }).catch(() => {}); }
    catch (e) { await ctx.answerCbQuery('⚠️ ' + e.message, { show_alert: true }).catch(() => {}); }
    return panelUsers(ctx);
  });
  // a session folder that never got linked to a number
  bot.action(/^panel:rmid:([^:]+)$/, async (ctx) => {
    if (!isAdmin(ctx)) { require('./security').log('TG_UNAUTHORIZED', `from=${ctx.from && ctx.from.id}`); return ctx.answerCbQuery('🔒', { show_alert: true }).catch(() => {}); }
    try { await removeSession(ctx.match[1]); await ctx.answerCbQuery('🗑 removed', { show_alert: true }).catch(() => {}); } catch (e) { await ctx.answerCbQuery('⚠️ ' + e.message, { show_alert: true }).catch(() => {}); }
    return panelUsers(ctx);
  });
  bot.action(/^panel:g:([^:]+):(\d+)$/, (ctx) => panelGroup(ctx, ctx.match[1], Number(ctx.match[2])));
  bot.action(/^panel:gm:([^:]+):(\d+)$/, (ctx) => panelMembers(ctx, ctx.match[1], Number(ctx.match[2])));
  bot.action(/^panel:m:([^:]+):(\d+):(\d+)$/, (ctx) => panelMember(ctx, ctx.match[1], Number(ctx.match[2]), Number(ctx.match[3])));
  bot.action(/^panel:(promote|demote|kick):([^:]+):(\d+):(\d+)$/, (ctx) => panelAction(ctx, ctx.match[2], Number(ctx.match[3]), Number(ctx.match[4]), ctx.match[1]));
  bot.action(/^panel:onoff:([^:]+):(\d+)$/, async (ctx) => {
    const number = ctx.match[1];
    const u = findUser(number);
    const st = cacheOf(ctx);
    const g = st.groups[number] && st.groups[number][Number(ctx.match[2])];
    if (!u || !g) { await ctx.answerCbQuery('expired — reopen', { show_alert: true }).catch(() => {}); return panelUserInfo(ctx, number); }
    const now = toggleBotOn(String(u.id), g.jid);
    await ctx.answerCbQuery('⚡ Bot ' + (now ? 'ON' : 'OFF'), { show_alert: true });
    return panelGroup(ctx, number, Number(ctx.match[2]));
  });
  // A-to-Z group settings: open / close / lock / unlock / revoke invite
  bot.action(/^panel:(open|close|lock|unlock|revoke):([^:]+):(\d+)$/, async (ctx) => {
    const number = ctx.match[2];
    const u = findUser(number);
    const st = cacheOf(ctx);
    const g = st.groups[number] && st.groups[number][Number(ctx.match[3])];
    if (!u || !g) { await ctx.answerCbQuery('expired — reopen', { show_alert: true }).catch(() => {}); return panelUserInfo(ctx, number); }
    const sock = sessions.active.get(String(u.id));
    if (!sock) return ctx.answerCbQuery('offline', { show_alert: true });
    const act = ctx.match[1];
    const SETTING = { open: 'not_announcement', close: 'announcement', lock: 'locked', unlock: 'unlocked' };
    try {
      if (act === 'revoke') {
        await sock.groupRevokeInvite(g.jid);
        await ctx.answerCbQuery('♻️ Invite revoked', { show_alert: true });
      } else {
        await sock.groupSettingUpdate(g.jid, SETTING[act]);
        const label = { open: '🔓 GC opened', close: '🔒 GC closed', lock: '🔐 GC locked', unlock: '🔓 GC unlocked' }[act];
        await ctx.answerCbQuery(label, { show_alert: true });
      }
    } catch (e) { await ctx.answerCbQuery('⚠️ ' + (e.message || 'failed'), { show_alert: true }); }
    return panelGroup(ctx, number, Number(ctx.match[3]));
  });
  bot.action(/^panel:leave:([^:]+):(\d+)$/, async (ctx) => {
    const number = ctx.match[1];
    const u = findUser(number);
    const st = cacheOf(ctx);
    const g = st.groups[number] && st.groups[number][Number(ctx.match[2])];
    if (!u || !g) { await ctx.answerCbQuery('expired — reopen', { show_alert: true }).catch(() => {}); return panelUserInfo(ctx, number); }
    const sock = sessions.active.get(String(u.id));
    if (!sock) return ctx.answerCbQuery('offline', { show_alert: true });
    try { await sock.groupLeave(g.jid); await ctx.answerCbQuery('🚪 left', { show_alert: true }); }
    catch (e) { await ctx.answerCbQuery('⚠️ ' + e.message, { show_alert: true }); }
    return panelUserInfo(ctx, number);
  });
  bot.action(/^panel:bcuser:([^:]+)$/, async (ctx) => { const number = ctx.match[1]; if (!findUser(number)) { await ctx.answerCbQuery('expired — reopen', { show_alert: true }).catch(() => {}); return panelUsers(ctx); } await ctx.answerCbQuery().catch(() => {}); return startBroadcast(ctx, number + ':u'); });
  bot.action(/^panel:bcgrp:([^:]+):(\d+)$/, async (ctx) => { const number = ctx.match[1]; const st = cacheOf(ctx); if (!findUser(number) || !(st.groups[number] && st.groups[number][Number(ctx.match[2])])) { await ctx.answerCbQuery('expired — reopen', { show_alert: true }).catch(() => {}); return panelUserInfo(ctx, number); } await ctx.answerCbQuery().catch(() => {}); return startBroadcast(ctx, number + ':' + ctx.match[2] + ':g'); });

  tgcmds.register(bot);
  // /backup — settings backup now · /backup full — also the WhatsApp sessions (private!)
  bot.command('backup', async (ctx) => {
    if (!isAdmin(ctx) || ctx.chat.type !== 'private') return;
    const full = /full/i.test(String(ctx.message.text || ''));
    try {
      const file = await require('./backup').make(full);
      await ctx.replyWithDocument({ source: file, filename: require('path').basename(file) }, { caption: full ? '🗂 Full backup (contains login keys — keep it private!)' : '🗂 Settings backup' });
      fs.unlink(file, () => {});
    } catch (e) { ctx.reply('⚠️ ' + e.message); }
  });
  require('./backup').schedule(async (file, caption) => { for (const id of adminIds()) await bot.telegram.sendDocument(id, { source: file, filename: require('path').basename(file) }, { caption }).catch(() => {}); });
  dmcast.register(bot, dcDeps());
  pair.register(bot);
  // the "/" menu inside Telegram (private chats and groups)
  bot.telegram.setMyCommands([
    { command: 'pair', description: 'Link your WhatsApp number' },
    { command: 'menu', description: 'Browse all WhatsApp commands' },
    { command: 'ai', description: 'Ask the AI anything' },
    { command: 'song', description: 'Download a song' },
    { command: 'video', description: 'Download a video' },
    { command: 'tts', description: 'Text to speech' },
    { command: 'top', description: 'Most active members (group)' },
    { command: 'groupinfo', description: 'Group info (group)' },
    { command: 'commands', description: 'All bot commands' },
    { command: 'ping', description: 'Speed test' },
    { command: 'id', description: 'Your id and chat id' },
    { command: 'panel', description: 'Owner panel' },
    { command: 'users', description: 'Connected numbers (owner)' },
    { command: 'backup', description: 'Backup settings (owner)' }
  ]).catch(() => {});
  bot.catch((e) => console.error('[telegram]', e.message));
  setTimeout(() => bot.launch().catch((e) => console.error('[telegram]', e.message)), readRestart() ? 3000 : 0);
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
  return bot;
};

module.exports = { startTelegram, announceRestart };
