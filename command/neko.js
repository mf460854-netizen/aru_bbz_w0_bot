// auto-added: .neko — random anime picture (neko / kitsune / husbando)
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'neko',
  alias: ['kitsune','husbando'],
  category: 'image',
  description: 'random anime picture (neko / kitsune / husbando)',
  run: async (ctx) => {
    try {
  const cat = ['neko', 'kitsune', 'husbando'].includes(ctx.matched) ? ctx.matched : 'neko';
  const d = await get('https://nekos.best/api/v2/' + cat);
  const r = d.results[0];
  return ctx.sock.sendMessage(ctx.jid, { image: { url: r.url }, caption: theme.box('🌸 ' + sc(cat), ['🎨 ' + sc('artist') + ' : ' + (r.artist_name || '—'), '🔗 ' + (r.source_url || '—')]) }, { quoted: ctx.msg });
    } catch (e) {
      console.error('[neko]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
