// auto-added: .mybotdp — premium: change YOUR connected bot profile picture — reply to a photo
const perm = require('../lib/perm');
const premium = require('../lib/premium');
const theme = require('../lib/theme');
const media = require('../lib/media');
const { sc, num } = require('../lib/util');
const selfJid = (sock) => num(sock.user.id) + '@s.whatsapp.net';
const gate = (ctx) => ctx.isOwner || premium.isUser(num(ctx.sender));

module.exports = {
  name: 'mybotdp',
  alias: ['setbotdp','ownbotdp'],
  category: 'premium',
  description: 'premium: change YOUR connected bot profile picture — reply to a photo',
  run: async (ctx) => {
    try {
  if (!gate(ctx)) return ctx.reply(theme.box('💎 ' + sc('premium feature'), [sc('only a premium number can change its own bot photo'), '', ctx.prefix + 'buy2']));
  let f = await media.fromMessage(ctx.msg.message); if (!f || f.type !== 'image') f = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!f || f.type !== 'image') return ctx.reply(theme.usageCard(sc('reply to a photo') + ' ➜ ' + ctx.prefix + 'mybotdp'));
  try { await ctx.sock.updateProfilePicture(selfJid(ctx.sock), f.buffer); return ctx.reply('✅ ' + sc('profile picture updated')); }
  catch (e) { return ctx.reply('❌ ' + sc('could not update the picture') + ': ' + String(e.message).slice(0, 100)); }
    } catch (e) {
      console.error('[mybotdp]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
