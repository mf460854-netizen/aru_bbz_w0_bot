// .gbot off|on   (group admin / owner)
// off -> the bot does ZERO activity in THIS group on THIS connected number (no commands, no anti, no welcome,
//        nothing) until an owner sends ".gbot on" again. Different from .mode (which is global, every chat).
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');

module.exports = {
  name: 'gbot',
  alias: ['groupbot', 'botgroup', 'gprivate'],
  category: 'group',
  description: 'turn the bot fully off/on for just this group',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v !== 'on' && v !== 'off') return ctx.send({ text: theme.usageCard(`${ctx.prefix}gbot on  ·  ${ctx.prefix}gbot off`) });
    const g = store.group(ctx.sessionId, ctx.jid);
    g.gbotOff = v === 'off';
    store.save(ctx.sessionId);
    return ctx.send({ text: theme.box(g.gbotOff ? '🔴 ʙᴏᴛ ᴏғғ ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ' : '🟢 ʙᴏᴛ ᴏɴ ᴀɢᴀɪɴ', g.gbotOff
      ? ['ᴇɪ ɢʀᴏᴜᴘ ᴇ ʙᴏᴛ ᴇᴋʜᴏɴ ᴄʜᴜᴘ — ᴋᴏɴᴏ ᴄᴏᴍᴍᴀɴᴅ, ᴀɴᴛɪ, ᴡᴇʟᴄᴏᴍᴇ ᴋɪᴄʜᴜ ᴋᴀᴊ ᴋᴏʀʙᴇ ɴᴀ 🤐', '', `ᴀʙᴀʀ ᴄʜᴀʟᴜ ᴋᴏʀᴛᴇ : ${ctx.prefix}gbot on`]
      : ['ʙᴏᴛ ᴇɪ ɢʀᴏᴜᴘ ᴇ ᴀʙᴀʀ ᴋᴀᴊ ᴋᴏʀʙᴇ! 🥷']) });
  }
};
