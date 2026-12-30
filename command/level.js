// .level — your XP, level and progress bar in this group
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const xp = require('../lib/xp');
const { num } = require('../lib/util');

const bar = (into, need) => { const pct = need ? Math.min(1, into / need) : 1; const n = Math.round(pct * 10); return '█'.repeat(n) + '░'.repeat(10 - n) + ` ${Math.round(pct * 100)}%`; };

module.exports = {
  name: 'level',
  alias: ['lvl', 'xp'],
  category: 'member',
  description: 'your XP / level in this group',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const me = num(ctx.sender);
    const r = xp.info(ctx.sessionId, ctx.jid, me);
    return ctx.send({ text: theme.box('⭐ ʟᴇᴠᴇʟ', [
      `ᴜsᴇʀ : @${me}`, `ʟᴇᴠᴇʟ : ${r.level}`, `xᴘ : ${r.xp}`,
      `ᴘʀᴏɢʀᴇss : ${bar(r.into, r.need)}`, `ɴᴇxᴛ ʟᴇᴠᴇʟ : ${Math.max(0, r.need - r.into)} xᴘ ᴍᴏʀᴇ`,
      '', `ᴄʜᴀᴛ ᴋᴏʀᴏ, xᴘ ʙᴀᴅʙᴇ! ${ctx.prefix}daily ᴅɪʏᴇ ʙᴏɴᴜs ɴᴀᴏ 🎁`
    ]), mentions: [ctx.sender] });
  }
};
