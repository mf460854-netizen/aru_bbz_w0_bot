const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "ship",
  category: "fun",
  description: "ship two people",
  run: async (ctx) => {

  const t = require('../lib/texts');
  const m = perm.mentions(ctx);
  const a = ctx.args[0] || (m[0] ? '@' + num(m[0]) : sc('you'));
  const b = ctx.args[1] || (m[1] ? '@' + num(m[1]) : (m[0] ? '???' : sc('crush')));
  return ctx.reply('💕 ' + a + ' × ' + b + '\n' + t.pick(t.SHIP));

  }
};
