// .autoviewstatus on|off — automatically view everybody’s status (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autoviewstatus',
  alias: ['viewstatus', 'autoseenstatus'],
  category: 'system',
  description: 'automatically view everybody’s status',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'viewStatus', v === 'on');
    const on = Boolean(autos.get(ctx.sessionId, 'viewStatus'));
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏ ᴠɪᴇᴡ sᴛᴀᴛᴜs ᴏɴ' : '❌ ᴀᴜᴛᴏ ᴠɪᴇᴡ sᴛᴀᴛᴜs ᴏғғ', [on ? 'sᴀʙᴀʀ sᴛᴀᴛᴜs ᴅᴇᴋʜʙᴏ 👀' : 'ʙᴀɴᴅʜᴏ ᴋᴏʀᴇ ᴅɪʟᴀᴍ 🤐', '', `${ctx.prefix}autoviewstatus on / off`]) });
  }
};
