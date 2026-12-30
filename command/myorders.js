// auto-added: .myorders — your orders and their status
const shop = require('../lib/shop');
const theme = require('../lib/theme');
const config = require('../config');
const { sc, num } = require('../lib/util');
const P = config.prefix;
const cur = () => shop.currency();
const payLines = () => { const p = shop.pay(); const r = Object.entries(p).filter(([, v]) => v).map(([k, v]) => '💳 ' + k + ' : ' + v); return r.length ? r : ['⚠️ ' + sc('payment numbers are not set yet — ask the owner')]; };
const planLines = () => shop.plans().map((p) => (p.type === 'group' ? '👥 ' : '👤 ') + p.id + ' — ' + p.name + ' — ' + p.price + ' ' + cur());
const ownersDM = () => config.ownerNumbers.slice(0, 3).map((n) => n + '@s.whatsapp.net');

module.exports = {
  name: 'myorders',
  alias: ['orders2','mypurchases'],
  category: 'premium',
  description: 'your orders and their status',
  run: async (ctx) => {
    try {
  const l = shop.mine(ctx.sender); if (!l.length) return ctx.reply('ℹ️ ' + sc('you have no orders') + '  ➜  ' + P + 'buy');
  const icon = { pending: '⏳', approved: '✅', rejected: '❌' };
  return ctx.send({ text: theme.box('📦 ' + sc('my orders'), l.flatMap((o) => ['#' + o.id + ' ' + icon[o.status] + ' ' + o.planName + ' — ' + o.price + ' ' + cur(), o.status === 'rejected' && o.reason ? '   ' + sc('reason') + ': ' + o.reason : '']).filter(Boolean)) });
    } catch (e) {
      console.error('[myorders]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
