// .daily — once every 20 hours: a bonus XP reward
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const xp = require('../lib/xp');
const { num } = require('../lib/util');

const clock = (ms) => { const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000); return `${h}ʜ ${m}ᴍ`; };

module.exports = {
  name: 'daily',
  alias: ['dailybonus', 'claim'],
  category: 'member',
  description: 'claim your daily XP bonus',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const me = num(ctx.sender);
    const r = xp.daily(ctx.sessionId, ctx.jid, me);
    if (!r.ok) return ctx.send({ text: theme.box('⏳ ᴀʙᴀʀ ᴘᴏʀᴇ ᴀᴇsᴏ', [`ᴀᴘᴇᴋsʜᴀ ᴋᴏʀᴏ : ${clock(r.waitMs)}`, '', 'ᴇᴋᴅɪɴᴇ ᴇᴋʙᴀʀ ɪ ᴘᴀᴏʏᴀ ᴊᴀʏ! ⏰']) });
    return ctx.send({ text: theme.box('🎁 ᴅᴀɪʟʏ ʙᴏɴᴜs', [`@${me}`, `+${r.bonus} xᴘ`, `ʟᴇᴠᴇʟ : ${r.level}`, `ᴛᴏᴛᴀʟ xᴘ : ${r.xp}`, '', 'ᴋᴀʟ ᴀʙᴀʀ ᴇsᴏ! 🥷'] ), mentions: [ctx.sender] });
  }
};
