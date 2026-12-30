const perm = require('../lib/perm');
const theme = require('../lib/theme');
const config = require('../config');
const groups = require('../lib/group');
const { sendWithDp } = require('../lib/gdp');
const { num } = require('../lib/util');

// .tagall [message] — everybody, sorted by position:  👑 group owner · 🤖 bot owners · 🛡️ admins · 👥 members
module.exports = {
  name: 'tagall',
  category: 'tag',
  description: 'tag everyone (owner, admins and members shown separately)',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx))) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ ' + 'could not read group info');

    const botMe = [ctx.sock.user && ctx.sock.user.id, ctx.sock.user && ctx.sock.user.lid].filter(Boolean).map(num);
    const owners = [], admins = [], members = [];
    let creatorJid = null;
    for (const p of md.participants) {
      const ids = [...new Set([p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(num))];
      const isCreator = p.admin === 'superadmin' || (md.owner && ids.includes(num(md.owner)));
      const isBotOwner = ids.some((i) => config.isOwnerNumber(i));
      if (isCreator && !creatorJid) { creatorJid = p.id; continue; }
      if (isBotOwner) { owners.push(p.id); continue; }
      (p.admin ? admins : members).push(p.id);
    }
    const note = (ctx.raw || '').trim();
    const L = [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`, `ʙʏ : @${num(ctx.sender)}`, `ᴍᴇᴍʙᴇʀs : ${md.participants.length}`, ...(note ? [`ᴍsɢ : ${note}`] : [])];
    if (creatorJid) L.push('', '👑 ɢʀᴏᴜᴘ ᴏᴡɴᴇʀ', `⌯ @${num(creatorJid)}`);
    if (owners.length) L.push('', '🤖 ʙᴏᴛ ᴏᴡɴᴇʀs', ...owners.map((j) => `⌯ @${num(j)} ⭐`));
    if (admins.length) L.push('', `🛡️ ᴀᴅᴍɪɴs (${admins.length})`, ...admins.map((j) => `⌯ @${num(j)}`));
    if (members.length) L.push('', `👥 ᴍᴇᴍʙᴇʀs (${members.length})`, ...members.map((j, i) => `${String(i + 1).padStart(2, '0')}. @${num(j)}`));
    L.push('', 'ᴏɪ sᴏʙᴀɪ ᴛᴀʀᴀᴛᴀʀɪ ᴀʏ!', 'ᴋᴀᴋᴀsʜɪ ᴅᴀᴋᴛᴇsᴇ! 🥷⚡');
    return sendWithDp(ctx, { text: theme.box('🐈 ᴛᴀɢᴀʟʟ', L), mentions: md.participants.map((p) => p.id), header: theme.box('🐈 ᴛᴀɢᴀʟʟ', [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`, `ᴍᴇᴍʙᴇʀs : ${md.participants.length}`]) });
  }
};
