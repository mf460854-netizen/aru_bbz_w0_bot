// .profile2 — your card (web view): coins, level / xp in this group, premium, quiz points, orders.
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
module.exports = {
  name: 'profile2',
  alias: ['me2', 'card2', 'myprofile'],
  category: 'info',
  description: 'your profile card (web view)',
  run: async (ctx) => {
    const me = num(ctx.sender); const name = webcmd.botName(ctx);
    const eco = require('../lib/economy').user(me);
    const prem = require('../lib/premium'); const pdb = prem.db();
    const until = pdb.users[me] || 0;
    let xp = { xp: 0, level: 0, into: 0, need: 1 };
    try { if (ctx.isGroup) xp = require('../lib/xp').info(ctx.sessionId, ctx.jid, me); } catch (_) {}
    let quiz = 0; try { const c = require('../lib/contest').board(ctx.jid, 200).find((x) => x.id === me); quiz = c ? c.pts : 0; } catch (_) {}
    const orders = (() => { try { return require('../lib/shop').mine(me).length; } catch (_) { return 0; } })();
    const page = () => pages.infoPage({ botName: name, icon: '🪪', title: '+' + me, sub: ctx.isOwner ? '👑 owner' : 'member', pills: [until > Date.now() ? '💎 premium ' + prem.leftText(until) : 'free plan', 'level ' + xp.level],
      sections: [
        { title: 'Wallet', tiles: [{ i: '👛', v: String(eco.coins), l: 'COINS' }, { i: '🏦', v: String(eco.bank), l: 'BANK' }, { i: '🔥', v: String(eco.streak || 0), l: 'DAILY STREAK' }, { i: '🧠', v: String(quiz), l: 'QUIZ POINTS (WEEK)' }] },
        ...(ctx.isGroup ? [{ title: 'Level in this group', bars: [{ l: 'LEVEL ' + xp.level, p: (xp.into / Math.max(1, xp.need)) * 100, t: xp.into + ' / ' + xp.need + ' xp', c: '#38bdf8,#6366f1' }] }] : []),
        { title: 'Account', rows: [['Premium', until > Date.now() ? 'active — ' + prem.leftText(until) : 'not active'], ['Orders', String(orders)]] }
      ],
      buttons: [{ label: '💎 ' + config.prefix + 'buy2', copy: config.prefix + 'buy2' }, { label: '🪙 ' + config.prefix + 'work', copy: config.prefix + 'work' }, { label: '🧠 ' + config.prefix + 'quiz', copy: config.prefix + 'quiz' }] });
    return webcmd.reply(ctx, page, '🪪 ᴘʀᴏғɪʟᴇ', [`coins ${eco.coins} • bank ${eco.bank}`, `level ${xp.level}`, until > Date.now() ? 'premium ' + prem.leftText(until) : 'free']);
  }
};
