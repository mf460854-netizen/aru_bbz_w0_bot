// .automation add <contains|exact|starts> "<trigger>" -> <reply text|react:emoji>
// .automation list | del <n> — group admin/owner: Automation Studio event-based rules
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const auto = require('../lib/automation');
const { sc } = require('../lib/util');

module.exports = {
  name: 'automation',
  alias: ['workflow', 'autorule'],
  category: 'group',
  description: 'owner/admin: if-this-then-that group rules  .automation add <contains|exact|starts> "<trigger>" -> <reply>',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const raw = ctx.raw.trim();
    const [sub, ...rest] = raw.split(/\s+/);
    const v = String(sub || '').toLowerCase();

    if (v === 'add') {
      const body = rest.join(' ');
      const m = body.match(/^(contains|exact|starts)\s+"([^"]+)"\s*->\s*(react:)?([\s\S]+)$/i);
      if (!m) return ctx.send({ text: theme.usageCard([`${ctx.prefix}automation add contains "good morning" -> Good morning! ☀️`, `${ctx.prefix}automation add exact "ping" -> react:🏓`].join('\n')) });
      const [, mode, trigger, isReact, payload] = m;
      try {
        const rule = auto.addRule(ctx.sessionId, ctx.jid, trigger, mode.toLowerCase(), isReact ? 'react' : 'reply', payload.trim());
        return ctx.send({ text: theme.box('✅ ' + sc('rule added'), [`${sc('when message')} ${mode} "${trigger}"`, `${sc('then')} ${isReact ? 'react ' + payload.trim() : sc('reply')}: ${payload.trim().slice(0, 80)}`]) });
      } catch (e) { return ctx.reply('❌ ' + e.message); }
    }
    if (v === 'del' || v === 'remove') {
      const gone = auto.removeRule(ctx.sessionId, ctx.jid, Number(rest[0]) - 1);
      return ctx.send({ text: gone ? theme.box('🗑 ' + sc('removed'), [`"${gone.trigger}"`]) : theme.box('⚠️', [sc('not found')]) });
    }
    const list = auto.listRules(ctx.sessionId, ctx.jid);
    return ctx.send({ text: theme.box('🤖 ' + sc('automation rules'), list.length ? list.map((r, i) => `${i + 1}. ${r.mode} "${r.trigger}" -> ${r.action === 'react' ? 'react ' + r.payload : r.payload.slice(0, 40)} (${r.hits || 0}x)`) : [sc('empty'), '', ctx.prefix + 'automation add contains "hi" -> hello! 👋']) });
  }
};
