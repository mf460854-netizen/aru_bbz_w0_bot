// auto-added web view: .wallet2 — your coins wallet + richest list (web-view)
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'wallet2',
  alias: ['coinsweb','webwallet'],
  category: 'economy',
  description: 'your coins wallet + richest list (web-view)',
  run: async (ctx) => {
    try {
  const eco = require('../lib/economy'); const me = num(ctx.sender); const u = eco.user(me); const top = eco.top(10); const name = webcmd.botName(ctx);
  const page = () => pages.infoPage({ botName: name, icon: '🪙', title: 'Wallet', sub: '@' + me, pills: ['streak ' + (u.streak || 0) + ' days'],
    sections: [
      { title: 'Balance', big: [{ id: 'cn', l: 'TOTAL COINS', v: u.coins + u.bank, u: '🪙' }], tiles: [{ i: '👛', v: eco.fmt(u.coins), l: 'WALLET' }, { i: '🏦', v: eco.fmt(u.bank), l: 'BANK (SAFE)' }] },
      { title: '🏆 Richest', lines: top.length ? top.map((x, i) => [['🥇', '🥈', '🥉'][i] || (i + 1) + '.', '+' + x.id + '  —  ' + eco.fmt(x.total), i < 3 ? 'gold' : '']) : [['nobody yet', '—']] }
    ], buttons: [B('work'), B('coindaily'), B('slots 100'), B('rob'), B('deposit all'), B('richest')] });
  return webcmd.reply(ctx, page, '🪙 ᴡᴀʟʟᴇᴛ', ['wallet: ' + eco.fmt(u.coins), 'bank: ' + eco.fmt(u.bank)]);
    } catch (e) {
      console.error('[wallet2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
