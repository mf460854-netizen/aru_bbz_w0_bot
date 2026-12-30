const media = require('../lib/media');
const branded = require('../lib/sticker');
const { sc } = require('../lib/util');

module.exports = {
  name: 'rejectsticker',
  alias: ['stickerreject', 'rs'],
  category: 'media',
  description: 'turn replied image/video into a branded reject sticker',
  run: async (ctx) => {
    const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (!dl) return ctx.reply('💡 ' + sc('reply to an image or video, then use rejectsticker'));
    try {
      const ok = await branded.send(ctx, dl);
      if (!ok) return ctx.reply('⚠️ ' + sc('only image/video can become a sticker'));
    } catch (e) {
      console.error('[rejectsticker]', e.message);
      return ctx.reply('⚠️ ' + sc('could not make reject sticker'));
    }
  }
};
