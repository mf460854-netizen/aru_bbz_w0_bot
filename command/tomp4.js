// .tomp4 — convert a video / gif to a normal mp4 (send or reply to an audio / video)
const ff = require('../lib/ffmpeg');
const theme = require('../lib/theme');

module.exports = {
  name: 'tomp4',
  category: 'media',
  description: 'convert a video / gif to a normal mp4',
  run: async (ctx) => {
    const file = await ff.input(ctx);
    if (!file) return ctx.send({ text: theme.usageCard('ʀᴇᴘʟʏ ᴛᴏ ᴀɴ ᴀᴜᴅɪᴏ / ᴠɪᴅᴇᴏ ᴡɪᴛʜ ' + ctx.prefix + 'tomp4') });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }).catch(() => {});
    try {
      if (file.type !== 'video') return ctx.send({ text: theme.usageCard('ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴠɪᴅᴇᴏ / ɢɪғ ᴡɪᴛʜ ' + ctx.prefix + 'tomp4') });
      const out = await ff.convert(file, 'mp4', (i, o) => ['-i', i, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', o]);
      await ctx.sock.sendMessage(ctx.jid, { video: out, mimetype: 'video/mp4' }, { quoted: ctx.msg });
      ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    } catch (e) {
      console.error('[tomp4]', e.message);
      ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
      return ctx.send({ text: theme.box('💥 ᴄᴏɴᴠᴇʀsɪᴏɴ ғᴀɪʟᴇᴅ', [e.message, '', 'ғғᴍᴘᴇɢ ᴍᴀᴛʜᴀ ɢᴀʀᴀᴍ ᴋᴏʀᴇ ᴅɪʟᴏ 🥵']) });
    }
  }
};
