// auto-added: .github — github profile info
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'github',
  alias: ['gh','gituser'],
  category: 'search',
  description: 'github profile info',
  run: async (ctx) => {
    try {
  const u = ctx.raw.trim().split(/\s+/)[0]; if (!u) return need(ctx, '<username>');
  const d = await get('https://api.github.com/users/' + encodeURIComponent(u));
  return ctx.sock.sendMessage(ctx.jid, { image: { url: d.avatar_url }, caption: theme.box('🐙 ' + d.login, ['👤 ' + (d.name || '—'), '📝 ' + (d.bio || '—'), '📦 ' + sc('repos') + ' : ' + d.public_repos, '👥 ' + sc('followers') + ' : ' + d.followers, '➡️ ' + sc('following') + ' : ' + d.following, '🔗 ' + d.html_url]) }, { quoted: ctx.msg });
    } catch (e) {
      console.error('[github]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
