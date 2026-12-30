// .joinleavelog on|off — sends a short "joined / left" note to the owner's Telegram for THIS group (owner/admin)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');

module.exports = {
  name: 'joinleavelog',
  alias: ['jllog', 'grouplog'],
  category: 'group',
  description: 'on/off: send join/leave notices to the owner on Telegram',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const g = store.group(ctx.sessionId, ctx.jid);
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') { g.joinLeaveLog = v === 'on'; store.save(ctx.sessionId); }
    return ctx.send({ text: theme.box(g.joinLeaveLog ? '✅ ᴊᴏɪɴ/ʟᴇᴀᴠᴇ ʟᴏɢ ᴏɴ' : '❌ ᴊᴏɪɴ/ʟᴇᴀᴠᴇ ʟᴏɢ ᴏғғ', [
      g.joinLeaveLog ? 'ᴏᴡɴᴇʀ ᴇʀ ᴛᴇʟᴇɢʀᴀᴍ ᴇ ᴊᴀᴏɪɴ/ʟᴇᴀᴠᴇ ɴᴏᴛɪᴄᴇ ʏᴀᴄʜʜᴇ 📋' : 'ɴᴏᴛɪᴄᴇ ʙᴀɴᴅʜᴏ 🤐', '', `${ctx.prefix}joinleavelog on / off`]) });
  }
};
