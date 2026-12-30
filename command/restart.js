const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "restart",
  category: "system",
  description: "restart bot (owner)",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  await ctx.reply('♻️ ' + sc('restarting...'));
  setTimeout(() => process.exit(0), 600);

  }
};
