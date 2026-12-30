// .goodmorning — unmutes the group (everyone can chat again) + a good morning note (group admin / owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const groups = require('../lib/group');

const NOTES = [
  ['ʀɪsᴇ ᴀɴᴅ sʜɪɴᴇ sʙᴀɪ! ☀️', 'ɢʀᴏᴜᴘ ᴇᴋʜᴏɴ ᴋʜᴏʟᴀ, ᴋᴏᴛʜᴀ ʙᴏʟᴏ! 🗣️', 'sᴜᴘʀᴏᴠᴀᴛ! 🌅'],
  ['ɢᴜᴅ ᴍᴏʀɴɪɴɢ ᴇᴠᴇʀʏᴏɴᴇ! ☀️', 'ɴᴀᴛᴜɴ ᴇᴋᴛᴀ ᴅɪɴ, ɴᴀᴛᴜɴ ᴋᴏʀᴇ sʜᴜʀᴜ ᴋᴏʀᴏ 😊', 'ɢʀᴏᴜᴘ ᴜɴᴍᴜᴛᴇᴅ ✅'],
  ['sᴜᴘʀᴏᴠᴀᴛ sʙᴀɪ! 🌞', 'ᴄʜᴀ ᴋʜᴇʏᴇ ɢʀᴏᴜᴘ ᴇ ᴀᴅᴅᴀ ᴅᴀᴏ! ☕', 'ᴅɪɴᴛᴀ ᴠᴀʟᴏ ᴋᴀᴛᴜᴋ! 🌻']
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'goodmorning',
  alias: ['gm', 'wakeup'],
  category: 'group',
  description: 'unmute the group + good morning note',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    try { await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement'); }
    catch (e) { return ctx.send({ text: theme.denyCard('botAdmin', ctx.sender), mentions: [ctx.sender] }); }
    groups.invalidate(ctx.jid);
    return ctx.send({ text: theme.box('☀️ ɢᴏᴏᴅ ᴍᴏʀɴɪɴɢ', [...pick(NOTES), '', '🔊 ɢʀᴏᴜᴘ ᴜɴᴍᴜᴛᴇᴅ']) });
  }
};
