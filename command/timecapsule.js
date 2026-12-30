// .timecapsule <days> <message> — seal a message that the bot delivers back automatically after N days.
const theme = require('../lib/theme');
const tc = require('../lib/timecapsule');
const { sc, num } = require('../lib/util');
module.exports = {
  name: 'timecapsule',
  alias: ['capsule', 'futuremsg'],
  category: 'fun',
  description: 'seal a message the bot delivers back automatically after N days',
  run: async (ctx) => {
    const m = ctx.raw.trim().match(/^(\d{1,4})\s+([\s\S]+)/);
    if (!m) return ctx.reply(theme.usageCard(ctx.prefix + 'timecapsule 7 remember to follow up with the team'));
    const days = Math.max(1, Math.min(3650, parseInt(m[1], 10)));
    const c = tc.seal({ sessionId: ctx.sessionId, jid: ctx.jid, by: num(ctx.sender), text: m[2], openAt: Date.now() + days * 86400000 });
    return ctx.send({ text: theme.box('📬 ' + sc('time capsule sealed'), ['#' + c.id, '🗓 ' + sc('opens on') + ' ' + new Date(c.openAt).toLocaleDateString(), '🔒 ' + sc('nobody can read it until then')]) });
  }
};
