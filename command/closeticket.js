// auto-added: .closeticket — close a ticket  .closeticket <id>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'closeticket',
  alias: ['tclose'],
  category: 'owner',
  description: 'close a ticket  .closeticket <id>',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const tk = require('../lib/tickets').close(ctx.args[0]);
  return ctx.reply(tk ? '✅ ' + sc('ticket closed') + ' #' + tk.id : '❌ ' + sc('ticket not found'));
    } catch (e) {
      console.error('[closeticket]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
