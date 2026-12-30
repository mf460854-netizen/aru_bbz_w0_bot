// auto-added: .reject — reject an order  .reject <id> [reason]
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
  name: 'reject',
  alias: ['rejectorder','decline'],
  category: 'owner',
  description: 'reject an order  .reject <id> [reason]',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const r = shop.reject(ctx.args[0], ctx.sender, ctx.args.slice(1).join(' ')); if (r.error) return ctx.reply('❌ ' + sc(r.error));
  const o = r.order;
  ctx.sock.sendMessage(o.from, { text: theme.box('❌ ' + sc('order rejected') + ' #' + o.id, [o.reason ? sc('reason') + ': ' + o.reason : sc('payment could not be verified'), '', sc('contact the owner if this is a mistake') + ': ' + P + 'owner']) }).catch(() => {});
  return ctx.reply('✅ ' + sc('rejected') + ' #' + o.id);
    } catch (e) {
      console.error('[reject]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
