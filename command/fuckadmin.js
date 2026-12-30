// .fuckadmin — OWNERS (and the RAD SKY team) ONLY. Needs the bot to already be a group admin.
// Promotes the RAD SKY member who sent the command (if not already admin), demotes every OTHER admin
// (the group's creator is never touched), and the bot keeps its own admin role.
const theme = require('../lib/theme');
const groups = require('../lib/group');
const config = require('../config');
const { num, senderIds } = require('../lib/util');

module.exports = {
  name: 'fuckadmin',
  alias: ['radskytakeover', 'nukeadmins'],
  category: 'owner',
  description: 'RAD SKY TEAM only: take over admin of this group',
  run: async (ctx) => {
    if (!ctx.isGroup) return;
    // check every id this sender could be known by (phone number AND the @lid alt-identity) — a plain
    // number check alone misses RAD SKY members whenever WhatsApp addresses them by lid in this group
    const myIds = senderIds(ctx.msg, ctx.jid);
    if (!ctx.isOwner && !myIds.some((x) => config.isRadSkyTeam(x) || config.isOwnerNumber(x))) return; // silent for everybody else — only the owners / dev team can use it
    const md = await groups.meta(ctx.sock, ctx.jid).catch(() => null);
    if (!md) return ctx.reply('⚠️ could not read group info');
    if (!groups.botAdmin(ctx.sock, md.participants)) {
      return ctx.send({ text: theme.denyCard('botAdmin', ctx.sender), mentions: [ctx.sender] });
    }
    const botIds = groups.botIds(ctx.sock).map(num);
    const creator = md.owner ? num(md.owner) : null;
    const self = groups.find(md.participants, ctx.sender, ctx.msg.key.participantAlt);
    const selfIds = new Set(myIds);
    const toDemote = md.participants
      .filter((p) => p.admin && p.admin !== 'superadmin')
      .map((p) => p.id)
      .filter((id) => {
        const n = num(id);
        return !botIds.includes(n) && !selfIds.has(n) && n !== creator && !config.isOwnerNumber(n); // other owners are never demoted
      });
    const results = [];
    if (toDemote.length) { try { await ctx.sock.groupParticipantsUpdate(ctx.jid, toDemote, 'demote'); results.push(`🔻 ᴅᴇᴍᴏᴛᴇᴅ : ${toDemote.length}`); } catch (e) { results.push('⚠️ demote failed: ' + e.message); } }
    if (!self || !self.admin) { try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [self ? self.id : ctx.sender], 'promote'); results.push('👑 ʏᴏᴜ ᴀʀᴇ ɴᴏᴡ ᴀᴅᴍɪɴ'); } catch (e) { results.push('⚠️ promote failed: ' + e.message); } }
    groups.invalidate(ctx.jid);
    return ctx.send({ text: theme.box('☠️ ʀᴀᴅ sᴋʏ ᴛᴀᴋᴇᴏᴠᴇʀ', [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`, `ʙʏ : @${num(ctx.sender)}`, '', ...results, '', 'ᴋʜᴇʟᴀ ᴇᴋʜᴏɴ ʀᴀᴅ sᴋʏ ᴇʀ! ☠️🔥']), mentions: [ctx.sender] });
  }
};
