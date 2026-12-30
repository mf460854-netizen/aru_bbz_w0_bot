const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "inactive",
  category: "member",
  description: "inactive members",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const g = store.group(ctx.sessionId, ctx.jid);
  const act = g.activity || {};
  const inact = (md.participants || []).filter((p) => !act[num(p.id)]).slice(0, 30);
  if (!inact.length) return ctx.reply('✅ ' + sc('everyone is active'));
  const lines = ['💤 ' + sc('inactive members') + ' (' + inact.length + ')'];
  inact.forEach((p, i) => lines.push((i + 1) + '. @' + num(p.id)));
  return ctx.send({ text: lines.join('\n'), mentions: inact.map((p) => p.id) });

  }
};
