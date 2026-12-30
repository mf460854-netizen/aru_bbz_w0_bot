const { sc } = require('../lib/util');
const media = require('../lib/media');
const branded = require('../lib/sticker');

module.exports = {
  name: 'sticker',
  category: 'media',
  description: 'image/video to branded sticker',
  run: async (ctx) => {
    const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (!dl) return ctx.reply('💡 ' + sc('reply to an image or video to make a sticker'));
    try {
      const webp = await branded.make(ctx, dl);
      if (!webp) return ctx.reply('⚠️ ' + sc('only image/video can become a sticker'));
      return ctx.send({ sticker: webp, packname: branded.packName(), author: branded.author() });
    } catch (e) {
      console.error('[sticker]', e.message);
      return ctx.reply('⚠️ ' + sc('could not make sticker (sharp/ffmpeg needed for video)'));
    }
  }
};
