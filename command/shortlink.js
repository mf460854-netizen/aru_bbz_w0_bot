const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "shortlink",
  category: "utility",
  description: "shorten a url",
  run: async (ctx) => {

  const url = (ctx.raw || '').trim();
  if (!url) return ctx.reply('💡 .shortlink https://example.com');
  try {
    const r = await fetch('https://is.gd/create.php?format=simple&url=' + encodeURIComponent(url));
    const t = await r.text();
    if (/^https:/.test(t)) return ctx.reply('🔗 ' + t);
    return ctx.reply('⚠️ ' + sc('could not shorten'));
  } catch (_) { return ctx.reply('⚠️ ' + sc('shortener unavailable')); }

  }
};
