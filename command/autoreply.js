// .autoreply — talking-bot features
//   in a group  (group admin / owner):  .autoreply on | off · .autoreply all on | off
//   in a private chat (owner):          .autoreply on | off · .autoreply set <text>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const ar = require('../lib/autoreply');

const state = (on) => (on ? '✅ ᴏɴ' : '❌ ᴏғғ');

module.exports = {
  name: 'autoreply',
  category: 'system',
  description: 'auto reply on/off (group: talking bot · inbox: custom text)',
  run: async (ctx) => {
    const [a, b, ...rest] = ctx.args;
    const v = String(a || '').toLowerCase();

    if (ctx.isGroup) {
      if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
      const g = ar.grpCfg(ctx.sessionId, ctx.jid);
      if (v === 'on' || v === 'off') {
        g.on = v === 'on'; ar.save(ctx.sessionId);
        return ctx.send({ text: theme.box(g.on ? '✅ ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏɴ' : '❌ ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏғғ', g.on
          ? ['ʙᴏᴛ ʙᴏʟʟᴇ ᴅᴀᴋʟᴇ / ʀᴇᴘʟʏ ᴅɪʟᴇ / ᴍᴇɴᴛɪᴏɴ ᴋᴏʀʟᴇ', 'ʙᴏᴛ ᴋᴀᴛʜᴀ ʙᴏʟʙᴇ! 🤖💬', '', 'ʜɪ · 💋 · ʙᴏᴛ ʟᴀɢʙᴇ — sᴀʙ ᴄʜᴀʟᴜ 😎']
          : ['ʙᴏᴛ ᴇʙᴀʀ ᴄʜᴜᴘ ᴋᴏʀᴇ ᴛʜᴀᴋʙᴇ 🤐']) });
      }
      if (v === 'all' && (b === 'on' || b === 'off')) {
        g.talk = b === 'on' ? 'all' : 'called'; if (b === 'on') g.on = true; ar.save(ctx.sessionId);
        const all = g.talk === 'all';
        return ctx.send({ text: theme.box(all ? '🔥 ᴀʟʟ-ᴍᴇssᴀɢᴇ ᴍᴏᴅᴇ ᴏɴ' : '🧊 ᴀʟʟ-ᴍᴇssᴀɢᴇ ᴍᴏᴅᴇ ᴏғғ', all
          ? ['ɢʀᴏᴜᴘ ᴇʀ ᴘʀᴏᴛɪᴛᴀ ᴋᴀᴛʜᴀʀ ᴜᴘᴏʏᴏɢɪ ʀᴇᴘʟʏ ᴅᴇʙᴏ! 😈', 'ᴋᴀᴋᴀsʜɪ ᴅᴀᴋᴛᴇsᴇ 🥷']
          : ['ᴇʙᴀʀ sʜᴜᴅʜᴜ ᴅᴀᴋʟᴇ / ʀᴇᴘʟʏ ᴅɪʟᴇ / ᴛᴀɢ ᴋᴏʀʟᴇ ʀᴇᴘʟʏ ᴅᴇʙᴏ 😌']) });
      }
      return ctx.send({ text: theme.box('💬 ᴀᴜᴛᴏʀᴇᴘʟʏ', [
        `ɢʀᴏᴜᴘ : ${state(g.on)}`, `ᴀʟʟ ᴍsɢ : ${state((g.talk || 'all') === 'all')}`, '',
        `${ctx.prefix}autoreply on / off`, `${ctx.prefix}autoreply all on / off`]) });
    }

    // private chat — owner only
    if (!ctx.isOwner) return;
    const d = ar.dmCfg(ctx.sessionId);
    if (v === 'on' || v === 'off') {
      d.on = v === 'on'; ar.save(ctx.sessionId);
      return ctx.send({ text: theme.box(d.on ? '✅ ɪɴʙᴏx ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏɴ' : '❌ ɪɴʙᴏx ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏғғ', d.on
        ? [d.text ? 'ᴛᴇxᴛ sᴇᴛ ᴀᴄʜᴇ, ᴋᴀᴜ ɪɴʙᴏx ᴋᴏʀʟᴇ ᴏᴛᴀ ᴊᴀʙᴇ ✅' : `ᴀɢᴇ ${ctx.prefix}autoreply set <ᴛᴇxᴛ> ᴅᴀᴏ!`]
        : ['ɪɴʙᴏx ᴇ ᴀʙᴀʀ ᴄʜᴜᴘ 🤐']) });
    }
    if (v === 'set') {
      const text = ctx.raw.replace(/^\s*set\s*/i, '').trim();
      if (!text) return ctx.send({ text: theme.usageCard(`${ctx.prefix}autoreply set <ʀᴇᴘʟʏ ᴛᴇxᴛ>`) });
      d.text = text.slice(0, 800); ar.save(ctx.sessionId);
      return ctx.send({ text: theme.box('✅ ɪɴʙᴏx ᴛᴇxᴛ sᴇᴛ', [d.text]) });
    }
    return ctx.send({ text: theme.box('💬 ɪɴʙᴏx ᴀᴜᴛᴏʀᴇᴘʟʏ', [
      `sᴛᴀᴛᴜs : ${state(d.on)}`, `ᴛᴇxᴛ : ${d.text || '—'}`, '',
      `${ctx.prefix}autoreply on / off`, `${ctx.prefix}autoreply set <text>`, '(ɢʀᴏᴜᴘ ᴇ ᴄʜᴀʟᴀᴛᴇ ɢʀᴏᴜᴘ ᴇʀ ʙʜɪᴛᴏʀᴇ ᴅᴀᴏ)']) });
  }
};
