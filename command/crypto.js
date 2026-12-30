// auto-added: .crypto — live crypto price
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'crypto',
  alias: ['price'],
  category: 'tools',
  description: 'live crypto price',
  run: async (ctx) => {
    try {
  const id = (ctx.raw.trim() || 'bitcoin').toLowerCase();
  const d = await get('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=' + encodeURIComponent(id));
  if (!d.length) return ctx.reply('❌ ' + sc('coin not found (use the full name, e.g. bitcoin)'));
  const c = d[0]; const ch = c.price_change_percentage_24h || 0;
  return ctx.reply(theme.box('🪙 ' + sc(c.name), ['💵 ' + sc('price') + ' : $' + c.current_price.toLocaleString(), (ch >= 0 ? '📈 ' : '📉 ') + '24h : ' + ch.toFixed(2) + '%', '🏆 ' + sc('rank') + ' : #' + c.market_cap_rank, '📊 ' + sc('market cap') + ' : $' + c.market_cap.toLocaleString()]));
    } catch (e) {
      console.error('[crypto]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
