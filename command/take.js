const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "take",
  category: "media",
  description: "steal a sticker/image",
  run: async (ctx) => {

  const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!dl) return ctx.reply('💡 ' + sc('reply to a sticker or image to take it'));
  if (dl.type === 'sticker') return ctx.send({ sticker: dl.buffer });
  if (dl.type === 'image') return ctx.send({ image: dl.buffer, caption: (ctx.raw || '') });
  return ctx.reply('⚠️ ' + sc('only sticker/image can be taken'));

  }
};
