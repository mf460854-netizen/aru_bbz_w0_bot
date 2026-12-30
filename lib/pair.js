const { Markup } = require('telegraf');
const config = require('../config');
const sessions = require('./sessions');
const wa = require('./whatsapp');
const phone = require('./phone');

const LOADING_MS = 900; // just enough for the "connecting…" message to not flicker; see lib/whatsapp.js for why this must stay small
const CODE_TTL_MS = 60000;
const CODE_WAIT_MS = 30000; // max wait for WhatsApp to return a code
const GRACE_MS = 90000; // code accepted just before expiry, still logging in (phones on a slow network can take a while)
const MIN_SHOW_MS = 8000; // never show a code with less than this left — request a fresh one instead

// one running pairing flow per Telegram user
const flows = new Map();

const escape = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const mention = (user) =>
  `<a href="tg://user?id=${user.id}">${escape(user.username ? `@${user.username}` : user.first_name)}</a>`;

const keyboard = (...buttons) => {
  const rows = buttons.filter(Boolean).map((button) => [button]);
  return Markup.inlineKeyboard(rows);
};

// every pair message carries a green "Customize Panel" button that opens the
// separate customize bot. REAL Telegram button colors (Bot API `style`):
//   green = Customize Panel  •  blue = Copy code  •  red = Retry
const channelButton = () => {
  const url = config.customizeBot && config.customizeBot.link;
  return null; // the customize panel is owner-only now — no link in pair messages
};

const promptChannelButton = () => channelButton();

// copy-code button is blue (the "other" color next to the green customize button)
const copyButton = (code) => ({ text: '📋 ᴄᴏᴘʏ ᴄᴏᴅᴇ', copy_text: { text: code }, style: 'primary' });

const retryButton = (userId, number) => ({
  text: `🔄 ᴘᴀɪʀ ${number}`,
  callback_data: `pair:${userId}:${number}`,
  style: 'danger'
});

const BRAND = '𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳';
const SIGN = '<i>✦ ᴄʀᴇᴀᴛᴇᴅ ʙʏ ᴀʀɪʏᴀɴ ✦</i>';
const TOP = (title) => `╭━━━━━━━━━━━━━━━━━━╮\n┃  💠 <b>${title}</b>\n╰━━━━━━━━━━━━━━━━━━╯`;
const STEPS = (n) => ['▱▱▱', '▰▱▱', '▰▰▱', '▰▰▰'][n];

