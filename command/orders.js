// auto-added: .orders — pending orders (owner)  .orders [all]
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
  name: 'orders',
  alias: ['pendingorders','shoporders'],
  category: 'owner',
  description: 'pending orders (owner)  .orders [all]',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const l = (ctx.args[0] === 'all' ? shop.list() : shop.list('pending')).slice(-15); const st = shop.stats();
  return ctx.send({ text: theme.box('🛒 ' + sc('orders'), ['⏳ ' + st.pending + '  ✅ ' + st.approved + '  💰 ' + st.revenue + ' ' + cur(), '', ...(l.length ? l.flatMap((o) => ['#' + o.id + ' +' + o.buyer + ' — ' + o.planName + ' — ' + o.price + ' (' + o.method + ') [' + o.status + ']', '   🔖 ' + o.trx]) : ['🎉 ' + sc('nothing is waiting')]), '', P + 'approve <id>  •  ' + P + 'reject <id> <reason>']) });
    } catch (e) {
      console.error('[orders]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
