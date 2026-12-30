// .top [today|week|all] [count] — leaderboard of the most active members (counts EVERY message, not just commands)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const groups = require('../lib/group');
const store = require('../lib/store');
const activity = require('../lib/activity');
const { num } = require('../lib/util');

const MEDAL = ['🥇', '🥈', '🥉'];
const bar = (v, max) => '█'.repeat(Math.max(1, Math.round((v / (max || 1)) * 8))).padEnd(8, '░');
const LABEL = { today: 'ᴛᴏᴅᴀʏ', week: 'ᴛʜɪs ᴡᴇᴇᴋ', all: 'ᴀʟʟ ᴛɪᴍᴇ' };

// current members only, each with the total of every id (number / lid) the member is known by
const ranking = (md, counts) => md.participants.map((p) => {
  const ids = [...new Set([p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(num))];
  return { jid: p.id, n: ids.reduce((s, i) => s + (counts.get(i) || 0), 0) };
}).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);

module.exports = {
  name: 'top',
  alias: ['topmembers', 'topmember', 'leaderboard', 'toptalkers', 'activemembers', 'active'],
  category: 'member',
  description: 'most active members (today / week / all)',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ could not read group info');
    const period = ['today', 'week', 'all'].find((p) => ctx.args.includes(p)) || 'all';
    const limit = Math.min(25, Math.max(3, Number(ctx.args.find((a) => /^\d+$/.test(a))) || 10));
    const g = store.group(ctx.sessionId, ctx.jid);
    const ranked = ranking(md, activity.counts(g, period));
    if (!ranked.length) return ctx.send({ text: theme.box('🏆 ᴛᴏᴘ ᴍᴇᴍʙᴇʀs', ['ᴀᴇᴋʜᴏɴᴏ ᴋᴇᴜ ᴋɪᴄʜᴜ ʙᴏʟᴇɴɪ 😴', 'ᴄʜᴀᴛ ᴋᴏʀᴏ, ᴛᴀʜᴏʟᴇ ʟɪsᴛ ʙᴀɴᴀʙᴏ! 🥷']) });
    const total = ranked.reduce((s, r) => s + r.n, 0);
    const top = ranked.slice(0, limit);
    const lines = [`ɢʀᴏᴜᴘ : ${md.subject || '—'}`, `ᴘᴇʀɪᴏᴅ : ${LABEL[period]}`, `ᴍᴇssᴀɢᴇs : ${total}`, ''];
    top.forEach((r, i) => lines.push(`${MEDAL[i] || String(i + 1).padStart(2, '0') + '.'} @${num(r.jid)} ➜ ${r.n}`, `     ${bar(r.n, top[0].n)} ${Math.round((r.n / total) * 100)}%`));
    lines.push('', `${ctx.prefix}top today · ${ctx.prefix}top week · ${ctx.prefix}top all 20`, 'ᴋᴀᴋᴀsʜɪ sᴀʙ ɢᴜɴᴄʜᴇ! 🥷📊');
    return ctx.send({ text: theme.box('🏆 ᴛᴏᴘ ᴍᴇᴍʙᴇʀs', lines), mentions: top.map((r) => r.jid) });
  }
};
module.exports.ranking = ranking;
