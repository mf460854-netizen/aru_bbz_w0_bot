const config = require('../config');
const { registry } = require('./loader');
const { send } = require('./reply');
const { unwrap, extractText, protocol } = require('./message');
const { senderIds } = require('./util');
const { selectedId } = require('./buttons');
const anti = require('./anti');
const design = require('./design');
const store = require('./store');
const { num } = require('./util');
const media = require('./media');
const custom = require('./custom');
const botreply = require('./botreply');
const theme = require('./theme');
const vvstore = require('./vvstore');
const autoreply = require('./autoreply');
const xp = require('./xp');
const cooldown = require('./cooldown');
const msglog = require('./msglog');
const activity = require('./activity');
const afk = require('./afk');
const reactions = require('./reactions');
const sudo = require('./sudo');

// Join events and the first command can arrive together. Serialize each chat so
// permission metadata and command replies are handled in a stable order.
const chatChains = new Map();
const enqueue = (key, work) => {
  const previous = chatChains.get(key) || Promise.resolve();
  const current = previous.catch(() => {}).then(work).finally(() => {
    if (chatChains.get(key) === current) chatChains.delete(key);
  });
  chatChains.set(key, current);
  return current;
};

// text of a normal message, or the command id of a tapped button (.menu / .ping)
const incomingText = (message) => {
  const m = unwrap(message);
  return (selectedId(m) || extractText(message)).trim();
};

// private mode: one funny "bot private" card per person every 25s (never a spam wall)
const noticeAt = new Map();
const privateNotice = (sock, jid, sender, msg) => {
  try {
    if (!custom.privateNoticeOn()) return;
    const k = `${jid}|${sender}`, now = Date.now();
    if (now - (noticeAt.get(k) || 0) < 25000) return;
    noticeAt.set(k, now);
    if (noticeAt.size > 2000) noticeAt.clear();
    send(sock, jid, { text: theme.privateCard() }, msg).catch(() => {});
  } catch (_) { /* never block */ }
};

