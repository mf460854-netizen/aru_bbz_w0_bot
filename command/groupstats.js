// .groupstats — numbers of the group at a glance
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');
const activity = require('../lib/activity');
const { ranking } = require('./top');
const { num } = require('../lib/util');

module.exports = {
  name: 'groupstats',
  alias: ['gstats', 'gstat'],
  category: 'member',
  description: 'group numbers: members, admins, messages, top talker',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ could not read group info');
    const g = store.group(ctx.sessionId, ctx.jid);
    const admins = md.participants.filter((p) => p.admin).length;
    const sum = (c) => [...c.values()].reduce((a, b) => a + b, 0);
    const today = activity.counts(g, 'today'), week = activity.counts(g, 'week'), all = activity.counts(g, 'all');
    const top = ranking(md, today)[0] || ranking(md, week)[0] || ranking(md, all)[0];
    const lines = [
      `ɴᴀᴍᴇ : ${md.subject || '—'}`,
      `ᴍᴇᴍʙᴇʀs : ${md.participants.length}`,
      `ᴀᴅᴍɪɴs : ${admins}`,
      '',
      `ᴍsɢ ᴛᴏᴅᴀʏ : ${sum(today)}`,
      `ᴍsɢ ᴡᴇᴇᴋ : ${sum(week)}`,
      `ᴍsɢ ᴀʟʟ : ${sum(all)}`,
      ...(top ? ['', `🏆 ᴛᴏᴘ ᴛᴀʟᴋᴇʀ : @${num(top.jid)} (${top.n})`] : []),
      '',
      'ɢʀᴏᴜᴘ ᴇʀ ᴋᴏᴛʜᴀ sᴀʙ ᴍᴏᴜᴛʜᴏsᴛʜᴏ! 📊🥷'
    ];
    return ctx.send({ text: theme.box('📊 ɢʀᴏᴜᴘ sᴛᴀᴛs', lines), mentions: top ? [top.jid] : [] });
  }
};
