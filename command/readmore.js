const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "readmore",
  category: "utility",
  description: "read more text",
  run: async (ctx) => {

  const text = (ctx.raw || '').trim();
  if (!text) return ctx.reply('💡 .readmore visible | hidden text');
  const parts = text.split('|');
  const visible = (parts[0] || '').trim();
  const hidden = (parts.slice(1).join('|') || '').trim();
  return ctx.send({ text: visible + '\n' + '\n'.repeat(300) + hidden });

  }
};
