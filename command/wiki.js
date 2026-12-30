// auto-added: .wiki — wikipedia summary
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'wiki',
  alias: ['wikipedia'],
  category: 'search',
  description: 'wikipedia summary',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim(); if (!q) return need(ctx, '<topic>');
  const d = await get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(q.replace(/\s+/g, '_')));
  if (!d || !d.extract) return ctx.reply('❌ ' + sc('not found'));
  const text = theme.box('📚 ' + sc(d.title || q), [d.extract.slice(0, 700), '', d.content_urls && d.content_urls.desktop ? d.content_urls.desktop.page : '']);
  if (d.thumbnail && d.thumbnail.source) return ctx.sock.sendMessage(ctx.jid, { image: { url: d.thumbnail.source }, caption: text }, { quoted: ctx.msg });
  return ctx.reply(text);
    } catch (e) {
      console.error('[wiki]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
