const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "goodbye",
  category: "greeting",
  description: "goodbye message",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const store = require('../lib/store');
  const g = store.group(ctx.sessionId, ctx.jid);
  g.greeting = g.greeting || { welcome: { on: false, msg: '' }, goodbye: { on: false, msg: '' } };
  const sub = (ctx.args[0] || '').toLowerCase();
  if (sub === 'on') { g.greeting.goodbye.on = true; store.save(ctx.sessionId); return ctx.reply('✅ ' + sc('goodbye') + ' ' + sc('enabled')); }
  if (sub === 'off') { g.greeting.goodbye.on = false; store.save(ctx.sessionId); return ctx.reply('❌ ' + sc('goodbye') + ' ' + sc('disabled')); }
  return ctx.reply('💡 .goodbye on|off (' + sc('currently') + ' ' + (g.greeting.goodbye.on ? 'on' : 'off') + ')');

  }
};
