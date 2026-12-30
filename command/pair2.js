// auto-added: .pair2 — same as .pair but with the premium web-view design
const wapair = require('../lib/wapair');
const phone = require('../lib/phone');
const theme = require('../lib/theme');
const config = require('../config');
const { sc } = require('../lib/util');

module.exports = {
  name: 'pair2',
  alias: ['webpair','pairweb'],
  category: 'system',
  description: 'same as .pair but with the premium web-view design',
  run: async (ctx) => {
    try {
  return require('../lib/wapairui').handle(ctx, true);
    } catch (e) {
      console.error('[pair2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
