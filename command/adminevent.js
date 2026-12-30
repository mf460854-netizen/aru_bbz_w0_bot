// .adminevent on|off — show "who promoted / demoted whom" in this group
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const ae = require('../lib/adminevent');

module.exports = {
  name: 'adminevent',
  alias: ['adminevents', 'promoteevent', 'adminnotice'],
  category: 'group',
  description: 'on/off: announce promote / demote with who did it',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const g = ae.cfg(ctx.sessionId, ctx.jid);
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') { g.adminEvent = v === 'on'; require('../lib/store').save(ctx.sessionId); }
    return ctx.send({ text: theme.box(g.adminEvent ? '✅ ᴀᴅᴍɪɴ ᴇᴠᴇɴᴛ ᴏɴ' : '❌ ᴀᴅᴍɪɴ ᴇᴠᴇɴᴛ ᴏғғ', [
      g.adminEvent ? 'ᴘʀᴏᴍᴏᴛᴇ / ᴅᴇᴍᴏᴛᴇ ʜᴏʟᴇ ᴊᴀɴɪʏᴇ ᴅᴇʙᴏ ᴋᴇ ᴋᴏʀʟᴏ, ᴋᴀᴋᴇ ᴋᴏʀʟᴏ 👀' : 'ᴇʙᴀʀ ᴄʜᴜᴘ ᴛʜᴀᴋʙᴏ 🤐', '', `${ctx.prefix}adminevent on / off`]) });
  }
};
