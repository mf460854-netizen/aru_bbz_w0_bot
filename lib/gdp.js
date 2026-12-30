// Send a group-tag card together with the GROUP's profile picture.
// Short card -> picture + card as caption. Long card (big group) -> picture with a short header, then the full card.
const theme = require('./theme');

const sendWithDp = async (ctx, { text, mentions, header }) => {
  let url = null;
  try { url = await ctx.sock.profilePictureUrl(ctx.jid, 'image'); } catch (_) { /* group has no picture */ }
  if (url) {
    try {
      // Keep captions comfortably below WhatsApp's media-caption limit. The
      // complete long card is always sent separately, never truncated.
      if (text.length <= 850) {
        return await ctx.sock.sendMessage(ctx.jid, { image: { url }, caption: text, mentions }, { quoted: ctx.msg });
      }
      await ctx.sock.sendMessage(ctx.jid, { image: { url }, caption: header || '👥 Group information', mentions }, { quoted: ctx.msg });
      return await ctx.send({ text, mentions });
    } catch (_) { /* picture refused -> plain card */ }
  }
  return ctx.send({ text, mentions });
};

module.exports = { sendWithDp, theme };
