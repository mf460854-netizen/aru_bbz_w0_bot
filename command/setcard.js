const perm = require('../lib/perm');
const custom = require('../lib/custom');

// .setcard — asks for the card number, then the card name
// (or in one line: .setcard 8801XXXXXXXXX My Name)
module.exports = {
  name: 'setcard',
  category: 'system',
  description: 'set your own reply card (number + name)',
  run: async (ctx) => {
    if (!perm.master(ctx)) return;

    if (ctx.args.length >= 2) {
      const number = custom.validNumber(ctx.args[0]);
      if (!number) return ctx.reply(custom.texts.badNumber());
      const name = ctx.args.slice(1).join(' ').slice(0, 30);
      custom.setCard(ctx.sessionId, number, name);
      return ctx.reply(custom.texts.doneCard(number, name));
    }

    custom.ask(ctx, 'card', 'number');
    return ctx.reply(custom.texts.askNumber());
  }
};
