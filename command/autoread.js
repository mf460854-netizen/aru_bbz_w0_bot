// .autoread on|off — mark every incoming message as read (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autoread',
  alias: ['autoseen'],
  category: 'system',
  description: 'mark every incoming message as read',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'read', v === 'on');
    const on = Boolean(autos.get(ctx.sessionId, 'read'));
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏʀᴇᴀᴅ ᴏɴ' : '❌ ᴀᴜᴛᴏʀᴇᴀᴅ ᴏғғ', [on ? 'sᴀʙ ᴍᴇssᴀɢᴇ ʙʟᴜᴇ ᴛɪᴄᴋ ʜᴏʙᴇ ✔️✔️' : 'ʙᴀɴᴅʜᴏ ᴋᴏʀᴇ ᴅɪʟᴀᴍ 🤐', '', `${ctx.prefix}autoread on / off`]) });
  }
};
