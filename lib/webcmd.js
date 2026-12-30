// Shared helper for every web-view command: send the page, or a plain card when the library has no web view.
const richhtml = require('./richhtml');
const theme = require('./theme');
const config = require('../config');
const custom = require('./custom');

const botName = (ctx) => { try { return custom.botName(ctx.sessionId) || config.botName; } catch (_) { return config.botName; } };
// page: html string | lines: fallback text lines
const reply = async (ctx, page, title, lines) => {
  try {
    if (await richhtml.supported(ctx.sock)) { await richhtml.send(ctx.sock, ctx.jid, typeof page === 'function' ? page() : page, ctx.msg); return true; }
  } catch (e) { console.error('[webview]', e.message); }
  await ctx.send({ text: theme.box(title, [...lines, '', '💡 web view is not supported by your WhatsApp library']) });
  return false;
};
module.exports = { reply, botName };
