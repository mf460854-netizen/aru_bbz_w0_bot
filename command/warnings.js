const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "warnings",
  category: "moderation",
  description: "show warnings",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.warns = g.warns || {}; g.warns.mod = g.warns.mod || {};
  const who = perm.target(ctx);
  if (who) { const c = g.warns.mod[num(who)] || 0; return ctx.send({ text: '⚠️ @' + num(who) + ' ' + sc('warnings') + ': ' + c + '/3', mentions: [who] }); }
  const entries = Object.entries(g.warns.mod).filter(([, c]) => c > 0);
  if (!entries.length) return ctx.reply('✅ ' + sc('no warnings'));
  const lines = entries.map(([n, c]) => '@' + n + ' ' + c + '/3');
  return ctx.send({ text: '⚠️ ' + sc('warnings') + ':\n' + lines.join('\n'), mentions: entries.map(([n]) => n + '@s.whatsapp.net') });

  }
};
