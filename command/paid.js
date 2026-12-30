// auto-added: .paid — tell the bot you paid  .paid <plan> <TrxID> [bkash|nagad|rocket]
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
  name: 'paid',
  alias: ['order','payment','trx'],
  category: 'premium',
  description: 'tell the bot you paid  .paid <plan> <TrxID> [bkash|nagad|rocket]',
  run: async (ctx) => {
    try {
  const [planId, trx, method] = ctx.args;
  if (!planId || !trx) return ctx.reply(theme.usageCard(P + 'paid <plan> <TrxID> [bkash|nagad|rocket]\n' + sc('plans') + ': ' + shop.plans().map((p) => p.id).join(', ')));
  const r = shop.create({ from: ctx.sender, name: ctx.pushName || '', planId, trx, method: (method || '').toLowerCase(), where: ctx.jid, isGroup: ctx.isGroup });
  if (r.error) return ctx.reply('❌ ' + sc(r.error));
  const o = r.order;
  require('../lib/monitor').notify('PREMIUM', 'New order #' + o.id + ' is waiting (.orders)', 'order' + o.id);
  return ctx.send({ text: theme.box('🧾 ' + sc('order received') + ' #' + o.id, ['📦 ' + o.planName, '💰 ' + o.price + ' ' + cur() + ' • ' + o.method, '🔖 ' + o.trx, '', '⏳ ' + sc('the owner is checking your payment — you will be notified here'), P + 'myorders  ➜  ' + sc('status')]) });
    } catch (e) {
      console.error('[paid]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
