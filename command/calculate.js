const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "calculate",
  category: "utility",
  description: "math calculator",
  run: async (ctx) => {

  const expr = (ctx.raw || '').trim();
  if (!expr) return ctx.reply('💡 .calculate 2+2*5');
  if (!/^[0-9+\-*/().%\s]+$/.test(expr)) return ctx.reply('⚠️ ' + sc('only numbers and + - * / % ( ) allowed'));
  try {
    const r = Function('return (' + expr + ')')();
    return ctx.reply('🧮 ' + expr + ' = ' + r);
  } catch (_) { return ctx.reply('⚠️ ' + sc('invalid expression')); }

  }
};
