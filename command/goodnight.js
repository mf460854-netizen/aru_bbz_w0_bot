// .goodnight — mutes the group (admins only can chat) + a good night note (group admin / owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const groups = require('../lib/group');

const NOTES = [
  ['sᴡᴇᴇᴛ ᴅʀᴇᴀᴍs ᴇᴠᴇʀʏᴏɴᴇ! 🌙', 'ɢʀᴏᴜᴘ ᴇᴋʜᴏɴ ᴄʜᴜᴘ, sʙᴀɪ ɢɪʏᴇ ɢʜᴜᴍᴏᴛᴇ ʏᴀᴏ 😴', 'ᴋᴀʟ ᴀʙᴀʀ ᴅᴇᴋʜᴀ ʜᴏʙᴇ! ✨'],
  ['ʀᴀᴛ ᴇʀ ʙᴇʟᴀ, sʙᴀɪ ᴠᴀʟᴏ ᴛʜᴀᴋᴏ 🌙', 'ɢʀᴏᴜᴘ ᴍɪᴜᴛᴇᴅ — ᴀᴅᴍɪɴ ᴄʜᴀᴅᴀ ᴋᴇᴜ ᴍᴇssᴀɢᴇ ᴘᴀʙᴇ ɴᴀ', 'sʜᴜᴠᴏ ʀᴀᴛʀɪ! 😴🌌'],
  ['ᴀᴊᴋᴇʀ ᴍᴏᴛᴏ ᴇᴋʜᴀɴᴇɪ sʜᴇsʜ 🌃', 'ɢᴜᴅ ɴɪɢʜᴛ sʙᴀɪ, ᴠᴀʟᴏ ᴋᴏʀᴇ ɢʜᴜᴍᴏᴛᴇ ʏᴀᴏ 💤', 'ᴀʟʟᴀʜ ʜᴀғᴇᴢ 🤲']
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'goodnight',
  alias: ['gn', 'sleepmode'],
  category: 'group',
  description: 'mute the group + good night note',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    try { await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement'); }
    catch (e) { return ctx.send({ text: theme.denyCard('botAdmin', ctx.sender), mentions: [ctx.sender] }); }
    groups.invalidate(ctx.jid);
    return ctx.send({ text: theme.box('🌙 ɢᴏᴏᴅ ɴɪɢʜᴛ', [...pick(NOTES), '', '🔇 ɢʀᴏᴜᴘ ᴍᴜᴛᴇᴅ']) });
  }
};
