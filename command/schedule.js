// .schedule add 09:00 <message>   ·   .schedule list   ·   .schedule del <n>   (group admin / owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const sch = require('../lib/scheduler');

module.exports = {
  name: 'schedule',
  alias: ['autosched', 'dailymsg'],
  category: 'group',
  description: 'daily recurring auto-message (HH:MM)',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const [sub, time, ...rest] = ctx.args;
    const v = String(sub || '').toLowerCase();
    if (v === 'add') {
      const m = String(time || '').match(sch.HHMM);
      const text = rest.join(' ').trim();
      if (!m || !text) return ctx.send({ text: theme.usageCard(`${ctx.prefix}schedule add 09:00 ɢᴏᴏᴅ ᴍᴏʀɴɪɴɢ ᴇᴠᴇʀʏᴏɴᴇ!`) });
      const job = sch.add(ctx.sock, ctx.sessionId, ctx.jid, Number(m[1]), Number(m[2]), text);
      return ctx.send({ text: theme.box('✅ sᴄʜᴇᴅᴜʟᴇᴅ', [`ᴛɪᴍᴇ : ${time} (ᴅᴀɪʟʏ)`, `ᴛᴇxᴛ : ${text.slice(0, 80)}`]) });
    }
    if (v === 'del' || v === 'remove') {
      const gone = sch.remove(ctx.sessionId, ctx.jid, Number(rest[0] || time) - 1);
      return ctx.send({ text: gone ? theme.box('🗑 ʀᴇᴍᴏᴠᴇᴅ', [`${String(gone.hh).padStart(2,'0')}:${String(gone.mm).padStart(2,'0')} — ${gone.text.slice(0, 60)}`]) : theme.box('⚠️', ['ɴᴏᴛ ғᴏᴜɴᴅ']) });
    }
    const list = sch.list(ctx.sessionId, ctx.jid);
    return ctx.send({ text: theme.box('📅 sᴄʜᴇᴅᴜʟᴇᴅ ᴍᴇssᴀɢᴇs', list.length ? list.map((j, i) => `${i + 1}. ${String(j.hh).padStart(2,'0')}:${String(j.mm).padStart(2,'0')} — ${j.text.slice(0, 50)}`) : ['ᴇᴍᴘᴛʏ', '', `${ctx.prefix}schedule add 09:00 <ᴛᴇxᴛ>`]) });
  }
};
