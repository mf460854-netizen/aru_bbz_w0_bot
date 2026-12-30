// .getpp [@tag | reply | number] — someone's profile picture (yours when nobody is given)
const theme = require('../lib/theme');
const { contextInfo, unwrap } = require('../lib/message');
const { num } = require('../lib/util');

module.exports = {
  name: 'getpp',
  alias: ['pp', 'dp', 'getdp', 'profilepic', 'avatar'],
  category: 'tools',
  description: "get someone's profile picture",
  run: async (ctx) => {
    const info = contextInfo(unwrap(ctx.msg.message)) || {};
    const fromArg = ctx.args.map((a) => a.replace(/\D/g, '')).find((d) => d.length >= 7);
    const target = (info.mentionedJid && info.mentionedJid[0]) || info.participant || (fromArg ? `${fromArg}@s.whatsapp.net` : ctx.sender);
    ctx.sock.sendMessage(ctx.jid, { react: { text: '🖼️', key: ctx.msg.key } }).catch(() => {});
    let url = null;
    try { url = await ctx.sock.profilePictureUrl(target, 'image'); } catch (_) { /* none / private */ }
    if (!url) {
      return ctx.send({ text: theme.box('🖼️ ɢᴇᴛᴘᴘ', [`ᴜsᴇʀ : @${num(target)}`, '', 'ᴅᴘ ᴘᴀɪʟᴀᴍ ɴᴀ! 😅', 'ʜᴏʏ ᴅᴘ ɴᴀɪ, ɴᴀ ʜᴏʏ ᴘʀɪᴠᴀᴄʏ ᴀᴄʜᴇ 🔒']), mentions: [target] });
    }
    return ctx.sock.sendMessage(ctx.jid, {
      image: { url },
      caption: theme.box('🖼️ ᴘʀᴏғɪʟᴇ ᴘɪᴄ', [`ᴜsᴇʀ : @${num(target)}`, `ɴᴜᴍʙᴇʀ : +${num(target)}`, '', 'ᴋᴀᴋᴀsʜɪ ᴇᴛᴀ ᴄʜᴜʀɪ ᴋᴏʀᴇ ᴀɴʟᴏ! 🥷']),
      mentions: [target]
    }, { quoted: ctx.msg });
  }
};
