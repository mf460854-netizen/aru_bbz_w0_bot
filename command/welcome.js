const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "welcome",
  category: "greeting",
  description: "welcome message",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const store = require('../lib/store');
  const g = store.group(ctx.sessionId, ctx.jid);
  g.greeting = g.greeting || { welcome: { on: false, msg: '' }, goodbye: { on: false, msg: '' } };
  const sub = (ctx.args[0] || '').toLowerCase();
  if (sub === 'on') { g.greeting.welcome.on = true; store.save(ctx.sessionId); return ctx.reply('✅ ' + sc('welcome') + ' ' + sc('enabled')); }
  if (sub === 'off') { g.greeting.welcome.on = false; store.save(ctx.sessionId); return ctx.reply('❌ ' + sc('welcome') + ' ' + sc('disabled')); }
  return ctx.reply('💡 .welcome on|off (' + sc('currently') + ' ' + (g.greeting.welcome.on ? 'on' : 'off') + ')');

  }
};
