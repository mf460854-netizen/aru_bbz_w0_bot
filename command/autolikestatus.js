// .autolikestatus on|off — automatically like (react to) everybody’s status (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autolikestatus',
  alias: ['likestatus', 'autoreactstatus'],
  category: 'system',
  description: 'automatically like (react to) everybody’s status',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'likeStatus', v === 'on');
    const on = Boolean(autos.get(ctx.sessionId, 'likeStatus'));
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏ ʟɪᴋᴇ sᴛᴀᴛᴜs ᴏɴ' : '❌ ᴀᴜᴛᴏ ʟɪᴋᴇ sᴛᴀᴛᴜs ᴏғғ', [on ? 'sᴀʙᴀʀ sᴛᴀᴛᴜs ᴇ ʟɪᴋᴇ ᴅᴇʙᴏ ❤️' : 'ʙᴀɴᴅʜᴏ ᴋᴏʀᴇ ᴅɪʟᴀᴍ 🤐', '', `${ctx.prefix}autolikestatus on / off`]) });
  }
};
