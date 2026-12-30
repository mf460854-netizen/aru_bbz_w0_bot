const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "info",
  category: "admin",
  description: "group info",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const md = await perm.metaOf(ctx); if (!md) return ctx.reply('⚠️ ' + sc('could not read group info'));
  const owner = (md.participants || []).find((p) => p.admin === 'superadmin');
  const lines = ['📋 ' + md.subject, '👥 ' + (md.participants || []).length + ' ' + sc('members'), '👑 ' + (owner ? '@' + num(owner.id) : sc('none')), '🆔 ' + md.id];
  if (md.creation) lines.push('📅 ' + new Date(md.creation * 1000).toDateString());
  if (md.desc) lines.push('📝 ' + md.desc);
  return ctx.send({ text: lines.join('\n'), mentions: owner ? [owner.id] : [] });

  }
};
