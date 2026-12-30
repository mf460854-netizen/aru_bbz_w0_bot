// .autojoin add <group link> · .autojoin list · .autojoin del <n>   (owner)
// Every link here gets an auto join / join-request the moment a NEW WhatsApp number connects to this bot.
// WhatsApp needs a real invite link to join a group — a bare jid can't be joined; use .jointojid <jid> first to get the link.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autojoin = require('../lib/autojoin');

module.exports = {
  name: 'autojoin',
  alias: ['autojoingroups', 'joinlist'],
  category: 'system',
  description: 'owner: groups every connected number auto-joins',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const [sub, ...rest] = ctx.args;
    const v = String(sub || '').toLowerCase();
    if (v === 'add') {
      const link = rest.join(' ').trim();
      if (!/chat\.whatsapp\.com\//i.test(link)) return ctx.send({ text: theme.usageCard(`${ctx.prefix}autojoin add <ɢʀᴏᴜᴘ ʟɪɴᴋ>`) });
      autojoin.addLink(link);
      return ctx.send({ text: theme.box('✅ ᴀᴅᴅᴇᴅ', ['ɴᴇxᴛ ᴛɪᴍᴇ ᴀ ɴᴜᴍʙᴇʀ ᴄᴏɴɴᴇᴄᴛs ɪᴛ ᴊᴏɪɴs ᴛʜɪs ɢʀᴏᴜᴘ ᴛᴏᴏ 🔗']) });
    }
    if (v === 'del' || v === 'remove') {
      const gone = autojoin.removeLink(Number(rest[0]) - 1);
      return ctx.send({ text: gone ? theme.box('🗑 ʀᴇᴍᴏᴠᴇᴅ', [gone]) : theme.box('⚠️', ['ɴᴏᴛ ғᴏᴜɴᴅ — ᴜsᴇ ᴛʜᴇ ɴᴜᴍʙᴇʀ ғʀᴏᴍ', `${ctx.prefix}autojoin list`]) });
    }
    const list = autojoin.listLinks();
    return ctx.send({ text: theme.box('🔗 ᴀᴜᴛᴏ-ᴊᴏɪɴ ʟɪsᴛ', list.length ? list.map((l, i) => `${i + 1}. ${l}`) : ['ᴇᴍᴘᴛʏ — ᴀᴅᴅ ᴏɴᴇ: ', `${ctx.prefix}autojoin add <ʟɪɴᴋ>`]) });
  }
};
