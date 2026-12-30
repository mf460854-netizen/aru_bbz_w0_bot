const theme = require('../lib/theme');
const tc = require('../lib/timecapsule');
const { sc } = require('../lib/util');
module.exports = {
  name: 'mycapsules',
  alias: ['capsules'],
  category: 'fun',
  description: 'time capsules waiting to open in this chat',
  run: async (ctx) => {
    const l = tc.mine(ctx.sessionId, ctx.jid);
    if (!l.length) return ctx.reply('ℹ️ ' + sc('no time capsules waiting here') + '  ➜  ' + ctx.prefix + 'timecapsule');
    return ctx.send({ text: theme.box('📬 ' + sc('sealed capsules'), l.map((c) => '#' + c.id + ' ➜ ' + new Date(c.openAt).toLocaleDateString())) });
  }
};
