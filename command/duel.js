// .duel @user <bet> — challenge someone to rock-paper-scissors for coins. Both players react 🪨📄✂️ to the challenge
// message within 20 seconds; the bot reveals the result and moves the coins automatically.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const duel = require('../lib/duel');
const eco = require('../lib/economy');
const { sc, num } = require('../lib/util');
module.exports = {
  name: 'duel',
  alias: ['rps', 'coinduel'],
  category: 'game',
  description: 'challenge someone to rock-paper-scissors for coins  .duel @user <bet>',
  run: async (ctx) => {
    if (!perm.group(ctx)) return ctx.reply('ℹ️ ' + sc('use this in a group'));
    const to = eco.targetOf(ctx); const me = num(ctx.sender);
    const bet = eco.amountOf(ctx.args.find((a) => /^\d|all|half/i.test(a)) || '0', eco.user(me).coins);
    if (!to || to === me) return ctx.reply(theme.usageCard(ctx.prefix + 'duel @user <bet>'));
    if (bet && (bet > eco.user(me).coins || bet > eco.user(to).coins)) return ctx.reply('❌ ' + sc('one of you does not have enough coins for that bet'));
    if (duel.pending.has(ctx.jid)) return ctx.reply('⏳ ' + sc('a duel is already running in this group, wait for it to finish'));
    const msg = await ctx.sock.sendMessage(ctx.jid, { text: theme.box('⚔️ ' + sc('duel'), ['@' + me + ' ' + sc('vs') + ' @' + to, bet ? '💰 ' + eco.fmt(bet) + ' ' + sc('coins on the line') : sc('for fun'), '', sc('both react below within 20s'), '🪨 rock   📄 paper   ✂️ scissors']), mentions: [ctx.sender, to + '@s.whatsapp.net'] }, { quoted: ctx.msg });
    for (const e of ['🪨', '📄', '✂️']) await ctx.sock.sendMessage(ctx.jid, { react: { text: e, key: msg.key } }).catch(() => {});
    const d = duel.start({ jid: ctx.jid, a: me, b: to, bet });
    if (!d) return;
    d.onTimeout = () => ctx.sock.sendMessage(ctx.jid, { text: '⌛ ' + sc('duel cancelled — someone did not react in time') }).catch(() => {});
  }
};
