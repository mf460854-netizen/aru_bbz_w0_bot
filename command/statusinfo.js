const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "statusinfo",
  category: "status",
  description: "status info",
  run: async (ctx) => {

  const ids = status.all();
  return ctx.reply('📊 ' + sc('status info') + '\n📢 ' + sc('own statuses') + ': ' + ids.length);

  }
};
