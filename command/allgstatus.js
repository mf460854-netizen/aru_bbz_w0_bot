const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "allgstatus",
  category: "status",
  description: "all own statuses",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  const ids = status.all();
  if (!ids.length) return ctx.reply('ℹ️ ' + sc('no own statuses'));
  return ctx.reply('📢 ' + sc('own statuses') + ' (' + ids.length + '):\n' + ids.slice(0, 15).map((id, i) => (i + 1) + '. ' + id).join('\n'));

  }
};
