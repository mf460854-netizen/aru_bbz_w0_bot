const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "mode",
  category: "admin",
  description: "change bot mode (owner)",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  const sub = (ctx.args[0] || '').toLowerCase();
  if (sub === 'public') { require('../lib/custom').setMode('_global', 'public'); return ctx.reply('🌐 ' + sc('mode') + ': public'); }
  if (sub === 'private') { require('../lib/custom').setMode('_global', 'private'); return ctx.reply('🔒 ' + sc('mode') + ': private'); }
  return ctx.reply('💡 .mode public|private (' + sc('now') + ' ' + config.mode + ')');

  }
};
