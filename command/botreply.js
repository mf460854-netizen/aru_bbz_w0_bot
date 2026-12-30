// .botreply on / off — when ON, anyone who calls the bot ("bot", ".bot", "বট", ".boT" ...)
// gets a random romantic Bangla reply with a mention. Owner only, per session.
const perm = require('../lib/perm');
const { sc } = require('../lib/util');
const br = require('../lib/botreply');

module.exports = {
  name: 'botreply',
  category: 'system',
  description: 'bot call auto reply on/off (owner)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const sid = ctx.sessionId;
    if (!sid) return ctx.reply('⚠️ inbox only');
    const sub = (ctx.args[0] || '').toLowerCase();
    let on = br.cfg(sid).on;
    if (['on', 'enable'].includes(sub)) on = true;
    else if (['off', 'disable'].includes(sub)) on = false;
    else if (!sub) on = !on;
    else {
      return ctx.reply(
        '💋 ' + sc('botreply') + ' ➜ ' + (on ? 'ON ✅' : 'OFF ❌') + '\n\n' +
        '💡 ' + ctx.prefix + 'botreply on / off'
      );
    }
    br.setOn(sid, on);
    return ctx.reply('💋 ' + sc('botreply') + ' ' + (on ? sc('enabled') + ' ✅' : sc('disabled') + ' ❌'));
  }
};
