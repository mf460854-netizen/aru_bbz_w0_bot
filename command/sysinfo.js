// auto-added: .sysinfo — full server / bot statistics
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'sysinfo',
  alias: ['serverinfo','botstats'],
  category: 'system',
  description: 'full server / bot statistics',
  run: async (ctx) => {
    try {
  const os = require('os'); const s = require('../lib/pingcard').stats(); const la = os.loadavg().map((x) => x.toFixed(2)).join(' / ');
  return ctx.reply(theme.box('🖥️ ' + sc('server info'), ['🧩 ' + sc('os') + ' : ' + s.plat + ' (' + os.release() + ')', '🏷️ ' + sc('host') + ' : ' + s.host, '⚙️ ' + sc('cpu') + ' : ' + ((os.cpus()[0] || {}).model || '—') + ' x' + s.cores, '📈 ' + sc('load') + ' : ' + la, '💾 ' + sc('ram') + ' : ' + s.ramText, '🤖 ' + sc('bot mem') + ' : ' + s.botText, '⏱️ ' + sc('uptime') + ' : ' + s.up, '🟩 ' + sc('node') + ' : ' + s.node]));
    } catch (e) {
      console.error('[sysinfo]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
