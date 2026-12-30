// auto-added: .see — AI looks at a picture  — reply to a photo:  .see <question>
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'see',
  alias: ['vision','describeimage','lookat'],
  category: 'ai',
  description: 'AI looks at a picture  — reply to a photo:  .see <question>',
  run: async (ctx) => {
    try {
  const media = require('../lib/media'); const vision = require('../lib/vision');
  let f = await media.fromMessage(ctx.msg.message);
  if (!f || f.type !== 'image') f = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!f || f.type !== 'image') return ctx.reply(theme.usageCard(sc('reply to a photo') + ' ➜ ' + ctx.prefix + 'see what is this?'));
  ctx.sock.sendMessage(ctx.jid, { react: { text: '👀', key: ctx.msg.key } }).catch(() => {});
  try {
    const text = await vision.describe(f.buffer, f.mimetype || 'image/jpeg', ctx.raw.trim());
    return ctx.send({ text: theme.box('👁️ ' + sc('i see'), [text.slice(0, 1500)]) });
  } catch (e) { return ctx.reply('❌ ' + sc('could not read the picture') + ': ' + String(e.message).slice(0, 80) + '\n💡 ' + sc('add GEMINI_API_KEY in .env for reliable image answers')); }
    } catch (e) {
      console.error('[see]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
