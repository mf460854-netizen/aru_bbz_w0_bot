// .intro — the owner's introduction card: picture (or video) + text, plus an optional voice note.
// Default = Ariyan's intro with the Kakashi picture. Change it with .setintro (text / photo / video / voice note).
const custom = require('../lib/custom');
const theme = require('../lib/theme');

module.exports = {
  name: 'intro',
  alias: ['myintro', 'introduction'],
  category: 'info',
  description: 'show the owner intro (picture / video / voice + text)',
  run: async (ctx) => {
    const caption = custom.introText();
    const video = custom.introMedia('video');
    const image = custom.introMedia('image');
    const audio = custom.introMedia('audio');
    const opts = { quoted: ctx.msg };
    try {
      if (video) await ctx.sock.sendMessage(ctx.jid, { video, mimetype: 'video/mp4', caption }, opts);
      else if (image) await ctx.sock.sendMessage(ctx.jid, { image, caption }, opts);
      else await ctx.sock.sendMessage(ctx.jid, { text: theme.RAW + caption }, opts);
      if (audio) await ctx.sock.sendMessage(ctx.jid, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, opts);
    } catch (e) {
      console.error('[intro]', e.message);
      await ctx.sock.sendMessage(ctx.jid, { text: theme.RAW + caption }, opts); // media refused -> the text still arrives
    }
  }
};