const text = {
  loading: () =>
    [
      TOP(`${BRAND} ᴘᴀɪʀ`),
      '',
      '🌀 <b>ɢᴇɴᴇʀᴀᴛɪɴɢ ʏᴏᴜʀ ᴘᴀɪʀ ᴄᴏᴅᴇ</b>',
      '',
      `<blockquote>${STEPS(1)}  ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛsᴀᴘᴘ\n⏳ ᴘʟᴇᴀsᴇ ᴡᴀɪᴛ ᴀ ғᴇᴡ sᴇᴄᴏɴᴅs...</blockquote>`,
      '',
      SIGN
    ].join('\n'),

  ready: (user, number, code) => {
    const info = phone.lookup(number);
    return [
      TOP('ᴘᴀɪʀ ᴄᴏᴅᴇ ʀᴇᴀᴅʏ'),
      '',
      `👋 ʜᴇʏ ${mention(user)}, ʏᴏᴜʀ ᴄᴏᴅᴇ ɪs ʀᴇᴀᴅʏ ✨`,
      '',
      `🔐 <b>ᴘᴀɪʀɪɴɢ ᴄᴏᴅᴇ</b>`,
      `<blockquote><code>${escape(code)}</code></blockquote>`,
      '<i>ᴛᴀᴘ ᴛʜᴇ ᴄᴏᴅᴇ ᴏʀ ᴛʜᴇ ʙᴜᴛᴛᴏɴ ʙᴇʟᴏᴡ ᴛᴏ ᴄᴏᴘʏ</i>',
      '',
      '┏━ 📱 <b>ᴅᴇᴛᴀɪʟs</b> ━━━━━━━',
      `┃ 📞 ɴᴜᴍʙᴇʀ  ➜ <code>+${number}</code>`,
      `┃ 🌍 ᴄᴏᴜɴᴛʀʏ ➜ ${info.flag} ${escape(info.country)}`,
      `┃ ☎️ ᴄᴏᴅᴇ     ➜ ${info.code}`,
      '┗━━━━━━━━━━━━━━━━━━',
      '',
      '┏━ 🧭 <b>ʜᴏᴡ ᴛᴏ ʟɪɴᴋ</b> ━━━━━',
      '┃ 1️⃣ ᴏᴘᴇɴ ᴡʜᴀᴛsᴀᴘᴘ ➜ <b>ʟɪɴᴋᴇᴅ ᴅᴇᴠɪᴄᴇs</b>',
      '┃ 2️⃣ <b>ʟɪɴᴋ ᴀ ᴅᴇᴠɪᴄᴇ</b> ➜ ʟɪɴᴋ ᴡɪᴛʜ ᴘʜᴏɴᴇ ɴᴜᴍʙᴇʀ',
      '┃ 3️⃣ ᴇɴᴛᴇʀ ᴛʜᴇ ᴄᴏᴅᴇ ᴀʙᴏᴠᴇ',
      '┗━━━━━━━━━━━━━━━━━━',
      '',
      `<blockquote>⏳ ᴇxᴘɪʀᴇs ɪɴ 60 sᴇᴄᴏɴᴅs\n🔒 ɴᴇᴠᴇʀ sʜᴀʀᴇ ᴛʜɪs ᴄᴏᴅᴇ ᴡɪᴛʜ ᴀɴʏᴏɴᴇ</blockquote>`,
      '',
      SIGN
    ].join('\n');
  },

  connected: (number) => {
    const info = phone.lookup(number);
    return [
      TOP('ʙᴏᴛ ᴄᴏɴɴᴇᴄᴛᴇᴅ'),
      '',
      '✅ <b>ᴄᴏɴɴᴇᴄᴛɪᴏɴ sᴜᴄᴄᴇssғᴜʟ!</b>',
      '',
      '┏━ 🤖 <b>ʏᴏᴜʀ ʙᴏᴛ</b> ━━━━━━━',
      `┃ 📲 ɴᴜᴍʙᴇʀ ➜ <code>+${number}</code>`,
      `┃ 🌏 ᴄᴏᴜɴᴛʀʏ ➜ ${info.flag} ${escape(info.country)}`,
      '┃ 💫 sᴛᴀᴛᴜs  ➜ 🟢 ᴏɴʟɪɴᴇ',
      '┗━━━━━━━━━━━━━━━━━━',
      '',
      '<blockquote>📩 ᴀ ᴡᴇʟᴄᴏᴍᴇ ᴍᴇssᴀɢᴇ ᴡᴀs sᴇɴᴛ ᴛᴏ ʏᴏᴜʀ ᴡʜᴀᴛsᴀᴘᴘ\n🎀 ᴛʏᴘᴇ <b>.menu</b> ᴛᴏ sᴛᴀʀᴛ</blockquote>',
      '',
      SIGN
    ].join('\n');
  },

  timeout: () =>
    [
      TOP('ᴄᴏᴅᴇ ᴇxᴘɪʀᴇᴅ'),
      '',
      '🥀 <b>ᴘᴀɪʀ ᴄᴏᴅᴇ ᴛɪᴍᴇᴅ ᴏᴜᴛ</b>',
      '',
      '<blockquote>⏳ ʏᴏᴜʀ ᴘᴀɪʀɪɴɢ sᴇssɪᴏɴ ʜᴀs ᴇxᴘɪʀᴇᴅ\n🦋 ɢᴇɴᴇʀᴀᴛᴇ ᴀ ɴᴇᴡ ᴄᴏᴅᴇ ᴛᴏ ᴛʀʏ ᴀɢᴀɪɴ</blockquote>',
      '',
      SIGN
    ].join('\n'),

  failed: () =>
    [
      TOP('ᴘᴀɪʀ ғᴀɪʟᴇᴅ'),
      '',
      '🥀 <b>ᴄᴏᴜʟᴅ ɴᴏᴛ ɢᴇɴᴇʀᴀᴛᴇ ᴀ ᴄᴏᴅᴇ</b>',
      '',
      '<blockquote>✔ ᴄʜᴇᴄᴋ ᴛʜᴇ ɴᴜᴍʙᴇʀ (ᴡɪᴛʜ ᴄᴏᴜɴᴛʀʏ ᴄᴏᴅᴇ)\n✔ ᴍᴀᴋᴇ sᴜʀᴇ ᴡʜᴀᴛsᴀᴘᴘ ɪs ᴏᴘᴇɴ ᴏɴ ᴛʜᴀᴛ ᴘʜᴏɴᴇ\n🦋 ᴛʜᴇɴ ᴛʀʏ ᴀɢᴀɪɴ</blockquote>',
      '',
      SIGN
    ].join('\n'),

  usage: () =>
    [
      TOP('ᴡʜᴀᴛsᴀᴘᴘ ᴘᴀɪʀɪɴɢ'),
      '',
      '✨ <b>ᴇɴᴛᴇʀ ʏᴏᴜʀ ᴘʜᴏɴᴇ ɴᴜᴍʙᴇʀ</b>',
      '',
      '<blockquote>🌸 ᴇxᴀᴍᴘʟᴇ ➜ <code>+88018XXXXXXXX</code>\n⚡ ᴡᴇ ᴡɪʟʟ ɢɪᴠᴇ ʏᴏᴜ ᴀ ᴘᴀɪʀ ᴄᴏᴅᴇ ɪɴ sᴇᴄᴏɴᴅs</blockquote>',
      '',
      SIGN
    ].join('\n')
};

