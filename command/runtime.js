const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "runtime",
  category: "system",
  description: "bot uptime",
  run: async (ctx) => {

  return ctx.reply('⏳ ' + sc('uptime') + ': ' + runtime());

  }
};
