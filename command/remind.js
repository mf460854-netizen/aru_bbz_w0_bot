// .remind <time> <text>   e.g.  .remind 10m drink water · .remind 2h call mom · .remind 1d exam
const theme = require('../lib/theme');
const rem = require('../lib/reminders');
const { num } = require('../lib/util');

module.exports = {
  name: 'remind',
  alias: ['reminder', 'remindme'],
  category: 'tools',
  description: 'remind me later: .remind 10m text',
  run: async (ctx) => {
    const [t, ...rest] = ctx.args;
    const ms = rem.parseDuration(t);
    const text = rest.join(' ').trim();
    if (!ms || !text) return ctx.send({ text: theme.usageCard(`${ctx.prefix}remind 10m ᴅʀɪɴᴋ ᴡᴀᴛᴇʀ  (s · m · h · d)`) });
    if (ms < 5000 || ms > 30 * 86400000) return ctx.send({ text: theme.box('⚠️ ʀᴇᴍɪɴᴅᴇʀ', ['5 sᴇᴄᴏɴᴅ ᴇʀ ᴋᴏᴍ ᴀʀ 30 ᴅɪɴ ᴇʀ ʙᴇsʜɪ ᴅᴇᴏᴀ ᴊᴀʙᴇ ɴᴀ 😅']) });
    rem.add(ctx.sock, ctx.sessionId, ctx.jid, ctx.sender, ms, text);
    return ctx.send({ text: theme.box('⏰ ʀᴇᴍɪɴᴅᴇʀ sᴇᴛ', [`@${num(ctx.sender)}`, `ᴡɪʟʟ ᴘɪɴɢ ɪɴ : ${t}`, `ɴᴏᴛᴇ : ${text}`, '', 'ᴋᴀᴋᴀsʜɪ ᴍᴏɴᴇ ʀᴀᴋʜʙᴇ! 🥷']), mentions: [ctx.sender] });
  }
};
