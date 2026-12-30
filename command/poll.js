const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "poll",
  category: "utility",
  description: "create a poll",
  run: async (ctx) => {

  const parts = (ctx.raw || '').split('|').map((s) => s.trim()).filter(Boolean);
  if (parts.length < 3) return ctx.reply('💡 .poll question | opt1 | opt2');
  const name = parts[0];
  const opts = parts.slice(1);
  return ctx.send({ poll: { name, values: opts, selectableCount: 1 } });

  }
};
