// Separate "customize" Telegram bot (token = CUSTOMIZE_BOT_TOKEN).
// /start shows the video header ONCE; every other screen is clean plain text.
//
// PREMIUM panel:
//  • luxury boxed layout + small-caps font
//  • every current value shown inline (A-to-Z: name / image / video / desc /
//    channel / group / owner / owner# / card name / card# / reply toggle /
//    prefix / menu design / language)
//  • REAL Telegram button colors (Bot API `style`): green / blue / red
//
// CLEAN navigation (the fix the previous build broke):
//  • prompt screens edit the SAME message (one message, no spam)
//  • returning from a prompt (after a set OR via Back) DELETES the prompt
//    message + the user's typed input, then sends ONE fresh panel — so the
//    prompt never lingers in the chat ("আগেরটা ডিলিট হবে")
//  • instant toggles (reply card, language, design) edit in place
const fs = require('fs');
const path = require('path');
const { Telegraf, Markup } = require('telegraf');
const config = require('../config');
const sessions = require('./sessions');
const dmcast = require('./dmcast');
const wa = require('./whatsapp');
const phone = require('./phone');
const i18n = require('./i18n');
const custom = require('./custom');
const menuDesigns = require('./menu-designs');
const { sc } = require('./util');

const TG_FILE = path.join(__dirname, '..', 'data', 'tg-users.json');

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mention = (u) => `<a href="tg://user?id=${u.id}">${escape(u.username ? '@' + u.username : u.first_name)}</a>`;
const shortName = () => custom.botName().replace(/⟡/g, '').trim();
const numberOf = (jid) => (jid ? String(jid).split('@')[0].split(':')[0] : null);

const linkedNumber = (id) => {
  const sock = sessions.active.get(String(id));
  const live = sock && sock.user && numberOf(sock.user.id);
  if (live) return live;
  try {
    const creds = JSON.parse(fs.readFileSync(path.join(sessions.dir(id), 'creds.json'), 'utf8'));
    return numberOf(creds && creds.me && creds.me.id);
  } catch (_) { return null; }
};

/* ---------- TG user state ---------- */
let tgUsers = {};
try { tgUsers = JSON.parse(fs.readFileSync(TG_FILE, 'utf8')); } catch (_) {}
const saveTg = () => { try { fs.mkdirSync(path.dirname(TG_FILE), { recursive: true }); fs.writeFileSync(TG_FILE, JSON.stringify(tgUsers)); } catch (e) { console.error('[tg-users]', e.message); } };
const langOf = (id) => (tgUsers[String(id)] && tgUsers[String(id)].lang) || 'en';
const setLang = (id, l) => { tgUsers[String(id)] = tgUsers[String(id)] || {}; tgUsers[String(id)].lang = l; saveTg(); };
const GLOBAL = '_global';
// master = numeric OWNER_ID only (usernames can change hands)
const masterUser = (from) => Boolean(from) && String(config.telegram.ownerId || '').split(',').map((x) => x.trim()).includes(String(from.id));
let currentFrom = null; // set per update by the guard below
const isMaster = (uid) => Boolean(currentFrom) && String(currentFrom.id) === String(uid) && masterUser(currentFrom);
// only the master owner (OWNER_ID in .env) is ever "verified" — no password, and it edits the design of ALL bots
const verifiedOf = (id) => (isMaster(id) ? GLOBAL : null);
const setVerified = (id, sid) => { tgUsers[String(id)] = tgUsers[String(id)] || {}; tgUsers[String(id)].verified = sid; saveTg(); };
const clearVerified = (id) => { if (tgUsers[String(id)]) { delete tgUsers[String(id)].verified; saveTg(); } };
const T = (ctx, key, vars) => i18n.t(langOf(ctx.from.id), key, vars);

/* ---------- pending inputs ---------- */
const pending = new Map();
const OTP_TTL = 5 * 60 * 1000;
const INPUT_TTL = 3 * 60 * 1000;
const setPending = (id, data) => { data.exp = Date.now() + (data.otp ? OTP_TTL : INPUT_TTL); pending.set(String(id), data); };

const genOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const sendOtp = async (sid, number, otp) => {
  const sock = sessions.active.get(String(sid));
  if (!sock || !sock.user) throw new Error('session offline');
  // premium-looking WhatsApp verification message
  await sock.sendMessage(number + '@s.whatsapp.net', {
    text: [
      '╭━━━〔 💎 𝙺𝙰𝙺𝙰𝚂𝙷𝙸 ᴠᴇʀɪғʏ 〕━━━╮',
      '',
      '🔐 ' + sc('your customize-panel code'),
      '',
      '✦ ' + otp,
      '',
      '🛡️ ' + sc('do not share this code with anyone'),
      '⏳ ' + sc('expires in 5 minutes'),
      '',
      '╰━━━━━━━━━━━━━━━╯'
    ].join('\n')
  });
};
const downloadTgFile = async (ctx, kind) => {
  const file = kind === 'video' ? ctx.message.video : (ctx.message.photo && ctx.message.photo[ctx.message.photo.length - 1]);
  if (!file) return null;
  try { const link = await ctx.telegram.getFileLink(file.file_id); const res = await fetch(link); return Buffer.from(await res.arrayBuffer()); }
  catch (e) { console.error('[tg-dl]', e.message); return null; }
};

/* ---------- sending: video ONLY on /start, plain text everywhere else ---------- */
const extra = (markup = {}) => ({ parse_mode: 'HTML', ...(markup && markup.reply_markup ? markup : {}) });
// one-message navigation: edit the message the button is on (callbacks), else send new (command)
const render = async (ctx, body, markup = {}) => {
  if (ctx.callbackQuery) {
    try { return await ctx.editMessageText(body, extra(markup)); }
    catch (e) { if (/not modified/i.test(e.message)) return; }
  }
  return ctx.reply(body, extra(markup));
};
const startCard = async (ctx, body, markup = {}) => {
  const e = extra(markup);
  const v = config.media.dmVideo, i = config.media.dmImage;
  try { if (v) return await ctx.replyWithVideo(require('./mediaurl').tg(v), { ...e, caption: body }); if (i) return await ctx.replyWithPhoto(require('./mediaurl').tg(i), { ...e, caption: body }); } catch (e2) { console.error('[customize-bot] start media:', e2.message); }
  return ctx.reply(body, e);
};

/* ---------- color buttons — REAL Telegram button colors (Bot API `style`)
   success = green · primary = blue · danger = red (the only 3 Telegram supports).
   No emoji squares — the button background itself is colored. */
