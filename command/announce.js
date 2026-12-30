// .announce <YYYY-MM-DD> <HH:MM> <message> — owner/admin: one-time scheduled group announcement
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const auto = require('../lib/automation');
const { sc } = require('../lib/util');

module.exports = {
  name: 'announce',
  alias: ['scheduleannounce'],
  category: 'group',
  description: 'owner/admin: schedule a one-time announcement  .announce 2026-12-31 23:50 Happy new year!',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    if (!ctx.raw.trim()) {
      return ctx.send({ text: theme.box('📢 ' + sc('announcements'), auto.announcements(ctx.sessionId, ctx.jid).length ? auto.announcements(ctx.sessionId, ctx.jid).map((j, i) => `${i + 1}. ${new Date(j.at).toLocaleString()} — ${j.text.slice(0, 50)}`) : [sc('none scheduled'), '', ctx.prefix + 'announce 2026-12-31 23:50 <text>']) });
    }
    const m = ctx.raw.trim().match(/^(\d{4}-\d{2}-\d{2})\s+([01]?\d|2[0-3]):([0-5]\d)\s+([\s\S]+)$/);
    if (!m) return ctx.reply(theme.usageCard(ctx.prefix + 'announce 2026-12-31 23:50 <message>'));
    const [, date, hh, mm, text] = m;
    const at = new Date(`${date}T${hh.padStart(2, '0')}:${mm}:00`).getTime();
    if (Number.isNaN(at)) return ctx.reply('❌ ' + sc('invalid date'));
    try {
      const job = auto.addAnnouncement(ctx.sock, ctx.sessionId, ctx.jid, at, text);
      return ctx.send({ text: theme.box('✅ ' + sc('announcement scheduled'), [new Date(job.at).toLocaleString(), text.slice(0, 100)]) });
    } catch (e) { return ctx.reply('❌ ' + e.message); }
  }
};
