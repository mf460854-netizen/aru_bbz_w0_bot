const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "tagrandom",
  category: "tag",
  description: "tag a random member",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const ids = (md.participants || []).map((p) => p.id);
  if (!ids.length) return ctx.reply('⚠️ ' + sc('no members'));
  const r = ids[Math.floor(Math.random() * ids.length)];
  return ctx.send({ text: '🎲 @' + num(r), mentions: [r] });

  }
};
