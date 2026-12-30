// .plugin list|activate <file>|deactivate <name>|health <file> — owner: Plugin Marketplace
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const plugins = require('../lib/plugins');
const { sc } = require('../lib/util');

module.exports = {
  name: 'plugin',
  alias: ['plugins', 'pluginmarket'],
  category: 'owner',
  description: 'owner: plugin marketplace — list/activate/deactivate/health  .plugin list|activate <file>|deactivate <name>',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const [sub, ...rest] = ctx.raw.trim().split(/\s+/).filter(Boolean);
    const arg = rest.join(' ');
    if (!sub || sub === 'list') {
      const rows = plugins.list();
      if (!rows.length) return ctx.reply('📂 ' + sc('no plugin files in plugins/available — drop a .js file there first'));
      const lines = rows.map((r) => {
        const tag = r.active ? '🟢 active' : (r.ok ? '⚪ installed, not active' : '🔴 broken');
        const name = r.manifest ? `${r.manifest.name} v${r.manifest.version}` : r.file;
        const upd = r.updateAvailable ? ' ⬆️ update available' : '';
        return `• ${name}${upd} (${r.file}) — ${tag}${r.error ? ' — ' + r.error : ''}`;
      });
      return ctx.send({ text: theme.box('🧩 ' + sc('plugin marketplace'), [...lines, '', ctx.prefix + 'plugin activate <file>', ctx.prefix + 'plugin deactivate <name>', ctx.prefix + 'plugin health <file>']) });
    }
    if (sub === 'health') {
      if (!arg) return ctx.reply(theme.usageCard(ctx.prefix + 'plugin health <file>'));
      const r = plugins.health(arg);
      return ctx.reply(r.ok ? '✅ ' + sc('plugin loads fine') : '❌ ' + r.error);
    }
    if (sub === 'activate') {
      if (!arg) return ctx.reply(theme.usageCard(ctx.prefix + 'plugin activate <file>'));
      try { const r = plugins.activate(arg); return ctx.reply(`✅ ${sc('activated')} ${r.name} v${r.version} — ${sc('commands')}: ${r.commands.map((c) => '.' + c).join(', ')}`); }
      catch (e) { return ctx.reply('❌ ' + e.message); }
    }
    if (sub === 'deactivate') {
      if (!arg) return ctx.reply(theme.usageCard(ctx.prefix + 'plugin deactivate <name>'));
      try { plugins.deactivate(arg); return ctx.reply('✅ ' + sc('deactivated') + ' ' + arg); }
      catch (e) { return ctx.reply('❌ ' + e.message); }
    }
    return ctx.reply(theme.usageCard(ctx.prefix + 'plugin list|activate <file>|deactivate <name>|health <file>'));
  }
};
