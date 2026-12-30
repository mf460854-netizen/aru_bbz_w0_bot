const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "love",
  category: "fun",
  description: "love quote",
  run: async (ctx) => {

  const t = require('../lib/texts');
  return ctx.reply(t.pick(t.LOVE));

  }
};
