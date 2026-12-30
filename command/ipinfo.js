// auto-added: .ipinfo — ip address lookup
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'ipinfo',
  alias: ['iplookup'],
  category: 'tools',
  description: 'ip address lookup',
  run: async (ctx) => {
    try {
  const ip = ctx.raw.trim().split(/\s+/)[0]; if (!ip) return need(ctx, '<ip>');
  const d = await get('https://ipapi.co/' + encodeURIComponent(ip) + '/json/');
  if (d.error) return ctx.reply('❌ ' + sc(d.reason || 'invalid ip'));
  return ctx.reply(theme.box('🌐 ' + d.ip, ['🏙️ ' + sc('city') + ' : ' + d.city, '📍 ' + sc('region') + ' : ' + d.region, '🌍 ' + sc('country') + ' : ' + d.country_name, '🕒 ' + sc('timezone') + ' : ' + d.timezone, '📡 ' + sc('isp') + ' : ' + d.org]));
    } catch (e) {
      console.error('[ipinfo]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
