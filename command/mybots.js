// auto-added: .mybots — list every paired number (owner)
const wapair = require('../lib/wapair');
const phone = require('../lib/phone');
const theme = require('../lib/theme');
const config = require('../config');
const { sc } = require('../lib/util');

module.exports = {
  name: 'mybots',
  alias: ['botlist','sessionlist'],
  category: 'owner',
  description: 'list every paired number (owner)',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const l = wapair.listAll();
  if (!l.length) return ctx.reply('ℹ️ ' + sc('no sessions'));
  return ctx.send({ text: theme.box('🤖 ' + sc('sessions') + ' (' + l.length + ')', [...l.map((s, i) => (i + 1) + '. ' + (s.online ? '🟢' : '🔴') + ' +' + s.id + (s.by && s.by !== s.id ? '  ← ' + s.by : '')), '', config.prefix + 'unpair <number>']) });
    } catch (e) {
      console.error('[mybots]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
