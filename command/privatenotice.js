// .privatenotice on|off — the funny "ʙᴏᴛ ᴘʀɪᴠᴀᴛᴇ" card that strangers get while the bot is in private mode
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const custom = require('../lib/custom');

module.exports = {
  name: 'privatenotice',
  alias: ['privcard', 'privatemsg', 'privnotice'],
  category: 'system',
  description: 'on/off: the "bot private" card shown to non-owners in private mode',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') custom.setPrivateNotice('_global', v === 'on');
    const on = custom.privateNoticeOn();
    return ctx.send({ text: theme.box(on ? '✅ ᴘʀɪᴠᴀᴛᴇ ɴᴏᴛɪᴄᴇ ᴏɴ' : '❌ ᴘʀɪᴠᴀᴛᴇ ɴᴏᴛɪᴄᴇ ᴏғғ', [
      on ? 'ᴘʀɪᴠᴀᴛᴇ ᴍᴏᴅᴇ ᴇ ʙᴀɪʀᴇʀ ʟᴏᴋ ᴄᴏᴍᴍᴀɴᴅ ᴅɪʟᴇ ᴋᴀʀᴅ ᴘᴀʙᴇ 😈' : 'ᴘʀɪᴠᴀᴛᴇ ᴍᴏᴅᴇ ᴇ ʙᴀɪʀᴇʀ ʟᴏᴋ ᴄʜᴜᴘ ᴛʜᴀᴋʙᴇ 🤐',
      '', `${ctx.prefix}privatenotice on / off`]) });
  }
};
