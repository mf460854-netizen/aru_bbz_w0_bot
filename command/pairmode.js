// auto-added: .pairmode — who may pair numbers  .pairmode public|owner|off
const wapair = require('../lib/wapair');
const phone = require('../lib/phone');
const theme = require('../lib/theme');
const config = require('../config');
const { sc } = require('../lib/util');

module.exports = {
  name: 'pairmode',
  alias: ['pairaccess'],
  category: 'owner',
  description: 'who may pair numbers  .pairmode public|owner|off',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const m = (ctx.args[0] || '').toLowerCase();
  if (!['public', 'owner', 'off'].includes(m)) return ctx.send({ text: theme.box('🔗 ' + sc('pair mode'), [sc('now') + ': ' + wapair.mode(), '', config.prefix + 'pairmode public  ' + sc('everyone'), config.prefix + 'pairmode owner  ' + sc('owners only'), config.prefix + 'pairmode off     ' + sc('disabled')]) });
  wapair.setMode(m);
  return ctx.reply('✅ ' + sc('pair mode') + ' : ' + m);
    } catch (e) {
      console.error('[pairmode]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
