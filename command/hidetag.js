const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "hidetag",
  category: "tag",
  description: "hidden tag everyone",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const ids = (md.participants || []).map((p) => p.id);
  const msg = (ctx.raw || '').trim() || sc('attention everyone');
  return ctx.send({ text: msg, mentions: ids });

  }
};
