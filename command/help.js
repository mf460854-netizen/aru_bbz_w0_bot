const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "help",
  category: "system",
  description: "show help",
  run: async (ctx) => {

  return ctx.reply('💡 ' + sc('type') + ' ' + config.prefix + 'menu ' + sc('to see all commands.'));

  }
};
