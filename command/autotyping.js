// .autotyping on|off — show typing for 6s on every message (sends nothing) (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autotyping',
  alias: ['autot', 'typing'],
  category: 'system',
  description: 'show typing for 6s on every message (sends nothing)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'typing', v === 'on');
    const on = Boolean(autos.get(ctx.sessionId, 'typing'));
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏᴛʏᴘɪɴɢ ᴏɴ' : '❌ ᴀᴜᴛᴏᴛʏᴘɪɴɢ ᴏғғ', [on ? 'ᴘʀᴏᴛʏᴇᴋ ᴍᴇssᴀɢᴇ ᴇ 6s ᴛʏᴘɪɴɢ... ᴅᴇᴋʜᴀʙᴏ, ᴋɪɴᴛᴜ ᴋɪᴄʜᴜ ᴘᴀᴛʜᴀʙᴏ ɴᴀ ⌨️😈' : 'ʙᴀɴᴅʜᴏ ᴋᴏʀᴇ ᴅɪʟᴀᴍ 🤐', '', `${ctx.prefix}autotyping on / off`]) });
  }
};
