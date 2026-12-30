const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const custom = require('../lib/custom');
module.exports = {
  name: "system",
  category: "system",
  description: "system info",
  run: async (ctx) => {

  const mem = process.memoryUsage();
  return ctx.reply('⚙️ ' + custom.botName(ctx.sessionId) + '\n🟢 node ' + process.version + '\n📦 ' + process.platform + '\n⏳ ' + runtime() + '\n💾 ' + (mem.rss / 1048576).toFixed(1) + ' MB');

  }
};
