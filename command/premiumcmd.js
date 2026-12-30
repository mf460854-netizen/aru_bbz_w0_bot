// auto-added: .premiumcmd — choose premium-only commands  .premiumcmd add|remove|list <commands>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'premiumcmd',
  alias: ['premcmd'],
  category: 'owner',
  description: 'choose premium-only commands  .premiumcmd add|remove|list <commands>',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const prem = require('../lib/premium'); const op = (ctx.args[0] || 'list').toLowerCase(); const names = ctx.args.slice(1).map((x) => x.replace(/^[^a-z0-9]+/i, '').toLowerCase()).filter(Boolean);
  if (['add', 'remove'].includes(op) && !names.length) return ctx.reply(theme.usageCard(ctx.prefix + 'premiumcmd add imagine aivoice ai'));
  const list = ['add', 'remove'].includes(op) ? prem.cmds(op, names) : prem.db().cmds;
  return ctx.send({ text: theme.box('💎 ' + sc('premium commands'), list.length ? list.map((x) => '• ' + ctx.prefix + x) : [sc('none yet — everything is free')]) });
    } catch (e) {
      console.error('[premiumcmd]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
