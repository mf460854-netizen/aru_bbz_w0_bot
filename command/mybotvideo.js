// auto-added: .mybotvideo — premium: your own intro video for .cv / .botinfo — reply to a video, or "reset"
const perm = require('../lib/perm');
const premium = require('../lib/premium');
const theme = require('../lib/theme');
const media = require('../lib/media');
const { sc, num } = require('../lib/util');
const selfJid = (sock) => num(sock.user.id) + '@s.whatsapp.net';
const gate = (ctx) => ctx.isOwner || premium.isUser(num(ctx.sender));

module.exports = {
  name: 'mybotvideo',
  alias: ['setbotvideo','ownbotvideo'],
  category: 'premium',
  description: 'premium: your own intro video for .cv / .botinfo — reply to a video, or "reset"',
  run: async (ctx) => {
    try {
  if (!gate(ctx)) return ctx.reply(theme.box('💎 ' + sc('premium feature'), [sc('only a premium number can set its own intro video'), '', ctx.prefix + 'buy2']));
  const sc2 = require('../lib/sessioncustom');
  if (ctx.raw.trim().toLowerCase() === 'reset') { sc2.clearVideo(ctx.sessionId); return ctx.reply('✅ ' + sc('back to the shared intro video')); }
  let f = await media.fromMessage(ctx.msg.message); if (!f || f.type !== 'video') f = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!f || f.type !== 'video') return ctx.reply(theme.usageCard(sc('reply to a video') + ' ➜ ' + ctx.prefix + 'mybotvideo\n' + ctx.prefix + 'mybotvideo reset'));
  sc2.setVideo(ctx.sessionId, f.buffer);
  return ctx.reply('✅ ' + sc('saved — ') + ctx.prefix + 'cv ' + sc('will show this video from now on (no auto voice-over on a custom video)'));
    } catch (e) {
      console.error('[mybotvideo]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
