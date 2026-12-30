const perm = require('../lib/perm');
const { sc } = require('../lib/util');
const custom = require('../lib/custom');

// reply card on/off — only for THIS session, other bot users are not touched
module.exports = {
  name: "replycard",
  category: "system",
  description: "toggle reply card (owner)",
  run: async (ctx) => {
    if (!perm.master(ctx)) return;
    const on = !custom.replyEnabled(ctx.sessionId);
    custom.setReplyEnabled(ctx.sessionId, on);
    return ctx.reply('💌 ' + sc('reply card') + ' ' + (on ? sc('enabled') + ' ✅' : sc('disabled') + ' ❌'));
  }
};
