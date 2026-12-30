const pino = require('pino');
const config = require('../config');
const sessions = require('./sessions');
const { handleMessage, enqueue } = require('./handler');
const { autoJoin } = require('./autojoin');
const { send, quote } = require('./reply');
const buttons = require('./buttons');
const anti = require('./anti');
const greeting = require('./greeting');
const status = require('./status');
const design = require('./design');
const thumb = require('./thumb');
const custom = require('./custom');
const theme = require('./theme');
const waIdentity = require('./waIdentity');
const mediaurl = require('./mediaurl');
const gifSender = require('./gif');
const { sc, num } = require('./util');

const announced = new Set();
// bumped on disconnect/logout so that pending connects and reconnects are dropped
const flapCounts = new Map(); // id -> recent close timestamps, for the reconnect circuit breaker above
const generations = new Map();
const connectLocks = new Map();

const generation = (id) => generations.get(id) || 0;
const invalidate = (id) => generations.set(id, generation(id) + 1);

// WhatsApp version: fetched once per 6h (4s max), otherwise the last known one -> reconnects are instant
let versionCache = null;
const waVersion = async (fetchLatest) => {
  if (versionCache && Date.now() - versionCache.at < 6 * 3600 * 1000) return versionCache.version;
  try {
    const { version } = await Promise.race([fetchLatest(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
    versionCache = { at: Date.now(), version };
    return version;
  } catch (_) {
    return versionCache ? versionCache.version : undefined; // undefined = library default
  }
};

const connectImpl = async (id, opts = {}) => {
  id = String(id);
  const started = generation(id);
  const baileys = await import('@whiskeysockets/baileys');
  const makeWASocket = baileys.makeWASocket || baileys.default;
  const {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    Browsers,
    makeCacheableSignalKeyStore
  } = baileys;

  const logger = pino({ level: 'silent' });
  const { state, saveCreds } = await useMultiFileAuthState(sessions.dir(id));
  const version = await waVersion(fetchLatestBaileysVersion);

  if (generation(id) !== started) return null;

  // paired numbers log in as an Android companion (needed for .vv); pairing itself stays on the browser identity
  const waId = waIdentity.resolveIdentity(sessions.dir(id), state.creds, Browsers);
  console.log(`[${id}] WhatsApp identity: ${waId.identity}`);

  // the bot's own sent messages are kept for a while: WhatsApp asks for them again when a phone could not decrypt a reply
  // ("Waiting for this message") — without this the retry fails and the command looks like it never worked
  const sentCache = new Map();
  const sock = makeWASocket({
    version,
    logger,
    getMessage: async (key) => { const m = sentCache.get(key && key.id); return m ? m.message : undefined; },
    browser: waId.browser,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    // speed: no history sync, no link-preview work, quicker keep-alive and retries
    shouldSyncHistoryMessage: () => false,
    generateHighQualityLinkPreview: false,
    keepAliveIntervalMs: 25000,
    connectTimeoutMs: 30000,
    retryRequestDelayMs: 200,
    emitOwnEvents: true,
    fireInitQueries: true
  });

  sock.__waId = waId;
  sock.sessionId = id; // lets reply.js find this session's own customization

  // EVERY plain text AND media caption the bot sends gets the bot design (╭─❀ … ❒).
  // theme.auto() itself skips anything already box-formatted (menus, buttons, reactgif cards, ...), so this is safe to apply everywhere.
  const rawSend = sock.sendMessage.bind(sock);
  sock.sendMessage = async (jid, content, options) => {
    try {
      const skipJid = /status@broadcast|@newsletter/.test(String(jid));
      if (!skipJid && content && !content.react && !content.delete && !content.forward) {
        if (typeof content.text === 'string') content = { ...content, text: theme.auto(content.text, id) };
        else if (typeof content.caption === 'string' && content.caption) content = { ...content, caption: theme.auto(content.caption, id) };
      }
    } catch (_) { /* never block a send because of design */ }
    try { await require('./ratelimit').take(id); } catch (_) {}
    const res = await rawSend(jid, content, options);
    try { require('./sessionstats').onSend(id); } catch (_) {}
    try { if (res && res.key && res.message) { sentCache.set(res.key.id, res); if (sentCache.size > 400) sentCache.delete(sentCache.keys().next().value); } } catch (_) {}
    return res;
  };
  sessions.active.set(id, sock);
  sock.ev.on('creds.update', () => {
    // a closed session must not write its files back after removal
    if (generation(id) === started) saveCreds().catch(() => {});
  });

  if (!state.creds.registered && opts.number) {
    // WhatsApp's own 60s countdown on a pairing code starts the moment requestPairingCode() resolves on OUR side,
    // not when the person finally sees it — so every millisecond spent waiting here is time taken off their clock.
    // Baileys needs the socket's websocket OPEN before this call works, so poll for that instead of a blind fixed
    // delay (which was 3000ms regardless of how fast the socket actually opened), and retry a couple of times if
    // the very first attempt lands just before the socket was ready.
    const askForCode = async () => {
      if (generation(id) !== started) return;
      const waitOpen = async () => { const t0 = Date.now(); while (sock.ws && sock.ws.readyState !== 1 && Date.now() - t0 < 12000) await new Promise((r) => setTimeout(r, 120)); };
      await waitOpen();
      if (generation(id) !== started) return;
      let lastErr;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (generation(id) !== started) return;
        try {
          const requestedAt = Date.now();
          const code = await sock.requestPairingCode(opts.number.replace(/\D/g, ''));
          if (generation(id) === started && opts.onCode) opts.onCode(code, requestedAt);
          return;
        } catch (error) {
          lastErr = error;
          if (generation(id) !== started) return;
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
      if (generation(id) === started && opts.onError) opts.onError(lastErr);
    };
    setTimeout(askForCode, 250);
  }

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      waIdentity.noteOpen(waId);
      try { require('./sessionstats').onOpen(id, waId.identity); } catch (_) {}
      try { require('./reminders').resume(sock, id); } catch (_) {}
      try { require('./scheduler').resume(sock, id); } catch (_) {}
      try { require('./automation').resume(sock, id); require('./automation').resumeReport(); } catch (_) {}
      try { require('./alerts').onOpen(num(sock.user.id)); } catch (_) {}
      if (!announced.has(id) && process.env.CONNECT_DM === 'on') {
        announced.add(id);
        const self = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        const caption = design.connectCaption(sock);
        const mentions = [self];
        await mediaurl.ready();
        const image = config.media.connectImage;
        const gif = config.media.connectGif;
        // ONE message, best look first: animated gif + text + [Menu] [Ping] buttons -> plain gif + text -> picture card -> text
        let sentOk = false;
        if (gif) {
          try {
            await buttons.sendNative(sock, self, { video: gif, caption, footer: custom.botName(id), buttons: design.connectButtons(), contextInfo: { mentionedJid: mentions } });
            sentOk = true;
          } catch (error) { console.error('[connect gif+buttons]', error.message); }
          if (!sentOk) {
            try { await gifSender.sendGif(sock, self, { caption, mentions, url: gif }); sentOk = true; } catch (error) { console.error('[connect gif]', error.message); }
          }
        }
        if (!sentOk) {
          try {
            await buttons.sendLocation(sock, self, {
              title: custom.botName(id),
              address: `${sc('connected')} • ${num(sock.user.id)}`,
              thumbnail: await thumb.make(image),
              caption,
              footer: custom.botName(id),
              buttons: design.connectButtons(),
              mentions
            });
          } catch (error) {
            console.error('[connect buttons]', error.message);
            try {
              if (image) await send(sock, self, { image: { url: image }, caption, mentions });
              else await send(sock, self, { text: caption, mentions });
            } catch (_) {
              try { await send(sock, self, { text: caption, mentions }); } catch (_) {}
            }
          }
        }
        if (opts.onOpen) opts.onOpen(sock);
      }
      autoJoin(sock, id).catch(() => {});
    }

    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;
      try { require('./alerts').onClose(String(id), status); } catch (_) {}
      try { require('./sessionstats').onClose(id, status); } catch (_) {}
      // 403 = WhatsApp has permanently refused this number (ban). Retrying forever here was the cause of the
      // repeated "disconnected" messages: every few seconds it reconnected, got refused again, and alerted again.
      // Treat it as final, exactly like a real logout: stop, remove the session, tell the owner ONCE.
      if (status === 403) {
        announced.delete(id);
        sessions.remove(id);
        try { require('./alerts').onBanned(String(id)); } catch (_) {}
        if (opts.onLoggedOut) opts.onLoggedOut();
        return;
      }
      // Android login refused / never opened -> keep the session, fall back to the browser identity
      if (status !== DisconnectReason.loggedOut || !waId.opened) {
        if (waIdentity.onAndroidClose(waId, status)) {
          setTimeout(() => { if (generation(id) === started) connect(id, { ...opts, number: undefined }).catch(() => {}); }, 2000);
          return;
        }
      }
      if (status === DisconnectReason.loggedOut) {
        announced.delete(id);
        sessions.remove(id);
        if (opts.onLoggedOut) opts.onLoggedOut();
        return;
      }
      if (sessions.active.get(id) === sock) {
        // circuit breaker: a number that keeps failing to reconnect (bad network, WhatsApp rate-limiting the
        // server's IP, a half-banned number flapping) is paused instead of retried every few seconds forever —
        // that tight loop is itself a good way to get the server's IP flagged by WhatsApp.
        const hits = (flapCounts.get(id) || []).filter((t) => Date.now() - t < 5 * 60 * 1000);
        hits.push(Date.now()); flapCounts.set(id, hits);
        if (hits.length > 8) {
          try { require('./alerts').onFlapping(String(id)); } catch (_) {}
          flapCounts.set(id, []);
          setTimeout(() => { if (generation(id) === started) connect(id, { ...opts, number: undefined }).catch(() => {}); }, 120000);
          return;
        }
        setTimeout(() => {
          if (generation(id) !== started) return;
          connect(id, { ...opts, number: undefined }).catch(() => {});
        }, 3000);
      }
    }
  });

  sock.ev.on('group-participants.update', (event) => {
    anti.onParticipants(sock, id, event).catch((error) => console.error('[anti event]', error.message));
    greeting.onEvent(sock, id, event).catch((error) => console.error('[greeting event]', error.message));
    require('./adminevent').onEvent(sock, id, event).catch((error) => console.error('[admin event]', error.message));
    // owner-facing audit log: every group join / leave (toggle per group: .joinleavelog on|off)
    (async () => {
      try {
        if ((event.action !== 'add' && event.action !== 'remove') || !event.id) return;
        const store = require('./store');
        const g = store.group(id, event.id);
        if (!g.joinLeaveLog) return;
        const names = (event.participants || []).map((p) => '+' + num(typeof p === 'string' ? p : p.id || p.phoneNumber));
        let title = event.id;
        try { title = (await sock.groupMetadata(event.id)).subject || title; } catch (_) {}
        await require('./alerts').notify(`${event.action === 'add' ? '➕ <b>Joined</b>' : '➖ <b>Left</b>'} ${title}\n${names.join(', ')}`);
      } catch (_) {}
    })();
  });

  // group info changed -> forget the cached copy so admin checks are always right
  const groupsCache = require('./group');
  sock.ev.on('group-participants.update', (e) => { try { groupsCache.invalidate(e.id); } catch (_) {} });
  sock.ev.on('groups.update', (list) => { for (const g of list || []) { try { groupsCache.invalidate(g.id); } catch (_) {} } });

  // reaction-based mini-games (.duel ...): Baileys reports reactions either as their own event, or folded into
  // messages.upsert as a reactionMessage — handled defensively, since exact behaviour varies by fork/version.
  const onReactionEvent = (key, text, senderJid) => {
    if (!text || !key) return;
    try {
      const duel = require('./duel');
      const r = duel.pick(key.remoteJid, require('./util').num(senderJid || ''), text);
      if (r && r.done) {
        const medal = r.result === 'draw' ? '🤝' : '🏆';
        const line = r.result === 'draw' ? 'It is a draw!' : `@${r.result === 'a' ? r.a.id : r.b.id} wins!`;
        sock.sendMessage(key.remoteJid, { text: `${medal} *Duel result*\n\n@${r.a.id}: ${r.a.pick}\n@${r.b.id}: ${r.b.pick}\n\n${line}`, mentions: [r.a.id + '@s.whatsapp.net', r.b.id + '@s.whatsapp.net'] }).catch(() => {});
      }
    } catch (_) {}
  };
  sock.ev.on('messages.reaction', (list) => { for (const r of list || []) onReactionEvent(r.key, r.reaction && r.reaction.text, r.reaction && r.reaction.key && r.reaction.key.participant); });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    const nowSec = Math.floor(Date.now() / 1000);
    try { for (let i = 0; i < messages.length; i++) require('./sessionstats').onRecv(id); } catch (_) {}
    for (const msg of messages) {
      // messages that piled up while the bot was offline (>2 min old) are skipped: no late replies, instant catch-up
      const ts = Number(msg.messageTimestamp && (msg.messageTimestamp.low !== undefined ? msg.messageTimestamp.low : msg.messageTimestamp));
      if (ts && nowSec - ts > 120 && !(msg.key && msg.key.remoteJid === 'status@broadcast')) continue;
      if (msg.key && msg.key.remoteJid === 'status@broadcast') {
        // remember the bot's own status posts so .delgstatus can delete them
        if (msg.key.fromMe) { try { status.add(msg.key.id); } catch (_) {} }
      }
      try { require('./autos').onMessage(sock, msg, id, config.prefix); } catch (_) {}
      if (msg.message && msg.message.reactionMessage) { const rm = msg.message.reactionMessage; onReactionEvent(rm.key, rm.text, msg.key && msg.key.participant); continue; }
      enqueue(`${id}:${msg.key.remoteJid}`, () => handleMessage(sock, msg, id))
        .catch((e) => console.error('[handler]', e && e.message));
    }
  });

  return sock;
};

