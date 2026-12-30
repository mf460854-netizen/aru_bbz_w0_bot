const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "members",
  category: "member",
  description: "list members",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const ps = md.participants || [];
  const lines = ['👥 ' + md.subject + ' (' + ps.length + ')'];
  ps.slice(0, 40).forEach((p, i) => lines.push((i + 1) + '. @' + num(p.id) + (p.admin ? ' [' + p.admin + ']' : '')));
  return ctx.send({ text: lines.join('\n'), mentions: ps.slice(0, 40).map((p) => p.id) });

  }
};
