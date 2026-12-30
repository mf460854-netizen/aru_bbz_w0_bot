// auto-added: .approve — approve an order and start premium  .approve <id>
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
  name: 'approve',
  alias: ['approveorder','accept'],
  category: 'owner',
  description: 'approve an order and start premium  .approve <id>',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const r = shop.approve(ctx.args[0], ctx.sender); if (r.error) return ctx.reply('❌ ' + sc(r.error));
  const o = r.order;
  ctx.sock.sendMessage(o.from, { text: theme.box('💎 ' + sc('premium activated'), ['#' + o.id + ' — ' + o.planName, '⏳ ' + o.days + ' ' + sc('days'), '', sc('thank you for supporting the bot') + ' ♥']) }).catch(() => {});
  if (o.where) ctx.sock.sendMessage(o.where, { text: '💎 ' + sc('this group is now premium for') + ' ' + o.days + ' ' + sc('days') }).catch(() => {});
  return ctx.reply('✅ ' + sc('order approved') + ' #' + o.id + ' (+' + o.buyer + ')');
    } catch (e) {
      console.error('[approve]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
