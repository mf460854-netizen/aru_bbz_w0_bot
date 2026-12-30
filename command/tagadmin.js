const perm = require('../lib/perm');
const theme = require('../lib/theme');
const config = require('../config');
const { sendWithDp } = require('../lib/gdp');
const { num } = require('../lib/util');

// .tagadmin [message] — the group owner, the bot owners and every admin, each in their own block
module.exports = {
  name: 'tagadmin',
  alias: ['tagadmins', 'admins2'],
  category: 'tag',
  description: 'tag the group owner + all admins',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ could not read group info');
    let creator = null; const owners = [], admins = [];
    for (const p of md.participants) {
      if (!p.admin) continue;
      const ids = [...new Set([p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(num))];
      if ((p.admin === 'superadmin' || (md.owner && ids.includes(num(md.owner)))) && !creator) { creator = p.id; continue; }
      (ids.some((i) => config.isOwnerNumber(i)) ? owners : admins).push(p.id);
    }
    if (!creator && !owners.length && !admins.length) return ctx.reply('⚠️ no admins');
    const note = (ctx.raw || '').trim();
    const L = [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`, `ʙʏ : @${num(ctx.sender)}`, ...(note ? [`ᴍsɢ : ${note}`] : [])];
    if (creator) L.push('', '👑 ɢʀᴏᴜᴘ ᴏᴡɴᴇʀ', `⌯ @${num(creator)}`);
    if (owners.length) L.push('', '🤖 ʙᴏᴛ ᴏᴡɴᴇʀs', ...owners.map((j) => `⌯ @${num(j)} ⭐`));
    if (admins.length) L.push('', `🛡️ ᴀᴅᴍɪɴs (${admins.length})`, ...admins.map((j) => `⌯ @${num(j)}`));
    L.push('', 'ᴏɪ ᴀᴅᴍɪɴ ᴍᴀᴍᴀʀᴀ ᴀʏ!', 'ᴋᴀᴋᴀsʜɪ ᴅᴀᴋᴛᴇsᴇ! 🥷⚡');
    return sendWithDp(ctx, { text: theme.box('👑 ᴛᴀɢᴀᴅᴍɪɴ', L), mentions: [creator, ...owners, ...admins].filter(Boolean), header: theme.box('👑 ᴛᴀɢᴀᴅᴍɪɴ', [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`]) });
  }
};
