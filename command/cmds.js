// .cmds — all commands by category.  .cmds <category> lists the commands inside.
const loader = require('../lib/loader');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
module.exports = {
  name: 'cmds',
  alias: ['categories', 'category', 'cats'],
  category: 'system',
  description: 'list command categories / commands of one category',
  run: async (ctx) => {
    const all = loader.all(); const by = {};
    for (const c of all) (by[c.category || 'other'] = by[c.category || 'other'] || []).push(c);
    const q = ctx.raw.trim().toLowerCase();
    if (q && by[q]) {
      const names = by[q].map((c) => ctx.prefix + c.name).sort();
      const parts = []; let cur = '';
      for (const n of names) { if ((cur + n).length > 3000) { parts.push(cur); cur = ''; } cur += n + '  '; }
      if (cur) parts.push(cur);
      for (const [i, p] of parts.entries()) await ctx.send({ text: theme.RAW + (i === 0 ? `📂 *${sc(q)}* (${names.length})\n\n` : '') + p.trim() });
      return;
    }
    const rows = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `📂 ${sc(k)} — ${v.length}  ➜ ${ctx.prefix}cmds ${k}`);
    return ctx.send({ text: theme.box('🗂️ ' + sc('categories') + ` (${all.length})`, rows) });
  }
};
