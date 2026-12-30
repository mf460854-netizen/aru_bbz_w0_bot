const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "tag",
  category: "tag",
  description: "tag someone",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  const m = perm.mentions(ctx);
  if (!m.length) return ctx.reply('💡 ' + sc('tag or reply to someone'));
  const msg = (ctx.raw || '').replace(/@\d+/g, '').trim() || sc('tagged');
  return ctx.send({ text: msg + ' ' + m.map((i) => '@' + num(i)).join(' '), mentions: m });

  }
};
