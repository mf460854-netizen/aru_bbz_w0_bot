// .bass — bass boost an audio (.bass 5 = level 1-20) (send or reply to an audio / video)
const ff = require('../lib/ffmpeg');
const theme = require('../lib/theme');

module.exports = {
  name: 'bass',
  category: 'media',
  description: 'bass boost an audio (.bass 5 = level 1-20)',
  run: async (ctx) => {
    const file = await ff.input(ctx);
    if (!file) return ctx.send({ text: theme.usageCard('ʀᴇᴘʟʏ ᴛᴏ ᴀɴ ᴀᴜᴅɪᴏ / ᴠɪᴅᴇᴏ ᴡɪᴛʜ ' + ctx.prefix + 'bass 10') });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }).catch(() => {});
    try {
      const level = Math.min(20, Math.max(1, Number(ctx.args[0]) || 10));
      const out = await ff.convert(file, 'mp3', (i, o) => ['-i', i, '-vn', '-af', 'bass=g=' + level, '-acodec', 'libmp3lame', '-b:a', '128k', o]);
      await ctx.sock.sendMessage(ctx.jid, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: ctx.msg });
      ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    } catch (e) {
      console.error('[bass]', e.message);
      ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
      return ctx.send({ text: theme.box('💥 ᴄᴏɴᴠᴇʀsɪᴏɴ ғᴀɪʟᴇᴅ', [e.message, '', 'ғғᴍᴘᴇɢ ᴍᴀᴛʜᴀ ɢᴀʀᴀᴍ ᴋᴏʀᴇ ᴅɪʟᴏ 🥵']) });
    }
  }
};
