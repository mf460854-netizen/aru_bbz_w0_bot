// auto-added: .pair — connect a WhatsApp number to the bot (private chat)  .pair <number>
const wapair = require('../lib/wapair');
const phone = require('../lib/phone');
const theme = require('../lib/theme');
const config = require('../config');
const { sc } = require('../lib/util');

module.exports = {
  name: 'pair',
  alias: ['getcode','paircode','connectbot'],
  category: 'system',
  description: 'connect a WhatsApp number to the bot (private chat)  .pair <number>',
  run: async (ctx) => {
    try {
  return require('../lib/wapairui').handle(ctx, false);
    } catch (e) {
      console.error('[pair]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
