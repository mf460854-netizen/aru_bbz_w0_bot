// .jointojid <group jid | invite link>   (owners)
//   jid   -> looks the group up in EVERY connected bot; shows name / members / which bots are inside and — when one of them is admin — the invite link
//   link  -> shows the group info and joins it (or sends the join request when the group needs approval)
// A JID alone can never be used to join (WhatsApp needs an invite code), so for a group no bot is in, send the link.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const sessions = require('../lib/sessions');
const { num } = require('../lib/util');

const LINK = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/i;
const asJid = (s) => { const t = String(s || '').trim(); if (/@g\.us$/.test(t)) return t; return /^\d{8,}(-\d+)?$/.test(t) ? `${t}@g.us` : ''; };

module.exports = {
  name: 'jointojid',
  alias: ['jidjoin', 'groupjid', 'gjid', 'jidinfo'],
  category: 'system',
  description: 'owner: jid → group info + invite link · link → join / send request',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const arg = (ctx.args[0] || '').trim();
    const link = arg.match(LINK);
    const jid = asJid(arg);
    if (!link && !jid) return ctx.send({ text: theme.usageCard(`${ctx.prefix}jointojid <120363…@g.us>  ·  ${ctx.prefix}jointojid <ɢʀᴏᴜᴘ ʟɪɴᴋ>`) });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '🔎', key: ctx.msg.key } }).catch(() => {});

    /* ----- invite link: info + join ----- */
    if (link) {
      const code = link[1];
      let info = null;
      try { info = await ctx.sock.groupGetInviteInfo(code); } catch (_) { /* revoked / invalid */ }
      if (!info) return ctx.send({ text: theme.box('❌ ɪɴᴠᴀʟɪᴅ ʟɪɴᴋ', ['ʟɪɴᴋ ᴛᴀ ᴇxᴘɪʀᴇᴅ ʙᴀ ʀᴇᴠᴏᴋᴇᴅ 😵']) });
      const lines = [`ɴᴀᴍᴇ : ${info.subject || '—'}`, `ᴊɪᴅ : ${info.id}`, `ᴍᴇᴍʙᴇʀs : ${info.size || (info.participants || []).length || '—'}`];
      let status;
      try { await ctx.sock.groupAcceptInvite(code); status = '✅ ᴊᴏɪɴᴇᴅ!'; }
      catch (e) {
        const m = String(e.message || e).toLowerCase();
        status = /conflict/.test(m) ? 'ᴀʟʀᴇᴀᴅʏ ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ ✅'
          : /gone|not-found/.test(m) ? '❌ ʟɪɴᴋ ʀᴇᴠᴏᴋᴇᴅ'
          : /forbidden|not-authorized/.test(m) ? '❌ ᴛʜɪs ɴᴜᴍʙᴇʀ ɪs ʙᴀɴɴᴇᴅ ғʀᴏᴍ ᴛʜᴇ ɢʀᴏᴜᴘ'
          : '📨 ᴊᴏɪɴ ʀᴇǫᴜᴇsᴛ sᴇɴᴛ (ɢʀᴏᴜᴘ ɴᴇᴇᴅs ᴀᴅᴍɪɴ ᴀᴘᴘʀᴏᴠᴀʟ)';
      }
      return ctx.send({ text: theme.box('🔗 ᴊᴏɪɴ ʟɪɴᴋ', [...lines, '', status]) });
    }

    /* ----- jid: ask every connected bot ----- */
    const found = [];
    for (const id of sessions.list()) {
      const sock = sessions.active.get(String(id));
      if (!sock || !sock.user) continue;
      try {
        const md = await sock.groupMetadata(jid);
        const me = [sock.user.id, sock.user.lid].filter(Boolean).map(num);
        const self = md.participants.find((p) => [p.id, p.lid, p.phoneNumber].filter(Boolean).map(num).some((x) => me.includes(x)));
        let inviteLink = '';
        if (self && self.admin) { try { inviteLink = `https://chat.whatsapp.com/${await sock.groupInviteCode(jid)}`; } catch (_) { /* no permission */ } }
        found.push({ number: num(sock.user.id), md, admin: Boolean(self && self.admin), link: inviteLink });
      } catch (_) { /* this bot is not in the group */ }
    }
    if (!found.length) {
      return ctx.send({ text: theme.box('🔎 ɴᴏᴛ ғᴏᴜɴᴅ', [`ᴊɪᴅ : ${jid}`, '', 'ᴋᴏɴᴏ ʙᴏᴛ ᴇɪ ɢʀᴏᴜᴘ ᴇ ɴᴀɪ 😅', `ɢʀᴏᴜᴘ ʟɪɴᴋ ᴅᴀᴏ: ${ctx.prefix}jointojid <link>`]) });
    }
    const md = found[0].md;
    const best = found.find((f) => f.link);
    const lines = [
      `ɴᴀᴍᴇ : ${md.subject || '—'}`, `ᴊɪᴅ : ${jid}`, `ᴍᴇᴍʙᴇʀs : ${md.participants.length}`,
      `ᴏᴡɴᴇʀ : ${md.owner ? '+' + num(md.owner) : '—'}`, '',
      ...found.map((f) => `🤖 +${f.number} ${f.admin ? '(ᴀᴅᴍɪɴ 🛡️)' : '(ᴍᴇᴍʙᴇʀ)'}`), '',
      best ? `🔗 ${best.link}` : 'ʟɪɴᴋ ᴘᴀᴏʏᴀ ɢᴇʟᴏ ɴᴀ — ʙᴏᴛ ᴀᴅᴍɪɴ ɴᴀɪ 😕'
    ];
    return ctx.send({ text: theme.box('🔗 ɢʀᴏᴜᴘ ʟɪɴᴋ', lines) });
  }
};