const KB = (...rows) => Markup.inlineKeyboard(rows.map((r) => [].concat(r).filter(Boolean)).filter((r) => r.length));
const mk = (style) => (t, d) => ({ text: sc(t), callback_data: d, style });
const R = mk('danger');   // destructive / back  (red)
const G = mk('success');  // primary actions     (green)
const B = mk('primary');  // secondary options   (blue)
const urlBtn = (text, url, style = 'success') => (url && /^https?:\/\//i.test(url) ? { text, url, style } : null);

const startKb = (ctx) => KB(
  [G('🎨 ' + sc('open customize panel'), 'customize')],
  [B(T(ctx, 'btn_lang'), 'lang'), B(T(ctx, 'btn_help'), 'help')]
);
const langKb = () => KB([G('🇧🇩 বাংলা', 'lang:bn'), G('🇬🇧 English', 'lang:en'), G('🇮🇳 हिन्दी', 'lang:hn')], [B('↩️ ' + sc('back'), 'home')]);
// language picker used INSIDE the customize panel — returns to the panel, not home
const cstLangKb = () => KB([G('🇧🇩 বাংলা', 'clang:bn'), G('🇬🇧 English', 'clang:en'), G('🇮🇳 हिन्दী', 'clang:hn')], [B('↩️ ' + sc('back'), 'customize')]);

const welcome = (ctx) => i18n.t(langOf(ctx.from.id), 'welcome', { name: mention(ctx.from), bot: escape(shortName()) });

/* ---------- PREMIUM customize panel ---------- */
const LANG_LABEL = { bn: 'বাংলা', en: 'English', hn: 'हिन्दी' };
const tick = (v) => (v ? '✅' : '—');
const short = (v, n = 26) => {
  if (!v) return '—';
  const s = escape(String(v));
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};

// full A-to-Z panel: header + every current value, boxed & small-caps
const panelBody = (ctx, sid) => {
  const id = sid || verifiedOf(ctx.from.id);
  if (!id) return T(ctx, 'not_verified');
  const name = custom.ownBotName(id) || shortName();
  const desc = custom.description(id);
  const ch = custom.channelLink(id);
  const grp = custom.groupLink(id);
  const owner = custom.ownerName(id) || config.owner.display;
  const ownerNum = custom.ownerNumber(id) || config.owner.number;
  const cardName = custom.cardName(id);
  const cardNo = custom.cardNumber(id);
  const replyOn = custom.replyEnabled(id);
  const prefix = custom.prefixOverride(id) || config.prefix;
  const design = menuDesigns.names[custom.menuDesign(id)] || menuDesigns.names[0];
  const lang = LANG_LABEL[custom.lang(id)] || 'English';
  const hasImg = Boolean(custom.menuImage(id));
  const hasVid = Boolean(custom.menuVideo(id));
  const line = (icon, label, val) => '┃ ' + icon + ' ' + sc(label) + ' ➜ ' + val;
  return [
    '╔═══〔 💎 ' + sc('premium customize') + ' 〕═══╗',
    '',
    '✨ ' + sc('design your bot — a to z'),
    '🌍 ' + sc('applies to') + ' ➜ <b>' + sc('all connected bots') + '</b> (' + sessions.list().length + ')',
    '',
    '┏━━ 🎨 ' + sc('identity'),
    line('🏷️', 'bot name', escape(name)),
    line('🖼️', 'menu image', tick(hasImg)),
    line('🎬', 'menu video', tick(hasVid)),
    line('📝', 'description', short(desc)),
    '┗━━━━━━━━━━━━━━',
    '',
    '┏━━ 🔗 ' + sc('links'),
    line('📢', 'channel', short(ch)),
    line('👥', 'group', short(grp)),
    line('👑', 'owner', escape(owner)),
    line('☎️', 'owner no', ownerNum ? '+' + escape(ownerNum) : '—'),
    '┗━━━━━━━━━━━━━━',
    '',
    '┏━━ 💌 ' + sc('reply card'),
    line('💌', 'card name', short(cardName)),
    line('🔢', 'card number', cardNo ? '+' + escape(cardNo) : '—'),
    line('⚡', 'reply card', replyOn ? '🟢 ON' : '🔴 OFF'),
    '┗━━━━━━━━━━━━━━',
    '',
    '┏━━ 👑 ' + sc('owners'),
    ...config.owners.map((o, i) => line('👑', 'owner ' + (i + 1), escape(o.name) + ' · +' + escape(o.number) + (o.role ? ' · ' + escape(o.role) : ''))),
    '┗━━━━━━━━━━━━━━',
    '',
    '┏━━ ✨ ' + sc('extras'),
    line('🔖', 'powered by', escape(custom.poweredBy() || process.env.POWERED_BY || 'ʀᴀᴅ sᴋʏ')),
    line('🖼️', 'welcome card', custom.welcomeCardOn() ? '🟢 ON' : '🔴 OFF'),
    line('🎴', 'welcome style', custom.welcomeStyle().toUpperCase()),
    line('📝', 'welcome note', short(custom.welcomeNote())),
    line('😂', 'funny replies', custom.funnyOn() ? '🟢 ON' : '🔴 OFF'),
    line('🖕', 'private notice', custom.privateNoticeOn() ? '🟢 ON' : '🔴 OFF'),
    line('🔌', 'bot mode', config.mode === 'private' ? '🔒 PRIVATE' : '🌐 PUBLIC'),
    line('🚫', 'banned groups', String(custom.bannedGroups().length)),
    '┗━━━━━━━━━━━━━━',
    '',
    '┏━━ ⚙️ ' + sc('system'),
    line('⚡', 'prefix', escape(prefix)),
    line('🎨', 'menu design', escape(design)),
    line('🌐', 'language', lang),
    '┗━━━━━━━━━━━━━━',
    '',
    '👇 ' + sc('tap a button to edit')
  ].join('\n');
};

// keyboard mirrors the panel sections line by line (same order, 2 buttons per row):
// identity = green · links = blue · reply card = green · system = blue · danger = red
const ownerRows = () => {
  const n = custom.ownerCount();
  const btns = []; for (let i = 0; i < n; i++) btns.push(G('👑 Owner ' + (i + 1), 'cst:o' + i));
  const rows = []; for (let i = 0; i < btns.length; i += 2) rows.push(btns.slice(i, i + 2));
  return rows;
};

/* ---------- Features Hub: premium codes, tickets, pairing, song mode, web views, downloads, economy, links ---------- */
const hubKb = () => KB(
  [G('💎 Premium 7d', 'hub:prem:7:user'), G('💎 Premium 30d', 'hub:prem:30:user')],
  [G('👥 Group 30d', 'hub:prem:30:group'), G('👥 Group 90d', 'hub:prem:90:group')],
  [B('📋 Free codes', 'hub:premlist'), B('🎫 Open tickets', 'hub:tickets')],
  [B('🔗 Pair: public', 'hub:pairmode:public'), B('🔒 Pair: owner', 'hub:pairmode:owner'), R('⛔ Pair: off', 'hub:pairmode:off')],
  [B('🎙 Songs: voice', 'hub:song:voice'), B('🎵 audio', 'hub:song:audio'), B('📄 file', 'hub:song:doc')],
  [G('🌐 Web views ON', 'hub:webview:on'), R('🌐 Web views OFF', 'hub:webview:off')],
  [B('📥 Download queue', 'hub:dl'), B('🪙 Economy', 'hub:eco')],
  [B('🤖 Sessions', 'hub:sessions'), B('🔗 Links', 'hub:links')],
  [B('🛒 Orders', 'hub:orders'), B('🩺 Session health', 'hub:health')],
  [B('🔄 Check update', 'hub:update'), B('🧠 AI memory', 'hub:ai')],
  [B('⚙️ All settings', 'hub:settings')],
  [B('↩️ Back', 'customize')]
);
const customizeKb = () => KB(
  [G('🏷️ Bot Name', 'cst:name'), G('🖼️ Menu Image', 'cst:menuimg')],
  [G('🎬 Menu Video', 'cst:menuvideo'), G('📝 Description', 'cst:desc')],
  [B('📢 Channel', 'cst:channel'), B('👥 Group', 'cst:group')],
  ...ownerRows(),
  [G('➕ Add Owner', 'cst:oadd'), R('➖ Remove Owner', 'cst:odel')],
  [G('🔖 Powered By', 'cst:powered'), G('📝 Welcome Note', 'cst:wnote')],
  [B('🖼️ Welcome Card', 'cst:wcard'), B('😂 Funny Replies', 'cst:funny')],
  [B('🎴 Welcome Style: Classic/Royal', 'cst:wstyle')],
  [B('🖕 Private Notice', 'cst:privnotice')],
  [G('🎞️ Menu GIF', 'cst:ml:menuGif'), G('🖼️ Menu Image', 'cst:ml:menuImage')],
  [G('✅ Connect GIF', 'cst:ml:connectGif'), G('🖼️ Connect Image', 'cst:ml:connectImage')],
  [G('🎬 DM Video', 'cst:ml:dmVideo'), G('🖼️ DM Image', 'cst:ml:dmImage')],
  [G('🏓 Ping Video', 'cst:ml:pingVideo')],
  [G('📣 Broadcast To Bot Users', 'dmcast:start:all:self')],
  [G('📣 DM Group Members ⚠️', 'dmcast:start:all:dm'), G('📢 Post In Groups', 'dmcast:start:all:groups')],
  [B('🔎 JID Explorer', 'cst:jid'), B('🔌 Bot Mode', 'cst:mode')],
  [R('🚫 Ban A Group (JID)', 'cst:gban'), B('✅ Unban A Group', 'cst:gunban')],
  [B('👥 Connected Numbers', 'cst:nums'), R('🔄 Restart Bot', 'cst:restart')],
  [G('💌 Card Name', 'cst:cardname'), G('🔢 Card No', 'cst:cardnumber')],
  [G('⚡ Reply Card', 'cst:reply')],
  [B('⚙️ Prefix', 'cst:prefix'), B('🎨 Menu Design', 'cst:design')],
  [B('🌐 Language', 'cst:lang')],
  [B('👁️ Preview Menu', 'cst:preview'), B('📊 Bot Stats', 'cst:stats')],
  [B('🩺 API Health', 'cst:health'), B('🖥️ Server Info', 'cst:server')],
  [G('🧩 Features Hub', 'cst:hub')],
  [R('♻️ Reset', 'cst:reset')],
  [B('↩️ Back', 'home')]
);

const designKb = () => {
  const rows = menuDesigns.names.map((n, i) => [G(`${i + 1}. ${n}`, 'design:' + i)]);
  rows.push([B('Back', 'customize')]);
  return KB(...rows);
};

/* ---------- flows ---------- */
const startConnect = async (ctx) => { setPending(ctx.from.id, { type: 'conn_num' }); return render(ctx, T(ctx, 'connect_prompt'), KB([B(T(ctx, 'btn_back'), 'home')])); };
const showCustomize = async (ctx) => {
  const sid = verifiedOf(ctx.from.id);
  if (!sid) return render(ctx, T(ctx, 'not_verified'), KB([G(T(ctx, 'btn_connect'), 'connect')]));
  return render(ctx, panelBody(ctx, sid), customizeKb());
};

// prompt for a value: edit the SAME panel message into the prompt (one message),
// remember its id so we can delete it on the way back. Back button = 'cst:back'
// which deletes the prompt and sends a fresh panel.
const cstPrompt = async (ctx, type, askKey) => {
  const sid = verifiedOf(ctx.from.id);
  if (!sid) return render(ctx, T(ctx, 'not_verified'));
  const body = askKey.startsWith('!') ? askKey.slice(1) : T(ctx, askKey);
  const kb = KB([B(T(ctx, 'btn_back'), 'cst:back')]);
  let msgId = null, chatId = null;
  if (ctx.callbackQuery) {
    msgId = ctx.callbackQuery.message && ctx.callbackQuery.message.message_id;
    chatId = ctx.callbackQuery.message && ctx.callbackQuery.message.chat && ctx.callbackQuery.message.chat.id;
    try { await ctx.editMessageText(body, extra(kb)); }
    catch (e) { if (!/not modified/i.test(e.message)) { const m = await ctx.reply(body, extra(kb)); msgId = m && m.message_id; chatId = m && m.chat && m.chat.id; } }
  } else {
    const m = await ctx.reply(body, extra(kb)); msgId = m && m.message_id; chatId = m && m.chat && m.chat.id;
  }
  setPending(ctx.from.id, { type, sid, msgId, chatId });
};

// CLEAN return: delete the user's typed input + the prompt message, then send ONE fresh panel.
// The prompt is removed from the chat entirely ("আগেরটা ডিলিট হবে যাতে মেসেজে না বোরে যায়").
const freshPanel = async (ctx, p) => {
  if (ctx.message) await ctx.deleteMessage().catch(() => {});              // user's typed input / photo
  if (p && p.msgId && p.chatId) await ctx.telegram.deleteMessage(p.chatId, p.msgId).catch(() => {}); // prompt
  return ctx.reply(panelBody(ctx, p && p.sid), extra(customizeKb()));
};

/* ---------- consume pending text/photo/video ---------- */
const numberOfSession = (id) => {
  const sock = sessions.active.get(String(id));
  return (sock && sock.user && String(sock.user.id).split('@')[0].split(':')[0]) || '';
};
const dcDeps = () => ({ isAdmin: (ctx) => masterUser(ctx.from), sessions, linkedNumber: numberOfSession, render, KB, G, B, R, escape, pending });

// JID explorer: groups of the chosen connected number(s) with their jid — long lists come as a .txt file
const jidReport = async (ctx, query) => {
  const wait = await ctx.reply('🔎 Collecting groups…');
  const found = await dmcast.jidExplorer(dcDeps(), query);
  ctx.telegram.deleteMessage(wait.chat.id, wait.message_id).catch(() => {});
  if (!found.length) return ctx.reply('⚠️ Nothing found. Is the number online? Try a number, a group name part, or <code>all</code>.', { parse_mode: 'HTML' });
  const total = found.reduce((n, f) => n + f.rows.length, 0);
  const plain = found.map((f) => `=== +${f.number}  (${f.rows.length} groups) ===\n` + f.rows.map((g) => `${g.subject || '-'}\n  ${g.id}   👥 ${(g.participants || []).length}`).join('\n')).join('\n\n');
  if (plain.length > 3300) return ctx.replyWithDocument({ source: Buffer.from(plain, 'utf8'), filename: 'group-jids.txt' }, { caption: `📋 ${total} groups from ${found.length} number(s)` });
  return ctx.reply(`📋 <b>${total} groups</b>\n\n` + found.map((f) => `<b>+${escape(f.number)}</b> (${f.rows.length})\n` + f.rows.map((g) => `• ${escape(g.subject || '-')}\n  <code>${escape(g.id)}</code> · 👥 ${(g.participants || []).length}`).join('\n')).join('\n\n'), { parse_mode: 'HTML' });
};

const consumePending = async (ctx) => {
  const id = String(ctx.from.id);
  const p = pending.get(id);
  if (!p) return false;
  if (Date.now() > (p.exp || 0)) { pending.delete(id); return false; }
  if (p.type === 'dmbc') { if (ctx.message && ctx.message.text && ctx.message.text.startsWith('/')) { pending.delete(id); return false; } return dmcast.onContent(dcDeps(), ctx, p); }
  if (p.type === 'jidq') { pending.delete(id); await jidReport(ctx, String((ctx.message && ctx.message.text) || '')); return true; }
  if (p.type === 'gban' || p.type === 'gunban') {
    pending.delete(id);
    const jid = String((ctx.message && ctx.message.text) || '').trim();
    if (!/@g\.us$/.test(jid)) { await ctx.reply('⚠️ Send a group jid ending in <code>@g.us</code> (use 🔎 JID Explorer to find one).', { parse_mode: 'HTML' }); return true; }
    if (p.type === 'gban') { custom.banGroup(p.sid, jid); await ctx.reply('🚫 Banned: <code>' + escape(jid) + '</code>\nThe bot leaves it on sight, on every connected number.', { parse_mode: 'HTML' }); }
    else { custom.unbanGroup(p.sid, jid); await ctx.reply('✅ Unbanned: <code>' + escape(jid) + '</code>', { parse_mode: 'HTML' }); }
    return true;
  }
  const text = String((ctx.message && ctx.message.text) || '').trim();
  const isCmd = text.startsWith('/') || text.startsWith(config.prefix);

  // customize image set
  if (p.type === 'cst_img' && ctx.message && ctx.message.photo) {
    const buf = await downloadTgFile(ctx, 'image');
    if (!buf) { await ctx.reply(T(ctx, 'cst_bad')); return true; }
    custom.setMenuImage(p.sid, buf); pending.delete(id); return freshPanel(ctx, p);
  }
  if (p.type === 'cst_video' && ctx.message && ctx.message.video) {
    const buf = await downloadTgFile(ctx, 'video');
    if (!buf) { await ctx.reply(T(ctx, 'cst_bad')); return true; }
    custom.setMenuVideo(p.sid, buf); pending.delete(id); return freshPanel(ctx, p);
  }
  if (isCmd) { pending.delete(id); return false; }
  if (!text) return false;

  // connect flow (no auto-edit)
  if (p.type === 'conn_num') {
    const number = phone.normalize(text) || text.replace(/\D/g, '');
    if (!number) { await ctx.reply(T(ctx, 'connect_prompt')); return true; }
    const sid = sessions.list().find((s) => linkedNumber(s) === number);
    if (!sid) { pending.delete(id); await ctx.reply(T(ctx, 'connect_notlinked'), extra(KB([B(T(ctx, 'btn_back'), 'home')]))); return true; }
    await ctx.reply(T(ctx, 'connect_checking'));
    const otp = genOtp();
    try { await sendOtp(sid, number, otp); }
    catch (e) { pending.delete(id); await ctx.reply('⚠️ ' + e.message); return true; }
    setPending(id, { type: 'conn_otp', sid, otp });
    await ctx.reply(T(ctx, 'otp_sent'), extra(KB([B(T(ctx, 'btn_back'), 'home')])));
    return true;
  }
  if (p.type === 'conn_otp') {
    if (String(text) !== String(p.otp)) { await ctx.reply(T(ctx, 'otp_wrong')); return true; }
    setVerified(id, p.sid); custom.setLang(p.sid, langOf(id)); pending.delete(id);
    return ctx.reply(panelBody(ctx, p.sid) + '\n\n' + T(ctx, 'otp_verified'), extra(customizeKb()));
  }

  // customize text sets — delete prompt + input, send fresh panel
  let done = false;
  switch (p.type) {
    case 'cst_name': custom.setBotName(p.sid, text.slice(0, 30)); done = true; break;
    case 'cst_desc': custom.setDescription(p.sid, text); done = true; break;
    case 'cst_channel': if (!/^https?:\/\//i.test(text)) { await ctx.reply(T(ctx, 'cst_bad')); return true; } custom.setChannelLink(p.sid, text); done = true; break;
    case 'cst_owner': custom.setOwnerName(p.sid, text.slice(0, 40)); done = true; break;
    case 'cst_ownernumber': custom.setOwnerNumber(p.sid, text); done = true; break;
    case 'cst_group': if (!/^https?:\/\//i.test(text)) { await ctx.reply(T(ctx, 'cst_bad')); return true; } custom.setGroupLink(p.sid, text); done = true; break;
    case 'cst_cardname': custom.setCardName(p.sid, text); done = true; break;
    case 'cst_cardnumber': custom.setCardNumber(p.sid, text); done = true; break;
    case 'cst_o0': case 'cst_o1': case 'cst_o2': case 'cst_o3': case 'cst_o4': case 'cst_o5': case 'cst_o6': case 'cst_o7': case 'cst_o8': case 'cst_o9': {
      const idx = Number(p.type.slice(-1));
      const [namePart, numPart, rolePart] = text.split('|').map((x) => x.trim());
      const digits = String(numPart || '').replace(/\D/g, '');
      if (!namePart || digits.length < 7) { await ctx.reply('⚠️ Send like:  Name | 8801XXXXXXXXX | Role'); return true; }
      custom.setOwner(p.sid, idx, namePart, digits, rolePart); done = true; break;
    }
    case 'cst_ml': {
      const url = text === '-' ? '' : text;
      if (url && !/^https?:\/\//i.test(url)) { await ctx.reply('⚠️ Send a link starting with https:// (or - to remove)'); return true; }
      custom.setMediaLink(p.sid, p.key, url);
      await require('./mediaurl').refresh(); // the link (even a web page link) is turned into the real file now
      done = true; break;
    }
    case 'cst_powered': custom.setPoweredBy(p.sid, text); done = true; break;
    case 'cst_wnote': custom.setWelcomeNote(p.sid, text === '-' ? '' : text); done = true; break;
    case 'cst_prefix': custom.setPrefix(p.sid, text.slice(0, 3) || '.'); done = true; break;
    default: pending.delete(id); return false;
  }
  if (done) { pending.delete(id); return freshPanel(ctx, p); }
  return true;
};

/* ---------- bot ---------- */
let activeBot = null;
const startCustomizeBot = () => {
  const token = require('./settings').get('customizeBotToken') || (config.customizeBot && config.customizeBot.token);
  if (!token) { console.error('CUSTOMIZE_BOT_TOKEN is missing — set it in .env, or send .settoken customize <token> on WhatsApp'); return null; }
  if (activeBot) { try { activeBot.stop('TOKEN_RELOAD'); } catch (_) {} activeBot = null; }
  const bot = new Telegraf(token);
  require('./startupnotice').setTelegramBot(bot);
  require('./telegramgroup').attach(bot); // group welcome + antilink, independent of the private owner panel below

  bot.use(async (ctx, next) => {
    if (!ctx.chat || !ctx.from) return;
    if (ctx.chat.type !== 'private') return;
    // nobody except the master owner may touch the design
    if (!masterUser(ctx.from)) {
      const msg = '🔒 ' + sc('this panel is only for the owner of this bot!') + '\n😂 ' + sc('tui ei panel e dhukte parbi na!');
      if (ctx.callbackQuery) return ctx.answerCbQuery(sc('owner only'), { show_alert: true }).catch(() => {});
      return ctx.reply(msg).catch(() => {});
    }
    currentFrom = ctx.from; // only a verified master ever gets here
    if (ctx.callbackQuery) return next();
    if (await consumePending(ctx)) return;
    if (ctx.message && ctx.message.text && ctx.message.text.startsWith('/')) return next();
    return ctx.reply(welcome(ctx), extra(startKb(ctx)));
  });

  const help = (ctx) => ctx.reply(i18n.t(langOf(ctx.from.id), 'help_text', { bot: escape(shortName()) }), extra(startKb(ctx)));
  bot.start((ctx) => startCard(ctx, welcome(ctx), startKb(ctx)));
  bot.help(help);

  bot.command('lang', (ctx) => ctx.reply(T(ctx, 'lang_select'), extra(langKb())));
  bot.command('connect', showCustomize);
  bot.command('disconnect', async (ctx) => {
    const sid = verifiedOf(ctx.from.id);
    if (!sid) return ctx.reply(T(ctx, 'not_verified'));
    await wa.disconnect(sid).catch(() => {}); clearVerified(ctx.from.id);
    return ctx.reply(T(ctx, 'disconnect_done'), extra(startKb(ctx)));
  });

  /* buttons — navigation edits the same message */
  bot.action('home', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, welcome(ctx), startKb(ctx)); });
  bot.action('lang', (ctx) => render(ctx, T(ctx, 'lang_select'), langKb()));
  bot.action(/^lang:(bn|en|hn)$/, async (ctx) => { setLang(ctx.from.id, ctx.match[1]); await ctx.answerCbQuery().catch(() => {}); return render(ctx, i18n.t(ctx.match[1], 'lang_set'), startKb(ctx)); });
  bot.action('help', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, i18n.t(langOf(ctx.from.id), 'help_text', { bot: escape(shortName()) }), startKb(ctx)); });
  bot.action('connect', showCustomize);
  bot.action('customize', showCustomize);
  bot.action('disconnect', async (ctx) => {
    const sid = verifiedOf(ctx.from.id);
    if (!sid) return ctx.answerCbQuery(T(ctx, 'not_verified'), { show_alert: true });
    await wa.disconnect(sid).catch(() => {}); clearVerified(ctx.from.id);
    await ctx.answerCbQuery().catch(() => {});
    return render(ctx, T(ctx, 'disconnect_done'), startKb(ctx));
  });

  // customize panel — instant toggles edit in place
  bot.action('cst:design', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, T(ctx, 'design_pick'), designKb()); });
  bot.action('cst:lang', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, T(ctx, 'lang_select'), cstLangKb()); });
  bot.action(/^clang:(bn|en|hn)$/, async (ctx) => {
    const sid = verifiedOf(ctx.from.id);
    setLang(ctx.from.id, ctx.match[1]);
    if (sid) custom.setLang(sid, ctx.match[1]);
    await ctx.answerCbQuery().catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  bot.action('cst:reply', async (ctx) => {
    const sid = verifiedOf(ctx.from.id);
    if (!sid) return ctx.answerCbQuery(T(ctx, 'not_verified'), { show_alert: true });
    custom.setReplyEnabled(sid, !custom.replyEnabled(sid));
    await ctx.answerCbQuery('✅ ' + (custom.replyEnabled(sid) ? 'ON' : 'OFF')).catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  bot.action('cst:reset', async (ctx) => { const sid = verifiedOf(ctx.from.id); if (sid) custom.reset(sid); await ctx.answerCbQuery('♻️ Reset').catch(() => {}); return render(ctx, panelBody(ctx, sid), customizeKb()); });

  // text / media prompts — edit panel→prompt; Back deletes prompt + fresh panel
  bot.action('cst:back', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    await ctx.deleteMessage().catch(() => {});           // delete the prompt message
    return ctx.reply(panelBody(ctx), extra(customizeKb())); // fresh panel
  });
  bot.action('cst:menuimg', (ctx) => cstPrompt(ctx, 'cst_img', 'cst_send_img'));
  bot.action('cst:menuvideo', (ctx) => cstPrompt(ctx, 'cst_video', 'cst_send_video'));
  bot.action('cst:name', (ctx) => cstPrompt(ctx, 'cst_name', 'cst_ask_name'));
  bot.action('cst:cardname', (ctx) => cstPrompt(ctx, 'cst_cardname', 'cst_ask_name'));
  bot.action('cst:cardnumber', (ctx) => cstPrompt(ctx, 'cst_cardnumber', 'cst_ask_desc'));
  bot.action('cst:desc', (ctx) => cstPrompt(ctx, 'cst_desc', 'cst_ask_desc'));
  bot.action('cst:channel', (ctx) => cstPrompt(ctx, 'cst_channel', 'cst_ask_channel'));
  bot.action('cst:group', (ctx) => cstPrompt(ctx, 'cst_group', 'cst_ask_channel'));
  bot.action('cst:owner', (ctx) => cstPrompt(ctx, 'cst_owner', 'cst_ask_owner'));
  bot.action('cst:ownernumber', (ctx) => cstPrompt(ctx, 'cst_ownernumber', 'cst_ask_desc'));
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((i) => bot.action('cst:o' + i, (ctx) => cstPrompt(ctx, 'cst_o' + i,
    '!👑 <b>Owner ' + (i + 1) + '</b>\n\nSend  <code>Name | number | Role</code>\nExample: <code>ᴀʀɪʏᴀɴ ʙʙᴢ | 8801886039719 | Developer &amp; Creator</code>' + (i === 0 ? '\n\n⚠️ Owner 1 is the MASTER number (customize / language commands on WhatsApp).' : ''))));
  bot.action('cst:oadd', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    const idx = custom.ownerCount();
    if (idx >= custom.MAX_OWNERS) { await ctx.answerCbQuery('max 10 owners', { show_alert: true }).catch(() => {}); return render(ctx, panelBody(ctx, sid), customizeKb()); }
    await ctx.answerCbQuery().catch(() => {});
    setPending(ctx.from.id, { type: 'cst_o' + idx, sid });
    return render(ctx, '!➕ <b>New Owner ' + (idx + 1) + '</b>\n\nSend  <code>Name | number | Role</code>\nExample: <code>Rahim | 8801XXXXXXXXX | Moderator</code>'.replace('!', ''), KB([B('↩️ Back', 'cst:back')]));
  });
  bot.action('cst:odel', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    const n = custom.ownerCount();
    if (n <= 4) { await ctx.answerCbQuery('the first 4 owners cannot be removed', { show_alert: true }).catch(() => {}); return render(ctx, panelBody(ctx, sid), customizeKb()); }
    custom.removeOwner(sid, n - 1);
    await ctx.answerCbQuery('🗑 Owner ' + n + ' removed').catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  bot.action(/^cst:ml:(\w+)$/, async (ctx) => {
    const key = ctx.match[1];
    if (!['menuGif', 'menuImage', 'connectGif', 'connectImage', 'dmVideo', 'dmImage', 'pingVideo'].includes(key)) return;
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    await ctx.answerCbQuery().catch(() => {});
    setPending(ctx.from.id, { type: 'cst_ml', sid, key });
    return render(ctx, '🔗 <b>' + key + '</b>\n\nSend the link (a direct file link OR a web page link — the video / image inside the page is found automatically).\nSend <code>-</code> to go back to the .env / default.', KB([B('↩️ Back', 'cst:back')]));
  });
  dmcast.register(bot, dcDeps());
  bot.action('panel:back', async (ctx) => { await ctx.answerCbQuery().catch(() => {}); pending.delete(String(ctx.from.id)); return showCustomize(ctx); });
  // 🔎 JID explorer: pick a connected number (or All), or type a number / group name / jid part
  bot.action('cst:jid', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const nums = sessions.list().map((id) => numberOfSession(id)).filter(Boolean);
    setPending(ctx.from.id, { type: 'jidq', sid: '_global' });
    return render(ctx, '🔎 <b>JID Explorer</b>\n\nTap a number below, or SEND: a number · a group name · part of a jid · <code>all</code>', KB(
      [G('📋 All numbers', 'cst:jidn:all')], ...nums.map((n) => [B('+' + n, 'cst:jidn:' + n)]), [R('↩️ Back', 'cst:back')]));
  });
  bot.action(/^cst:jidn:(\w+)$/, async (ctx) => { await ctx.answerCbQuery().catch(() => {}); pending.delete(String(ctx.from.id)); return jidReport(ctx, ctx.match[1]); });
  bot.action('cst:gban', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    await ctx.answerCbQuery().catch(() => {});
    setPending(ctx.from.id, { type: 'gban', sid });
    return render(ctx, '🚫 <b>Ban a group</b>\n\nSend the group jid (e.g. <code>120363XXXXXXXXXX@g.us</code>) — use 🔎 JID Explorer first if you only know the name/number.', KB([B('↩️ Back', 'cst:back')]));
  });
  bot.action('cst:gunban', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    await ctx.answerCbQuery().catch(() => {});
    const list = custom.bannedGroups();
    if (!list.length) return render(ctx, '✅ No groups are banned right now.', KB([B('↩️ Back', 'cst:back')]));
    setPending(ctx.from.id, { type: 'gunban', sid });
    return render(ctx, '✅ <b>Unban a group</b>\n\nCurrently banned:\n' + list.map((j) => '<code>' + escape(j) + '</code>').join('\n') + '\n\nSend the jid to unban.', KB([B('↩️ Back', 'cst:back')]));
  });
  bot.action('cst:mode', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    custom.setMode(sid, config.mode === 'private' ? 'public' : 'private');
    await ctx.answerCbQuery(config.mode === 'private' ? '🔒 PRIVATE' : '🌐 PUBLIC').catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  bot.action('cst:nums', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const list = sessions.list();
    const rows = list.map((id, i) => `${i + 1}. ${sessions.active.get(String(id)) ? '🟢' : '🔴'} +${escape(numberOfSession(id) || String(id))}`);
    return ctx.reply(`👥 <b>Connected: ${list.length}</b>\n\n${rows.join('\n') || '—'}`, { parse_mode: 'HTML' });
  });
  bot.action('cst:restart', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    return render(ctx, '🔄 <b>Restart the bot?</b>\nAll numbers reconnect by themselves.', KB([R('✅ Yes, restart', 'cst:restartyes')], [B('↩️ Cancel', 'cst:back')]));
  });
  bot.action('cst:restartyes', async (ctx) => { await ctx.answerCbQuery('🔄 restarting…').catch(() => {}); setTimeout(() => process.exit(0), 800); });
  bot.action('cst:powered', (ctx) => cstPrompt(ctx, 'cst_powered', '!🔖 <b>Powered by</b>\n\nSend the footer text (shown in every card & menu).\nExample: <code>ʀᴀᴅ sᴋʏ</code>'));
  bot.action('cst:wnote', (ctx) => cstPrompt(ctx, 'cst_wnote', '!📝 <b>Welcome note</b>\n\nThe lines under the welcome picture. Send <code>-</code> to go back to the funny random notes.'));
  const flip = (name, get, set) => bot.action('cst:' + name, async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    set(sid, !get());
    await ctx.answerCbQuery(!get() ? '🔴 OFF' : '🟢 ON').catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  flip('wcard', custom.welcomeCardOn, custom.setWelcomeCard);
  bot.action('cst:wstyle', async (ctx) => {
    const sid = verifiedOf(ctx.from.id); if (!sid) return;
    custom.setWelcomeStyle(sid, custom.nextWelcomeStyle(sid));
    await ctx.answerCbQuery('🎴 ' + custom.welcomeStyle().toUpperCase()).catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });
  flip('funny', custom.funnyOn, custom.setFunny);
  flip('privnotice', custom.privateNoticeOn, custom.setPrivateNotice);
  // exactly what the menu looks like right now (plain text, so nothing is cut by Telegram formatting)
  bot.action('cst:preview', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const text = require('./design').menuCaption('8801000000000@s.whatsapp.net', '_global');
    return ctx.reply(String(text).slice(0, 3900)).catch(() => {});
  });
  bot.action('cst:stats', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const mem = Math.round(process.memoryUsage().rss / 1048576);
    const list = sessions.list();
    const online = list.filter((x) => sessions.active.get(String(x))).length;
    return ctx.reply(['📊 Bot stats', '', '👥 Connected numbers: ' + list.length, '🟢 Online: ' + online, '🔴 Offline: ' + (list.length - online),
      '⚙️ Commands: ' + require('./loader').all().length, '⏱ Uptime: ' + require('./util').uptime(), '🧠 RAM: ' + mem + ' MB', '🟩 Node: ' + process.version].join('\n'));
  });

  /* ---- Features Hub ---- */
  const hubOk = (ctx) => Boolean(verifiedOf(ctx.from.id));
  const hubShow = async (ctx, body) => { await ctx.answerCbQuery().catch(() => {}); return render(ctx, body, hubKb()); };
  bot.action('cst:hub', async (ctx) => { if (!hubOk(ctx)) return ctx.answerCbQuery('verify first').catch(() => {}); return hubShow(ctx, '🧩 <b>Features Hub</b>\n\nPremium, tickets, pairing, songs, web views, downloads, economy and links — all in one place.'); });
  bot.action(/^hub:prem:(\d+):(user|group)$/, async (ctx) => {
    if (!hubOk(ctx)) return ctx.answerCbQuery('verify first').catch(() => {});
    const [code] = require('./premium').gen(Number(ctx.match[1]), ctx.match[2], 1, 'panel');
    return hubShow(ctx, `💎 <b>New ${ctx.match[2]} code · ${ctx.match[1]} days</b>\n\n<code>${escape(code)}</code>\n\nSend it to the buyer: <code>.redeem ${escape(code)}</code>`);
  });
  bot.action('hub:premlist', async (ctx) => {
    if (!hubOk(ctx)) return;
    const i = require('./premium').info();
    return hubShow(ctx, `📋 <b>Free codes (${i.freeCodes.length})</b>\n\n` + (i.freeCodes.slice(-20).map((c) => `<code>${escape(c.code)}</code> · ${c.days}d · ${c.type}`).join('\n') || 'none') + `\n\n👤 premium users: ${i.users}\n👥 premium groups: ${i.groups}\n🔒 premium commands: ${i.cmds.length ? i.cmds.map((c) => '.' + c).join(' ') : 'none'}`);
  });
  bot.action('hub:tickets', async (ctx) => {
    if (!hubOk(ctx)) return;
    const l = require('./tickets').open().slice(-10);
    return hubShow(ctx, `🎫 <b>Open tickets (${l.length})</b>\n\n` + (l.map((x) => `#${x.id} · +${escape(String(x.from).split('@')[0])}\n${escape(x.text.slice(0, 120))}`).join('\n\n') || 'none 🎉') + '\n\nReply on WhatsApp: <code>.replyticket &lt;id&gt; &lt;text&gt;</code>');
  });
  bot.action(/^hub:pairmode:(public|owner|off)$/, async (ctx) => {
    if (!hubOk(ctx)) return;
    require('./wapair').setMode(ctx.match[1]);
    return hubShow(ctx, `🔗 Pair mode is now <b>${ctx.match[1]}</b>\n\npublic = everybody can pair · owner = owners only · off = closed`);
  });
  bot.action(/^hub:song:(voice|audio|doc)$/, async (ctx) => {
    if (!hubOk(ctx)) return;
    require('./settings').set('songmode', ctx.match[1]);
    return hubShow(ctx, `🎶 Songs now arrive as <b>${ctx.match[1]}</b>`);
  });
  bot.action(/^hub:webview:(on|off)$/, async (ctx) => {
    if (!hubOk(ctx)) return;
    require('./settings').set('webview', ctx.match[1]);
    return hubShow(ctx, `🌐 Web views are <b>${ctx.match[1].toUpperCase()}</b>\n\n(.menu2 · .p · .pair2 · .hack2 · .owner2 …)`);
  });
  bot.action('hub:dl', async (ctx) => {
    if (!hubOk(ctx)) return;
    const s = require('./dlqueue').stats();
    return hubShow(ctx, `📥 <b>Download queue</b>\n\n⚙️ running: ${s.active}/${s.max}\n⏳ waiting: ${s.queued}\n\nChange with .env: <code>DL_CONCURRENCY</code>, <code>DL_QUEUE</code>, <code>DL_PER_USER</code>`);
  });
  bot.action('hub:eco', async (ctx) => {
    if (!hubOk(ctx)) return;
    const eco = require('./economy'); const top = eco.top(5);
    return hubShow(ctx, '🪙 <b>Economy — richest 5</b>\n\n' + (top.map((x, i) => `${i + 1}. +${escape(x.id)} — ${eco.fmt(x.total)}`).join('\n') || 'nobody yet'));
  });
  bot.action('hub:sessions', async (ctx) => {
    if (!hubOk(ctx)) return;
    const l = require('./wapair').listAll();
    return hubShow(ctx, `🤖 <b>Sessions (${l.length})</b>\n\n` + (l.slice(0, 40).map((s) => `${s.online ? '🟢' : '🔴'} +${escape(s.id)}${s.by && s.by !== s.id ? ' ← ' + escape(s.by) : ''}`).join('\n') || 'none'));
  });
  bot.action('hub:links', async (ctx) => {
    if (!hubOk(ctx)) return;
    const base = String(process.env.PANEL_URL || '').replace(/\/$/, '') || '(set PANEL_URL in .env)';
    const wp = require('./webpanel').createLink();
    return hubShow(ctx, `🔗 <b>Links</b>\n\n🌐 Pair portal:\n<code>${escape(base)}/pair</code>\n\n📊 Live dashboard:\n<code>${escape(base)}/</code>\n\n🛠 Owner web panel (2h):\n<code>${escape(wp || 'set WEB_PORT / PANEL_URL in .env')}</code>`);
  });

  bot.action('hub:orders', async (ctx) => {
    if (!hubOk(ctx)) return;
    const shop = require('./shop'); const l = shop.list('pending').slice(-5); const st = shop.stats();
    await ctx.answerCbQuery().catch(() => {});
    const body = `🛒 <b>Orders</b>\n\n⏳ pending ${st.pending} · ✅ approved ${st.approved} · 💰 ${st.revenue} ${escape(shop.currency())}\n\n` + (l.map((o) => `#${o.id} · +${escape(o.buyer)} · ${escape(o.planName)} · ${o.price} (${escape(o.method)})\n🔖 <code>${escape(o.trx)}</code>`).join('\n\n') || 'no pending orders 🎉');
    const rows = l.map((o) => [Markup.button.callback(`✅ #${o.id}`, `hub:ap:${o.id}`), Markup.button.callback(`❌ #${o.id}`, `hub:rj:${o.id}`)]);
    return render(ctx, body, Markup.inlineKeyboard([...rows, [Markup.button.callback('↩️ Hub', 'cst:hub')]]));
  });
  bot.action(/^hub:(ap|rj):(\d+)$/, async (ctx) => {
    if (!hubOk(ctx)) return;
    const shop = require('./shop'); const ok = ctx.match[1] === 'ap';
    const r = ok ? shop.approve(ctx.match[2], 'panel') : shop.reject(ctx.match[2], 'panel', 'payment could not be verified');
    if (r.error) return ctx.answerCbQuery(r.error, { show_alert: true }).catch(() => {});
    try {
      const sessions = require('./sessions'); let sock = null;
      for (const v of sessions.active.values()) { if (v && typeof v.sendMessage === 'function') { sock = v; break; } if (v && v.sock && typeof v.sock.sendMessage === 'function') { sock = v.sock; break; } }
      const o = r.order;
      if (sock) { sock.sendMessage(o.from, { text: ok ? `💎 Premium activated — #${o.id} ${o.planName} (${o.days} days). Thank you!` : `❌ Order #${o.id} rejected: ${o.reason}` }).catch(() => {}); if (ok && o.where) sock.sendMessage(o.where, { text: `💎 This group is now premium for ${o.days} days` }).catch(() => {}); }
    } catch (_) {}
    await ctx.answerCbQuery(ok ? 'Approved ✅' : 'Rejected').catch(() => {});
    return hubShow(ctx, ok ? `✅ Order #${ctx.match[2]} approved — premium started and the buyer was told.` : `❌ Order #${ctx.match[2]} rejected.`);
  });
  bot.action('hub:health', async (ctx) => {
    if (!hubOk(ctx)) return;
    const stats = require('./sessionstats'); const sessions = require('./sessions');
    const l = sessions.list().map((id) => stats.summary(id)); const ico = { good: '🟢', warn: '🟡', bad: '🔴' };
    return hubShow(ctx, `🩺 <b>Session health (${l.length})</b>\n\n` + (l.slice(0, 30).map((s) => `${ico[s.flag]} +${escape(s.id)} ${s.online ? '' : '(offline)'} · ${escape(s.identity)} · 🔁 ${s.closes1h}/h · 📤 ${s.sent1m}/min`).join('\n') || 'no sessions'));
  });
  bot.action('hub:update', async (ctx) => {
    if (!hubOk(ctx)) return;
    try {
      const c = await require('./updater').check();
      return hubShow(ctx, c.mode === 'none' ? `🔄 <b>Update</b>\n\nVersion ${escape(c.version)}\n⚠️ No update source. Use a git clone, or add <code>UPDATE_ZIP_URL</code> to .env.` : `🔄 <b>Update</b>\n\nVersion ${escape(c.version)} · source ${c.mode}\n` + (c.mode === 'git' ? (c.behind ? `⬆️ ${c.behind} new changes\n${c.notes.map((n) => '• ' + escape(n)).join('\n')}` : '✅ up to date') : '⬆️ zip source ready') + '\n\nInstall on WhatsApp: <code>.update now</code>');
    } catch (e) { return hubShow(ctx, '❌ ' + escape(e.message)); }
  });
  bot.action('hub:ai', async (ctx) => {
    if (!hubOk(ctx)) return;
    return hubShow(ctx, `🧠 <b>AI chat memory</b>\n\n👥 people remembered: ${require('./aimemory').stats().users}\n\nCommands: <code>.chat</code> · <code>.chatreset</code> · <code>.persona</code> · <code>.see</code>\n💡 Add <code>GEMINI_API_KEY</code> in .env for fast, reliable AI and picture answers.`);
  });
  bot.action('hub:settings', async (ctx) => {
    if (!hubOk(ctx)) return;
    const s = require('./settings').all(); const wp = require('./wapair');
    return hubShow(ctx, '⚙️ <b>Settings</b>\n\n' + [`pair mode: ${wp.mode()}`, `songs: ${s.songmode || 'voice'}`, `web views: ${s.webview || 'on'}`, `download slots: ${process.env.DL_CONCURRENCY || 3}`, `prefix: ${config.prefix}`, `master owner: +${config.owner.number}`].join('\n'));
  });
  bot.action('cst:health', async (ctx) => {
    await ctx.answerCbQuery('🩺 checking…').catch(() => {});
    try { const h = require('./health'); const r = h.report(await h.check()); return ctx.reply('🩺 API health\n\n' + r.text); } catch (e) { return ctx.reply('❌ ' + e.message); }
  });
  bot.action('cst:server', async (ctx) => {
    await ctx.answerCbQuery().catch(() => {});
    const os = require('os'); const s = require('./pingcard').stats(); const port = process.env.WEB_PORT || process.env.SERVER_PORT || process.env.PORT;
    return ctx.reply(['🖥️ Server info', '', '🧩 ' + s.plat + ' (' + os.release() + ')', '⚙️ ' + ((os.cpus()[0] || {}).model || '—') + ' x' + s.cores, '📈 load ' + os.loadavg().map((x) => x.toFixed(2)).join(' / '), '💾 RAM ' + s.ramText, '🤖 bot ' + s.botText, '⏱ uptime ' + s.up, '🟩 node ' + s.node, port ? '🌐 web dashboard port: ' + port : '🌐 web dashboard: set WEB_PORT to enable'].join('\n'));
  });
  bot.action('cst:prefix', (ctx) => cstPrompt(ctx, 'cst_prefix', 'cst_ask_prefix'));
  bot.action(/^design:(\d+)$/, async (ctx) => {
    const sid = verifiedOf(ctx.from.id);
    if (!sid) return ctx.answerCbQuery('expired', { show_alert: true });
    const i = Number(ctx.match[1]);
    custom.setMenuDesign(sid, i);
    await ctx.answerCbQuery().catch(() => {});
    return render(ctx, panelBody(ctx, sid), customizeKb());
  });

  bot.catch((e) => console.error('[customize-bot]', e.message));
  activeBot = bot;
  bot.launch().then(() => console.log('[customize-bot] panel bot is running')).catch((e) => console.error('[customize-bot]', e.message));
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
  return bot;
};

const restartCustomizeBot = () => startCustomizeBot();
module.exports = { startCustomizeBot, restartCustomizeBot };
