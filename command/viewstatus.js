const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "viewstatus",
  category: "status",
  description: "view own statuses",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  const ids = status.all();
  if (!ids.length) return ctx.reply('ℹ️ ' + sc('no own statuses'));
  return ctx.reply('👁️ ' + sc('your statuses') + ' (' + ids.length + ')');

  }
};
