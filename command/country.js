// auto-added: .country — country information
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'country',
  alias: [],
  category: 'info',
  description: 'country information',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim(); if (!q) return need(ctx, '<country>');
  const c = (await get('https://restcountries.com/v3.1/name/' + encodeURIComponent(q) + '?fullText=false'))[0];
  const cur = Object.values(c.currencies || {}).map((x) => x.name + ' (' + x.symbol + ')').join(', ');
  return ctx.sock.sendMessage(ctx.jid, { image: { url: c.flags.png }, caption: theme.box(c.flag + ' ' + sc(c.name.common), ['🏛️ ' + sc('capital') + ' : ' + (c.capital || ['—'])[0], '🌍 ' + sc('region') + ' : ' + c.region, '👥 ' + sc('population') + ' : ' + c.population.toLocaleString(), '💰 ' + sc('currency') + ' : ' + cur, '🗣️ ' + sc('languages') + ' : ' + Object.values(c.languages || {}).join(', ')]) }, { quoted: ctx.msg });
    } catch (e) {
      console.error('[country]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
