// .tiktok <link> — tiktok downloader (many public APIs raced, first real file wins)
const social = require('../lib/social');
const theme = require('../lib/theme');
const { num } = require('../lib/util');

module.exports = {
  name: 'tiktok',
  alias: ['tt', 'ttdl', 'tikdl', 'tiktokdl'],
  category: 'downloader',
  description: 'tiktok downloader',
  run: async (ctx) => {
    const url = (ctx.args.find((a) => /^https?:\/\//i.test(a)) || '').trim();
    if (!url) return ctx.send({ text: theme.usageCard(`${ctx.prefix}tiktok <tiktok ʟɪɴᴋ>`) });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '⏳', key: ctx.msg.key } }).catch(() => {});
    try {
      const { media, title } = await social.download('tiktok', url);
      const caption = theme.box('🎵 ᴛɪᴋᴛᴏᴋ', [`ᴜsᴇʀ : @${num(ctx.sender)}`, ...(title ? [`ᴛɪᴛʟᴇ : ${String(title).slice(0, 80)}`] : []), '', 'ᴇɴᴊᴏʏ ʀᴇ ʙʜᴀɪ! 🍿']);
      for (const [i, m] of media.entries()) {
        const body = i === 0 ? { caption, mentions: [ctx.sender] } : {};
        await ctx.sock.sendMessage(ctx.jid, m.kind === 'image' ? { image: m.buffer, ...body } : { video: m.buffer, mimetype: 'video/mp4', ...body }, { quoted: ctx.msg });
      }
      ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    } catch (e) {
      console.error('[tiktok]', e.message);
      ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
      return ctx.send({ text: theme.box('💥 ᴅᴏᴡɴʟᴏᴀᴅ ғᴀɪʟᴇᴅ', ['ʟɪɴᴋ ᴘʀɪᴠᴀᴛᴇ ʙᴀ ᴅᴇʟᴇᴛᴇᴅ ʜᴏʏᴛᴏ 😵', 'ɴᴀ ʜᴏʟᴇ sᴀʀᴠᴇʀ ʙᴜsʏ — ᴀʙᴀʀ ᴛʀʏ ᴋᴏʀᴏ!']) });
    }
  }
};
