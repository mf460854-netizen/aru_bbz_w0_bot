const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "weather",
  category: "utility",
  description: "weather info",
  run: async (ctx) => {

  const city = (ctx.raw || '').trim();
  if (!city) return ctx.reply('💡 .weather Dhaka');
  try {
    const r = await fetch('https://wttr.in/' + encodeURIComponent(city) + '?format=4');
    const t = await r.text();
    return ctx.reply('🌦️ ' + t.trim());
  } catch (_) { return ctx.reply('⚠️ ' + sc('weather unavailable')); }

  }
};
