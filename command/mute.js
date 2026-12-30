const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "mute",
  category: "moderation",
  description: "mute the group (admins only)",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement'); return ctx.reply('🔇 ' + sc('group muted (admins only)')); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
