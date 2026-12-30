const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const custom = require('../lib/custom');
module.exports = {
  name: "list",
  category: "system",
  description: "list all commands",
  run: async (ctx) => {

  const { all } = require('../lib/loader');
  const byCat = {};
  for (const c of all()) { const k = c.category || '?'; (byCat[k] = byCat[k] || []).push(c.name); }
  const lines = ['*' + custom.botName(ctx.sessionId) + '* — ' + all().length + ' ' + sc('commands')];
  for (const cat of Object.keys(byCat).sort()) {
    lines.push('\n*' + cat.toUpperCase() + '*');
    lines.push(byCat[cat].sort().map((n) => config.prefix + n).join(', '));
  }
  return ctx.reply(lines.join('\n'));

  }
};
