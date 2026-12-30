// auto-added: .mybotname — premium: rename YOUR connected bot (this number only)  .mybotname <name>
const perm = require('../lib/perm');
const premium = require('../lib/premium');
const theme = require('../lib/theme');
const media = require('../lib/media');
const { sc, num } = require('../lib/util');
const selfJid = (sock) => num(sock.user.id) + '@s.whatsapp.net';
const gate = (ctx) => ctx.isOwner || premium.isUser(num(ctx.sender));

module.exports = {
  name: 'mybotname',
  alias: ['ownbotname'],
  category: 'premium',
  description: 'premium: rename YOUR connected bot (this number only)  .mybotname <name>',
  run: async (ctx) => {
    try {
  if (!gate(ctx)) return ctx.reply(theme.box('💎 ' + sc('premium feature'), [sc('only a premium number can rename its own bot'), '', ctx.prefix + 'buy2']));
  const sc2 = require('../lib/sessioncustom');
  const name = ctx.raw.trim();
  if (!name) { const cur = sc2.name(ctx.sessionId); return ctx.send({ text: theme.box('🏷️ ' + sc('your bot name'), [cur || sc('not set (using the shared name)'), '', ctx.prefix + 'mybotname <name>', ctx.prefix + 'mybotname reset']) }); }
  if (name.toLowerCase() === 'reset') { sc2.setName(ctx.sessionId, ''); return ctx.reply('✅ ' + sc('reset to the shared bot name')); }
  sc2.setName(ctx.sessionId, name);
  return ctx.reply('✅ ' + sc('your bot is now called') + ' : ' + name);
    } catch (e) {
      console.error('[mybotname]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
