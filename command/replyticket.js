// auto-added: .replyticket — answer a ticket  .replyticket <id> <message>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'replyticket',
  alias: ['tanswer','treply'],
  category: 'owner',
  description: 'answer a ticket  .replyticket <id> <message>',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const id = parseInt(ctx.args[0], 10); const text = ctx.args.slice(1).join(' ').trim();
  if (!id || !text) return ctx.reply(theme.usageCard(ctx.prefix + 'replyticket <id> <message>'));
  await require('../lib/tickets').answer(ctx.sock, id, text, num(ctx.sender));
  return ctx.reply('✅ ' + sc('reply sent to the member'));
    } catch (e) {
      console.error('[replyticket]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
