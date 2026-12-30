const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "setwelcome",
  category: "greeting",
  description: "set welcome message",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const store = require('../lib/store');
  const g = store.group(ctx.sessionId, ctx.jid);
  g.greeting = g.greeting || { welcome: { on: false, msg: '' }, goodbye: { on: false, msg: '' } };
  const msg = (ctx.raw || '').trim();
  if (!msg) {
    return ctx.reply('💡 ' + ctx.prefix + 'setwelcome <message>\n\n@user  → new member\n@group → group name\n@count → member count\n\n' + 'ex: ' + ctx.prefix + 'setwelcome Welcome @user to @group! You are member #@count 🎉\n\n' + sc('bangla text becomes bold automatically'));
  }
  g.greeting.welcome.msg = msg;
  g.greeting.welcome.on = true;
  store.save(ctx.sessionId);
  return ctx.reply('✅ ' + sc('welcome message set') + ':\n' + msg);

  }
};
