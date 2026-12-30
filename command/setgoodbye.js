const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "setgoodbye",
  category: "greeting",
  description: "set goodbye message",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const store = require('../lib/store');
  const g = store.group(ctx.sessionId, ctx.jid);
  g.greeting = g.greeting || { welcome: { on: false, msg: '' }, goodbye: { on: false, msg: '' } };
  const msg = (ctx.raw || '').trim();
  if (!msg) {
    return ctx.reply('💡 ' + ctx.prefix + 'setgoodbye <message>\n\n@user  → member who left\n@group → group name\n@count → member count\n\n' + 'ex: ' + ctx.prefix + 'setgoodbye Goodbye @user, @group now has @count members\n\n' + sc('bangla text becomes bold automatically'));
  }
  g.greeting.goodbye.msg = msg;
  g.greeting.goodbye.on = true;
  store.save(ctx.sessionId);
  return ctx.reply('✅ ' + sc('goodbye message set') + ':\n' + msg);

  }
};
