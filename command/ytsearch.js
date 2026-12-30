// auto-added: .ytsearch — search youtube videos
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'ytsearch',
  alias: ['yts','youtubesearch'],
  category: 'search',
  description: 'search youtube videos',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim(); if (!q) return need(ctx, '<query>');
  const r = (await require('yt-search')(q)).videos.slice(0, 6);
  if (!r.length) return ctx.reply('❌ ' + sc('nothing found'));
  return ctx.reply(theme.box('🔎 ' + sc('youtube'), r.flatMap((v, i) => [(i + 1) + '. ' + v.title, '   ⏱️ ' + v.timestamp + ' • 👁️ ' + (v.views || 0).toLocaleString(), '   ' + v.url, ''])));
    } catch (e) {
      console.error('[ytsearch]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
