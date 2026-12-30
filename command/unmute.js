const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "unmute",
  category: "moderation",
  description: "unmute the group",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement'); return ctx.reply('🔊 ' + sc('group unmuted')); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
