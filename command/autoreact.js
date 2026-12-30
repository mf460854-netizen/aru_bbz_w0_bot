// .autoreact on|off · .autoreact set 😂 ❤️ 🔥 · .autoreact reset  (owner)
// The bot reacts to everybody's messages with an emoji that fits the text (laugh -> 😂, love -> ❤️ ...).
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const autos = require('../lib/autos');

module.exports = {
  name: 'autoreact',
  alias: ['autoreaction', 'areact'],
  category: 'system',
  description: 'react to every message automatically (owner)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const v = String(ctx.args[0] || '').toLowerCase();
    if (v === 'on' || v === 'off') autos.set(ctx.sessionId, 'react', v === 'on');
    else if (v === 'set') {
      const list = ctx.args.slice(1).join(' ').match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu) || [];
      if (!list.length) return ctx.send({ text: theme.usageCard(`${ctx.prefix}autoreact set 😂 ❤️ 🔥`) });
      autos.set(ctx.sessionId, 'reactEmojis', list.slice(0, 20)); autos.set(ctx.sessionId, 'react', true);
    } else if (v === 'reset') autos.set(ctx.sessionId, 'reactEmojis', []);
    const on = Boolean(autos.get(ctx.sessionId, 'react'));
    const custom = autos.get(ctx.sessionId, 'reactEmojis') || [];
    return ctx.send({ text: theme.box(on ? '✅ ᴀᴜᴛᴏʀᴇᴀᴄᴛ ᴏɴ' : '❌ ᴀᴜᴛᴏʀᴇᴀᴄᴛ ᴏғғ', [
      on ? 'sᴀʙᴀʀ ᴍᴇssᴀɢᴇ ᴇ ʀᴇᴀᴄᴛ ᴅᴇʙᴏ! 😍🔥' : 'ʀᴇᴀᴄᴛ ʙᴀɴᴅʜᴏ 🤐',
      `ᴇᴍᴏᴊɪs : ${custom.length ? custom.join(' ') : 'ᴀᴜᴛᴏ (ᴍᴇssᴀɢᴇ ᴀɴᴜʏᴀʏɪ)'}`, '',
      `${ctx.prefix}autoreact on / off`, `${ctx.prefix}autoreact set 😂 ❤️ 🔥`, `${ctx.prefix}autoreact reset`]) });
  }
};