const handleMessage = async (sock, msg, sessionId) => {
  if (!msg.message || msg.key.remoteJid === 'status@broadcast') return;

  // keep a copy of every view-once message the moment it arrives (used by .vv)
  media.remember(msg).catch(() => {});
  try { vvstore.rememberViewOnce(sessionId, msg); } catch (_) {}

  const jid = msg.key.remoteJid;
  const isGroup = jid.endsWith('@g.us');

  // .gbot off (this number, this group only) or a global ban (every connected number, set from the Telegram panel)
  // -> ZERO activity here: no commands, no anti, no autoreply, no welcome, nothing. Only ".gbot on" from an owner can undo the per-group one.
  if (isGroup) {
    const bannedGlobally = custom.isGroupBanned(jid);
    const gGate = store.group(sessionId, jid);
    if (bannedGlobally || gGate.gbotOff) {
      const earlyText = protocol(msg.message) ? '' : incomingText(msg.message);
      const earlyOwner = Boolean(msg.key.fromMe) || senderIds(msg, jid).some((x) => (config.isOwnerNumber(x) || sudo.has(x)));
      const escapedPrefix = config.prefix.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const reviveCmd = !bannedGlobally && earlyOwner && new RegExp('^' + escapedPrefix + 'gbot\\s+on\\b', 'i').test(earlyText);
      if (!reviveCmd) {
        if (bannedGlobally) sock.groupLeave(jid).catch(() => {}); // banned groups: the bot removes itself
        return;
      }
    }
  }

  if (isGroup) { try { msglog.record(sessionId, msg); activity.record(sessionId, msg); if (!msg.key.fromMe && msg.key.participant) xp.onMessage(sessionId, jid, msg.key.participant.split('@')[0].split(':')[0]); } catch (_) {} } // for .delall / .top / .level

  // moderation first: a violating message is removed and never reaches the commands
  if (isGroup && !msg.key.fromMe) {
    try {
      if (await anti.scan(sock, msg, sessionId)) return;
    } catch (error) {
      console.error('[anti]', error.message);
    }
  }

  if (protocol(msg.message)) return;

  const text = incomingText(msg.message);

  // the answer to a .customize prompt (picture / number / name) is not a command
  try {
    const answered = await custom.consume({
      msg,
      jid,
      sessionId,
      text,
      sender: msg.key.participant || jid,
      reply: (body) => send(sock, jid, { text: body }, msg)
    });
    if (answered) return;
  } catch (error) {
    console.error('[customize]', error.message);
  }

  // link buttons under the menu
  const linkText = design.linkReply(text);
  if (linkText) {
    await send(sock, jid, { text: linkText }, msg).catch(() => {});
    return;
  }

  // .botreply — "bot" / ".bot" / "বট" called by anyone -> random mention reply
  try {
    if (botreply.isCall(text) && botreply.cfg(sessionId).on && !(isGroup && autoreply.grpCfg(sessionId, jid).on)) {
      const sender0 = msg.key.participant || jid;
      const owner0 = Boolean(msg.key.fromMe) || senderIds(msg, jid).some((x) => (config.isOwnerNumber(x) || sudo.has(x)));
      const muted = isGroup && !owner0 && store.group(sessionId, jid).botOn === false;
      const blocked = config.mode === 'private' && !owner0;
      const hasCmd = registry.get(text.replace(/^[^\w\u0980-\u09FF]+/, '').toLowerCase());
      if (!muted && !blocked && !hasCmd) {
        await send(sock, jid, { text: botreply.buildReply(sessionId, sender0), mentions: [sender0] }, msg).catch(() => {});
        return;
      }
    }
  } catch (error) {
    console.error('[botreply]', error.message);
  }

  // silent trigger: reply to a view-once with one of these emojis -> copy goes to the bot's own chat
  if (['👍', '😀', '🙂', '😂'].includes(text.replace(/^[./]/, '')) && msg.message) {
    const info = require('./message').contextInfo(unwrap(msg.message));
    if (info && info.quotedMessage) {
      const sender0 = msg.key.participant || jid;
      const ok = Boolean(msg.key.fromMe) || senderIds(msg, jid).some((x) => (config.isOwnerNumber(x) || sudo.has(x)));
      if (ok) {
        const fake = { sock, msg, jid, sender: sender0, sessionId, isOwner: ok, isGroup, prefix: config.prefix, send: () => {} };
        await require('../command/vv').runSilent(fake).catch(() => {});
        return;
      }
    }
  }

  // .afk — welcome back / "he is away" notices
  try { if (isGroup && await afk.onMessage(sock, msg, sessionId, text)) { /* notice sent, keep processing */ } } catch (_) {}

  // .autotranslate: plain group messages get translated (skipped if already in that language)
  if (isGroup && text && !text.startsWith(config.prefix) && !msg.key.fromMe) {
    try {
      const gAt = store.group(sessionId, jid);
      if (gAt.autotranslate && text.trim().length > 1 && !/^https?:\/\//i.test(text.trim())) {
        const { translate } = require('./translate');
        const r = await translate(text, gAt.autotranslate);
        if (r.text && r.text.trim() && r.text.trim().toLowerCase() !== text.trim().toLowerCase() && r.from !== gAt.autotranslate) {
          await send(sock, jid, { text: theme.RAW + `🌐 ${r.text}` }, msg).catch(() => {});
        }
      }
    } catch (_) { /* translate API hiccup -> never block the chat */ }
  }

  // Automation Studio: event-based trigger rules (.automation) run before the talking bot
  if (text && !text.startsWith(config.prefix) && isGroup) {
    try { if (await require('./automation').applyRule(sock, sessionId, jid, msg, text)) return; } catch (_) {}
  }

  // talking bot (.autoreply): plain messages only, never commands
  if (text && !text.startsWith(config.prefix)) {
    if (await autoreply.handle(sock, msg, sessionId, text)) return;
  }

  if (!text.startsWith(config.prefix)) return;

  const body = text.slice(config.prefix.length).trim();
  const match = body.match(/^(\S+)\s*([\s\S]*)$/);
  if (!match) return;
  const name = match[1];
  const raw = match[2];
  const command = registry.get(name.toLowerCase());
  if (!command) {
    // unknown command -> funny "command not found" card (only for real words, never for "..." or ".5")
    if (!/^[A-Za-z\u0980-\u09FF][\w\u0980-\u09FF]{1,30}$/.test(name)) return;
    const nfSender = msg.key.participant || jid;
    const nfOwner = Boolean(msg.key.fromMe) || senderIds(msg, jid).some((x) => (config.isOwnerNumber(x) || sudo.has(x)));
    if (config.mode === 'private' && !nfOwner) return privateNotice(sock, jid, nfSender, msg);
    if (isGroup && !nfOwner) { try { if (store.group(sessionId, jid).botOn === false) return; } catch (_) {} }
    await send(sock, jid, { text: theme.notFoundCard(nfSender), mentions: [nfSender] }, msg).catch(() => {});
    return;
  }

  const args = raw.split(/\s+/).filter(Boolean);
  const sender = msg.key.participant || jid;
  const isOwner = Boolean(msg.key.fromMe) || senderIds(msg, jid).some((x) => (config.isOwnerNumber(x) || sudo.has(x)));

  if (config.mode === 'private' && !isOwner) return privateNotice(sock, jid, sender, msg);

  // emergency maintenance mode (.maintenance on) — only the owner gets replies
  if (require('./security').maintenanceOn() && !isOwner) return;

  // bot muted in this group via the /panel on/off toggle -> ignore (owner still runs commands)
  if (isGroup && !isOwner) {
    try { if (store.group(sessionId, jid).botOn === false) return; } catch (_) {}
  }

  const ctx = {
    sock,
    msg,
    jid,
    sender,
    sessionId,
    args,
    raw,
    text: args.join(' '),
    command: command.name,
    matched: name.toLowerCase(),
    prefix: config.prefix,
    config,
    isOwner,
    isGroup,
    reply: (body) => send(sock, jid, { text: body }, msg),
    send: (content) => send(sock, jid, content, msg)
  };

  // per-command cooldown (.cooldown) — in groups only, owners bypass
  if (isGroup && !(await cooldown.check(ctx, command.name))) return;

  // disabled with .disable (this group, or everywhere) — owners still can
  if (!isOwner) {
    try {
      const off = (isGroup ? (store.group(sessionId, jid).disabled || []) : []).concat(store.load(sessionId).disabledAll || []);
      if (off.includes(command.name)) return;
    } catch (_) {}
  }

  // premium-only commands (.premiumcmd) — owners always pass; members need a redeemed code (.redeem)
  if (!isOwner) {
    try {
      const prem = require('./premium');
      if (prem.required(command.name) && !prem.allowed(ctx)) {
        return send(sock, jid, { text: theme.box('💎 ᴘʀᴇᴍɪᴜᴍ ғᴇᴀᴛᴜʀᴇ', [`.${command.name} ${'ɪs ғᴏʀ ᴘʀᴇᴍɪᴜᴍ ᴏɴʟʏ'}`, '', `🔑 ${ctx.prefix}redeem <code>`, `👑 ${ctx.prefix}owner`]) }, msg);
      }
    } catch (_) {}
  }

  // instant emoji reaction that matches the command (fire-and-forget: it never delays the command itself)
  sock.sendMessage(jid, { react: { text: reactions.forCommand(command, name), key: msg.key } }).catch(() => {});

  try {
    const dlq = require('./dlqueue');
    if (dlq.isDownload(command)) await dlq.run(ctx, () => command.run(ctx));
    else await command.run(ctx);
  } catch (error) {
    console.error(`[${command.name}]`, error.message);
    try { require('./errlog').report(sock, command.name, error, (isGroup ? 'group ' : 'dm ') + String(jid).split('@')[0]); } catch (_) {}
    try { await send(sock, jid, { text: theme.errorCard(command.name) }, msg); } catch (_) {}
  }
};

module.exports = { handleMessage, extractText, enqueue };
