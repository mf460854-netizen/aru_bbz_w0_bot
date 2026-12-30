const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "toimg",
  category: "media",
  description: "sticker to image",
  run: async (ctx) => {

  const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!dl || dl.type !== 'sticker') return ctx.reply('💡 ' + sc('reply to a sticker to convert it to an image'));
  try { const sharp = require('sharp'); const png = await sharp(dl.buffer).png().toBuffer(); return ctx.send({ image: png }); }
  catch (e) { console.error('[toimg]', e.message); return ctx.reply('⚠️ ' + sc('could not convert (sharp needed)')); }

  }
};
