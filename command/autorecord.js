// .autorecord on|off — show recording for 6s on every message (sends nothing) (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autorecord',
  alias: ['autorec', 'recording'],
  category: 'system',
  description: 'show recording for 6s on every message (sends nothing)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'recording', v === 'on');
    const on = Boolean(autos.get(ctx.sessionId, 'recording'));
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏʀᴇᴄᴏʀᴅ ᴏɴ' : '❌ ᴀᴜᴛᴏʀᴇᴄᴏʀᴅ ᴏғғ', [on ? 'ᴘʀᴏᴛʏᴇᴋ ᴍᴇssᴀɢᴇ ᴇ 6s ʀᴇᴄᴏʀᴅɪɴɢ... ᴅᴇᴋʜᴀʙᴏ 🎙️' : 'ʙᴀɴᴅʜᴏ ᴋᴏʀᴇ ᴅɪʟᴀᴍ 🤐', '', `${ctx.prefix}autorecord on / off`]) });
  }
};
