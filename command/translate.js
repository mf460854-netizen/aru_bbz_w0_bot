const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "translate",
  category: "utility",
  description: "translate text",
  run: async (ctx) => {

  const { extractText } = require('../lib/message');
  let text = (ctx.raw || '').trim();
  let lang = 'auto';
  const m = text.match(/^(auto|bn|en|hi|ar|es|fr|de|ur)\s+/i);
  if (m) { lang = m[1].toLowerCase(); text = text.slice(m[0].length); }
  if (!text) {
    const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo && ctx.msg.message.extendedTextMessage.contextInfo.quotedMessage;
    if (q) text = extractText(q);
  }
  if (!text) return ctx.reply('💡 .translate <text>  (' + sc('or reply to a message') + ')');
  try {
    const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + lang + '&dt=t&q=' + encodeURIComponent(text));
    const j = await r.json();
    const out = (j[0] || []).map((x) => x[0]).join('');
    return ctx.reply('🌐 ' + out);
  } catch (_) { return ctx.reply('⚠️ ' + sc('translate failed')); }

  }
};
