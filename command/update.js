// .update          -> is there a new version?     .update now -> install it and restart (master owner only)
const theme = require('../lib/theme');
const perm = require('../lib/perm');
const updater = require('../lib/updater');
const { sc } = require('../lib/util');
module.exports = {
  name: 'update',
  alias: ['upgrade', 'botupdate'],
  category: 'system',
  description: 'check / install a bot update (master owner)',
  run: async (ctx) => {
    if (!perm.isMaster(ctx)) return ctx.reply('⛔ ' + sc('only the master owner can update the bot'));
    const now = (ctx.args[0] || '').toLowerCase() === 'now';
    try {
      if (!now) {
        const c = await updater.check();
        if (c.mode === 'none') return ctx.send({ text: theme.box('🔄 ' + sc('update'), [`${sc('version')} : ${c.version}`, '', '⚠️ ' + sc('no update source set'), sc('use a git clone of the bot, or add UPDATE_ZIP_URL=<zip link> to .env')]) });
        return ctx.send({ text: theme.box('🔄 ' + sc('update'), [`${sc('version')} : ${c.version}`, `${sc('source')}  : ${c.mode}`, c.mode === 'git' ? (c.behind ? `⬆️ ${c.behind} ${sc('new changes')}` : '✅ ' + sc('up to date')) : '⬆️ ' + sc('zip source ready'), ...c.notes.map((n) => '• ' + n), '', ctx.prefix + 'update now  ➜  ' + sc('install + restart')]) });
      }
      await ctx.reply('⏳ ' + sc('updating — your sessions, data and .env are kept…'));
      const r = await updater.apply();
      await ctx.send({ text: theme.box('✅ ' + sc('updated'), [`${r.before} ➜ ${r.after}`, r.detail, r.installed ? '📦 ' + sc('packages installed') : '', `💾 ${sc('backup')}: ${r.backup}`, '', '♻️ ' + sc('restarting now')].filter(Boolean)) });
      setTimeout(() => process.exit(0), 1200);
    } catch (e) { return ctx.reply('❌ ' + sc('update failed') + ': ' + String(e.message).slice(0, 200)); }
  }
};
