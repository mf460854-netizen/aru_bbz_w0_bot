// .afk [reason] — mark yourself away; the bot tells anyone who tags you, and welcomes you back
const theme = require('../lib/theme');
const afk = require('../lib/afk');
const { num } = require('../lib/util');

module.exports = {
  name: 'afk',
  category: 'member',
  description: 'set yourself away (auto notice when someone tags you)',
  run: async (ctx) => {
    afk.set(ctx.sessionId, ctx.sender, ctx.raw);
    return ctx.send({ text: theme.box('💤 ᴀғᴋ ᴏɴ', [`@${num(ctx.sender)}`, `ʀᴇᴀsᴏɴ : ${ctx.raw.trim() || '—'}`, '', 'ᴛᴜᴍɪ ᴀsʜʟᴇ ʙᴏʟᴀʀ ᴀɢᴇ ᴀᴍɪ ʙᴏʟᴇ ᴅᴇʙᴏ! 🫡']), mentions: [ctx.sender] });
  }
};
