// auto-added: .automod — one-command protection pack (links, group links, bad words ...) in warn mode
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'automod',
  alias: ['automoderation','autoprotect'],
  category: 'protection',
  description: 'one-command protection pack (links, group links, bad words ...) in warn mode',
  run: async (ctx) => {
    try {
  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
  const store = require('../lib/store'); const { FEATURES } = require('../lib/anti');
  const PACK = ['antilink', 'antigroup', 'antibadword', 'antispam', 'antitagall'].filter((n) => FEATURES[n]);
  const g = store.group(ctx.sessionId, ctx.jid); const sub = (ctx.args[0] || 'status').toLowerCase();
  if (sub === 'on' || sub === 'off') { for (const n of PACK) { const c = (g.anti[n] = g.anti[n] || { mode: 'off', msgs: {} }); c.mode = sub === 'on' ? 'warn' : 'off'; } store.save(ctx.sessionId); }
  const rows = PACK.map((n) => ((g.anti[n] && g.anti[n].mode) !== 'off' && g.anti[n] ? '🟢 ' : '🔴 ') + n + ' — ' + (g.anti[n] ? g.anti[n].mode : 'off'));
  return ctx.send({ text: theme.box('🛡️ ' + sc('automod') + ' ' + (sub === 'on' ? '✅' : sub === 'off' ? '❌' : ''), [...rows, '', ctx.prefix + 'automod on | off', sc('warnings are counted by .warn and end in a kick')]) });
    } catch (e) {
      console.error('[automod]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
