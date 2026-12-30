// auto-added: .lyricsfind — song lyrics (lrclib)
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'lyricsfind',
  alias: ['lrc','songlyrics'],
  category: 'search',
  description: 'song lyrics (lrclib)',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim(); if (!q) return need(ctx, '<song name>');
  const d = await get('https://lrclib.net/api/search?q=' + encodeURIComponent(q));
  const s = d.find((x) => x.plainLyrics); if (!s) return ctx.reply('❌ ' + sc('lyrics not found'));
  return ctx.reply(theme.box('🎤 ' + s.trackName + ' — ' + s.artistName, [s.plainLyrics.slice(0, 2500)]));
    } catch (e) {
      console.error('[lyricsfind]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
