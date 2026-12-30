const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "online",
  category: "member",
  description: "online info",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  return ctx.reply('🟢 ' + sc('online status is private; total members') + ': ' + (md.participants || []).length);

  }
};
