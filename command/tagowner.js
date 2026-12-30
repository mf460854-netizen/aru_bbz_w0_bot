const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "tagowner",
  category: "tag",
  description: "tag the group owner",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const owner = (md.participants || []).find((p) => p.admin === 'superadmin');
  if (!owner) return ctx.reply('⚠️ ' + sc('no owner found'));
  return ctx.send({ text: '👑 @' + num(owner.id), mentions: [owner.id] });

  }
};
