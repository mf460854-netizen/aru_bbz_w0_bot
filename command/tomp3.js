// .tomp3 — convert a video / voice to mp3 (send or reply to an audio / video)
const ff = require('../lib/ffmpeg');
const theme = require('../lib/theme');

module.exports = {
  name: 'tomp3',
  category: 'media',
  description: 'convert a video / voice to mp3',
  run: async (ctx) => {
    const file = await ff.input(ctx);
    if (!file) return ctx.send({ text: theme.usageCard('ʀᴇᴘʟʏ ᴛᴏ ᴀɴ ᴀᴜᴅɪᴏ / ᴠɪᴅᴇᴏ ᴡɪᴛʜ ' + ctx.prefix + 'tomp3') });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }).catch(() => {});
    try {
      const out = await ff.convert(file, 'mp3', (i, o) => ['-i', i, '-vn', '-acodec', 'libmp3lame', '-b:a', '128k', o]);
      await ctx.sock.sendMessage(ctx.jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: ctx.msg });
      ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    } catch (e) {
      console.error('[tomp3]', e.message);
      ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
      return ctx.send({ text: theme.box('💥 ᴄᴏɴᴠᴇʀsɪᴏɴ ғᴀɪʟᴇᴅ', [e.message, '', 'ғғᴍᴘᴇɢ ᴍᴀᴛʜᴀ ɢᴀʀᴀᴍ ᴋᴏʀᴇ ᴅɪʟᴏ 🥵']) });
    }
  }
};
