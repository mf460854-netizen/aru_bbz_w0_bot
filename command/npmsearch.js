// auto-added: .npmsearch — npm package info
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'npmsearch',
  alias: ['npminfo','npmpkg'],
  category: 'search',
  description: 'npm package info',
  run: async (ctx) => {
    try {
  const p = ctx.raw.trim().split(/\s+/)[0]; if (!p) return need(ctx, '<package>');
  const d = await get('https://registry.npmjs.org/' + encodeURIComponent(p));
  const v = d['dist-tags'] && d['dist-tags'].latest;
  return ctx.reply(theme.box('📦 ' + d.name, ['🏷️ ' + sc('version') + ' : ' + v, '📝 ' + (d.description || '—'), '📜 ' + sc('license') + ' : ' + (d.license || '—'), '🔗 https://www.npmjs.com/package/' + d.name]));
    } catch (e) {
      console.error('[npmsearch]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
