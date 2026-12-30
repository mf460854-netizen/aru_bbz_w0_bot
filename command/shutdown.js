const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "shutdown",
  category: "system",
  description: "stop bot (owner)",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  await ctx.reply('🛑 ' + sc('shutting down...'));
  setTimeout(() => process.exit(0), 600);

  }
};
