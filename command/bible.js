// auto-added: .bible — bible verse
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'bible',
  alias: ['verse'],
  category: 'islamic',
  description: 'bible verse',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim() || 'john 3:16';
  const d = await get('https://bible-api.com/' + encodeURIComponent(q));
  return ctx.reply(theme.box('✝️ ' + d.reference, [d.text.trim()]));
    } catch (e) {
      console.error('[bible]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