// sends with the same video/photo header as the other bot messages, if configured
const post = async (ctx, body, markup) => {
  const extra = { parse_mode: 'HTML', ...markup };
  const replyTo = ctx.msg?.message_id;
  if (replyTo) extra.reply_parameters = { message_id: replyTo, allow_sending_without_reply: true };
  // video/photo only in the bot's private inbox; groups get plain text + buttons
  const isDm = ctx.chat?.type === 'private';
  const dmVideo = isDm ? config.media.dmVideo : '';
  const dmImage = isDm ? config.media.dmImage : '';
  try {
    if (dmVideo) return { message: await ctx.replyWithVideo(require('./mediaurl').tg(dmVideo), { ...extra, caption: body }), media: true };
    if (dmImage) return { message: await ctx.replyWithPhoto(require('./mediaurl').tg(dmImage), { ...extra, caption: body }), media: true };
  } catch (error) {
    console.error('[pair] media failed:', error.message);
  }
  return { message: await ctx.reply(body, extra), media: false };
};

const edit = async (flow, body, markup) => {
  const { chat, message_id } = flow.sent.message;
  const extra = { parse_mode: 'HTML', ...markup };
  try {
    if (flow.sent.media) {
      await flow.telegram.editMessageCaption(chat.id, message_id, undefined, body, extra);
    } else {
      await flow.telegram.editMessageText(chat.id, message_id, undefined, body, extra);
    }
  } catch (error) {
    console.error('[pair] edit failed:', error.message);
  }
};

const finish = (flow) => {
  if (flow.done) return false;
  flow.done = true;
  clearTimeout(flow.timer);
  if (flows.get(flow.id) === flow) flows.delete(flow.id);
  return true;
};

// ends an unfinished flow: removes the half-made session and shows the retry button
const expire = async (flow, body = text.timeout()) => {
  if (!finish(flow)) return;
  await wa.disconnect(flow.id);
  sessions.remove(flow.id);
  await flow.shown;
  await edit(flow, body, keyboard(retryButton(flow.tg, flow.number)));
};

const succeed = async (flow) => {
  if (!finish(flow)) return;
  flow.connected = true;
  await flow.shown; // never let the code message overwrite this one
  await edit(flow, text.connected(flow.number), keyboard(channelButton()));
};

const onTimeout = (flow) => {
  if (wa.isLinking(flow.id)) {
    // the phone is mid-login (code accepted, WhatsApp is finishing the handshake) — never cut this off early
    flow.timer = setTimeout(() => onTimeout(flow), GRACE_MS);
    return;
  }
  expire(flow);
};

