// auto-added: .unpair — disconnect a paired number  .unpair <number>
const wapair = require('../lib/wapair');
const phone = require('../lib/phone');
const theme = require('../lib/theme');
const config = require('../config');
const { sc } = require('../lib/util');

module.exports = {
  name: 'unpair',
  alias: ['delsession','disconnectbot'],
  category: 'system',
  description: 'disconnect a paired number  .unpair <number>',
  run: async (ctx) => {
    try {
  const number = phone.normalize(ctx.raw.trim());
  if (!number) return ctx.reply(theme.usageCard(ctx.prefix + 'unpair <number>'));
  if (!wapair.can(ctx, number)) return ctx.reply('⛔ ' + sc('you can only disconnect your own number'));
  if (!require('../lib/sessions').list().includes(number)) return ctx.reply('ℹ️ ' + sc('that number is not connected here'));
  await wapair.unpair(number);
  return ctx.send({ text: theme.box('🔌 ' + sc('disconnected'), ['📱 +' + number, sc('the session was removed')]) });
    } catch (e) {
      console.error('[unpair]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
