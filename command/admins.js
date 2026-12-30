const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "admins",
  category: "member",
  description: "list admins",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const ads = (md.participants || []).filter((p) => p.admin);
  const lines = ['👑 ' + sc('admins') + ' (' + ads.length + ')'];
  ads.forEach((p, i) => lines.push((i + 1) + '. @' + num(p.id) + ' [' + p.admin + ']'));
  return ctx.send({ text: lines.join('\n'), mentions: ads.map((p) => p.id) });

  }
};
