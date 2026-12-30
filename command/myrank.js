// .myrank — your own place in this group (today / week / all time)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');
const activity = require('../lib/activity');
const { ranking } = require('./top');
const { num } = require('../lib/util');

module.exports = {
  name: 'myrank',
  alias: ['rank', 'mystats'],
  category: 'member',
  description: 'your rank & message count in this group',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ could not read group info');
    const g = store.group(ctx.sessionId, ctx.jid);
    const me = num(ctx.sender);
    const row = (period) => {
      const list = ranking(md, activity.counts(g, period));
      const i = list.findIndex((r) => num(r.jid) === me || [r.jid].map(num).includes(me));
      return i < 0 ? '— ' : `#${i + 1} / ${list.length}  (${list[i].n} ᴍsɢ)`;
    };
    return ctx.send({ text: theme.box('📈 ʏᴏᴜʀ ʀᴀɴᴋ', [`ᴜsᴇʀ : @${me}`, '', `ᴛᴏᴅᴀʏ : ${row('today')}`, `ᴛʜɪs ᴡᴇᴇᴋ : ${row('week')}`, `ᴀʟʟ ᴛɪᴍᴇ : ${row('all')}`, '', 'ᴀʀᴏ ᴄʜᴀᴛ ᴋᴏʀᴏ, ᴛᴏᴘ ᴇ ᴜᴛʜᴏ! 🚀']), mentions: [ctx.sender] });
  }
};
