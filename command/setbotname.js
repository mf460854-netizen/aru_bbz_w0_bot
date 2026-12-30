const perm = require('../lib/perm');
const custom = require('../lib/custom');

// .setbotname — asks for the name (or in one line: .setbotname My Bot)
module.exports = {
  name: 'setbotname',
  category: 'system',
  description: 'set your own bot name',
  run: async (ctx) => {
    if (!perm.master(ctx)) return;

    const name = ctx.text.slice(0, 30);
    if (name) {
      custom.setBotName(ctx.sessionId, name);
      return ctx.reply(custom.texts.doneName(name));
    }

    custom.ask(ctx, 'name');
    return ctx.reply(custom.texts.askName());
  }
};