const run = async (ctx, number) => {
  // session id = the WhatsApp number itself, so ONE telegram user can pair MANY
  // numbers (each number is its own session). The telegram user id is kept
  // separately only so the retry button knows who may press it.
  const id = number;
  const tg = String(ctx.from.id);

  if (wa.isConnected(id)) {
    return post(ctx, 'Your session is already connected.', keyboard(channelButton()));
  }

  const previous = flows.get(id);
  const flow = { id, tg, number, telegram: ctx.telegram, done: false, shown: Promise.resolve() };
  flows.set(id, flow);
  // a previous flow still sending its first message cleans up after itself below
  if (previous?.sent && finish(previous)) {
    await edit(previous, text.timeout(), keyboard(retryButton(previous.tg, previous.number)));
  }

  await wa.disconnect(id);
  sessions.remove(id);

  flow.sent = await post(ctx, text.loading(), keyboard(channelButton()));
  if (flows.get(id) !== flow) {
    // replaced or cancelled while the first message was being sent
    flow.done = true;
    return edit(flow, text.timeout(), keyboard(retryButton(tg, number)));
  }

  const sentAt = Date.now();
  flow.timer = setTimeout(() => expire(flow, text.failed()), CODE_WAIT_MS);

  wa.connect(id, {
    number,
    onCode: (raw, requestedAt = Date.now()) => {
      flow.shown = (async () => {
        await sleep(Math.max(0, LOADING_MS - (Date.now() - sentAt)));
        if (flow.done) return;
        clearTimeout(flow.timer);
        // the real clock on this code started at requestedAt, not now — show the TRUE remaining time, and if it is
        // already mostly gone (a slow server / slow network ate it) just ask WhatsApp for a brand new code instead
        // of showing one that is about to die anyway.
        const left = CODE_TTL_MS - (Date.now() - requestedAt);
        if (left < MIN_SHOW_MS) { flow.timer = setTimeout(() => onTimeout(flow), 1); return; }
        const code = raw.match(/.{1,4}/g).join('-');
        await edit(flow, text.ready(ctx.from, number, code), keyboard(copyButton(code), channelButton()));
        if (!flow.done) flow.timer = setTimeout(() => onTimeout(flow), left);
      })();
    },
    onOpen: () => succeed(flow),
    onLoggedOut: () => {
      if (!flow.connected) return expire(flow, text.failed());
      post(ctx, 'Session logged out.').catch(() => {});
    },
    onError: (error) => {
      console.error('[pair]', error.message);
      expire(flow, text.failed());
    }
  }).catch((error) => {
    console.error('[pair]', error.message);
    expire(flow, text.failed());
  });
};

// stops a running flow (used by /logout and /restart)
const cancel = async (userId) => {
  const flow = flows.get(String(userId));
  if (!flow) return false;
  if (!flow.sent) {
    flows.delete(flow.id);
    return true;
  }
  await expire(flow);
  return true;
};

const register = (bot) => {
  // matches /pair 880..., /pair880..., /pair+880..., /pair01..., /pair@BotName 01...
  bot.hears(/^\/pair(?:@(\w+))?(?![a-z_])([\s\S]*)$/i, (ctx) => {
    const target = ctx.match[1];
    if (target && target.toLowerCase() !== ctx.botInfo.username.toLowerCase()) return;
    const number = phone.normalize(ctx.match[2]);
    // not awaited: a slow pairing must not block other updates
    const job = number ? run(ctx, number) : post(ctx, text.usage(), keyboard(promptChannelButton()));
    job.catch((error) => console.error('[pair]', error.message));
  });

  bot.action(/^pair:(\d+):(\d+)$/, async (ctx) => {
    const [, owner, number] = ctx.match;
    if (String(ctx.from.id) !== owner) {
      return ctx.answerCbQuery('This button is not for you. Send /pair with your number.', { show_alert: true });
    }
    await ctx.answerCbQuery().catch(() => {});
    if (flows.has(number)) return;
    // remove the used button so it cannot be pressed twice
    ctx.editMessageReplyMarkup(undefined).catch(() => {});
    run(ctx, number).catch((error) => console.error('[pair]', error.message));
  });
};

module.exports = { register, cancel };
