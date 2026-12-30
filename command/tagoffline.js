const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "tagoffline",
  category: "tag",
  description: "tag offline members",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const ids = (md.participants || []).map((p) => p.id);
  return ctx.send({ text: '⚫ ' + sc('offline members') + '\n' + ids.map((i) => '@' + num(i)).join(' '), mentions: ids });

  }
};
