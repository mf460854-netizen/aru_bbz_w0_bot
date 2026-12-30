// .settoken bot|customize <token>  (master owner, private chat only) — stores a Telegram bot token OUTSIDE .env.
// Takes effect after .restart. The pairing bot (BOT_TOKEN) is what people use for /pair on Telegram; the customize
// bot (CUSTOMIZE_BOT_TOKEN) is your private design panel.
const perm = require('../lib/perm');
const settings = require('../lib/settings');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
module.exports = {
  name: 'settoken',
  alias: ['bottoken', 'setbottoken'],
  category: 'owner',
  description: 'store a telegram bot token outside .env (master owner)',
  run: async (ctx) => {
    if (!perm.isMaster(ctx)) return;
    if (ctx.isGroup) return ctx.reply('🔒 ' + sc('for your safety, send this in a private chat only'));
    const [which, token] = ctx.args;
    const key = (which || '').toLowerCase();
    if (!['bot', 'customize'].includes(key) || !token || token.length < 20) {
      const cur = { bot: settings.get('botToken') ? '✅ set' : '—', customize: settings.get('customizeBotToken') ? '✅ set' : '—' };
      return ctx.reply(theme.usageCard(ctx.prefix + 'settoken bot|customize <token>\n\n' + sc('pairing bot') + ': ' + cur.bot + '\n' + sc('customize bot') + ': ' + cur.customize));
    }
    settings.set(key === 'bot' ? 'botToken' : 'customizeBotToken', token.trim());
    if (key === 'customize') {
      try { require('../lib/customize-bot').restartCustomizeBot(); } catch (e) { return ctx.reply('✅ ' + sc('token saved') + ' — panel reload failed: ' + String(e.message).slice(0, 100)); }
      return ctx.reply('✅ ' + sc('customize token saved') + '.\n🎨 ' + sc('customize panel is restarting now — open the bot and send') + ' /start');
    }
    return ctx.reply('✅ ' + sc('token saved') + ' (' + key + ').\n♻️ ' + sc('restart the bot to apply it') + '.');
  }
};
