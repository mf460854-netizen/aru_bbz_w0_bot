// auto-added: .chatreset — clear the AI conversation memory
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'chatreset',
  alias: ['forgetme','newchat'],
  category: 'ai',
  description: 'clear the AI conversation memory',
  run: async (ctx) => {
    try {
  mem.reset(key(ctx)); return ctx.reply('🧹 ' + sc('i forgot our conversation — fresh start'));
    } catch (e) {
      console.error('[chatreset]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
