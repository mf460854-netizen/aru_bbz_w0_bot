const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "time",
  category: "utility",
  description: "current time",
  run: async (ctx) => {

  const d = new Date();
  return ctx.reply('⏰ ' + d.toLocaleTimeString('en-GB'));

  }
};
