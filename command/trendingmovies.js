// auto-added: .trendingmovies — what is trending on tv / movies
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'trendingmovies',
  alias: ['moviesnow','trending'],
  category: 'info',
  description: 'what is trending on tv / movies',
  run: async (ctx) => {
    try {
  const d = await get('https://api.tvmaze.com/schedule?country=US');
  const l = d.slice(0, 10).map((e) => '📺 ' + e.show.name + (e.show.rating && e.show.rating.average ? ' ⭐' + e.show.rating.average : ''));
  return ctx.reply(theme.box('🎬 ' + sc('on tv today'), l));
    } catch (e) {
      console.error('[trendingmovies]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
