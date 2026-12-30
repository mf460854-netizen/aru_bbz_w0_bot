// .volume — change the volume of an audio / video (.volume 2 = double) (send or reply to an audio / video)
const ff = require('../lib/ffmpeg');
const theme = require('../lib/theme');

module.exports = {
  name: 'volume',
  category: 'media',
  description: 'change the volume of an audio / video (.volume 2 = double)',
  run: async (ctx) => {
    const file = await ff.input(ctx);
    if (!file) return ctx.send({ text: theme.usageCard('ʀᴇᴘʟʏ ᴛᴏ ᴀɴ ᴀᴜᴅɪᴏ / ᴠɪᴅᴇᴏ ᴡɪᴛʜ ' + ctx.prefix + 'volume 2') });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }).catch(() => {});
    try {
      const mult = Math.min(10, Math.max(0.1, Number(ctx.args[0]) || 2));
      if (file.type === 'video') {
        const outV = await ff.convert(file, 'mp4', (i, o) => ['-i', i, '-af', 'volume=' + mult, '-c:v', 'copy', '-c:a', 'aac', o]);
        await ctx.sock.sendMessage(ctx.jid, { video: outV, mimetype: 'video/mp4' }, { quoted: ctx.msg });
      } else {
        const out = await ff.convert(file, 'mp3', (i, o) => ['-i', i, '-af', 'volume=' + mult, '-acodec', 'libmp3lame', '-b:a', '128k', o]);
        await ctx.sock.sendMessage(ctx.jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: ctx.msg });
      }
      ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    } catch (e) {
      console.error('[volume]', e.message);
      ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
      return ctx.send({ text: theme.box('💥 ᴄᴏɴᴠᴇʀsɪᴏɴ ғᴀɪʟᴇᴅ', [e.message, '', 'ғғᴍᴘᴇɢ ᴍᴀᴛʜᴀ ɢᴀʀᴀᴍ ᴋᴏʀᴇ ᴅɪʟᴏ 🥵']) });
    }
  }
};