const disconnect = async (id) => {
  id = String(id);
  invalidate(id);
  const sock = sessions.active.get(id);
  sessions.active.delete(id);
  announced.delete(id);
  if (sock) {
    try { sock.end(undefined); } catch (_) {}
  }
};

const logout = async (id) => {
  id = String(id);
  invalidate(id);
  const sock = sessions.active.get(id);
  sessions.active.delete(id);
  announced.delete(id);
  if (sock) {
    try { await sock.logout(); } catch (_) {}
  }
  sessions.remove(id);
};

const isConnected = (id) => Boolean(sessions.active.get(String(id))?.user);

// true once the phone has accepted the code, even if login is not finished yet
const isLinking = (id) => Boolean(sessions.active.get(String(id))?.authState?.creds?.account);

const connect = (id, opts = {}) => {
  id = String(id);
  if (connectLocks.has(id)) return connectLocks.get(id);
  const task = connectImpl(id, opts).finally(() => {
    if (connectLocks.get(id) === task) connectLocks.delete(id);
  });
  connectLocks.set(id, task);
  return task;
};

const restoreAll = async () => {
  const ids = sessions.list();
  const results = await Promise.allSettled(ids.map((id) => connect(id)));
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`[session ${ids[i]}]`, r.reason?.message || r.reason);
  });
};

// watchdog: a number that silently stopped reconnecting (no crash, no event) is caught and restarted —
// this is what used to leave the bot "solo" (one number alive, the others quietly dead).
const lastSeen = new Map();
const startWatchdog = () => {
  setInterval(() => {
    for (const id of sessions.list()) {
      const sock = sessions.active.get(String(id));
      const alive = Boolean(sock && sock.user);
      if (alive) { lastSeen.set(id, Date.now()); continue; }
      const since = lastSeen.get(id) || Date.now();
      if (!lastSeen.has(id)) lastSeen.set(id, Date.now());
      if (Date.now() - since > 90000) { // 90s with nothing reported and no connection -> force a fresh attempt
        lastSeen.set(id, Date.now());
        invalidate(id);
        connect(id).catch((e) => console.error(`[watchdog ${id}]`, e.message));
      }
    }
  }, 45000).unref();
};

module.exports = { connect, disconnect, logout, isConnected, isLinking, restoreAll, startWatchdog };
