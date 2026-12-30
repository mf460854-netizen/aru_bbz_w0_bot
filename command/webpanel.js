// auto-added: .webpanel — owner web panel login link (premium codes, tickets, API health)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'webpanel',
  alias: ['panelweb','dashboardkey'],
  category: 'owner',
  description: 'owner web panel login link (premium codes, tickets, API health)',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const wp = require('../lib/webpanel'); const link = wp.createLink();
  if (!link) return ctx.reply('⚠️ ' + sc('web panel is off: set WEB_PORT in .env (or use the server port) and restart'));
  return ctx.send({ text: theme.box('🌐 ' + sc('web panel'), [link, '', '⏳ ' + sc('valid for 2 hours'), '🔒 ' + sc('never share this link')]) });
    } catch (e) {
      console.error('[webpanel]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
