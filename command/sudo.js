const config = require('../config');
const sudo = require('../lib/sudo');
const { num } = require('../lib/util');

module.exports = {
  name: 'sudo',
  alias: ['sudolist', 'addsudo', 'delsudo'],
  category: 'owner',
  description: 'manage trusted sudo numbers',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const sub = (ctx.args[0] || '').toLowerCase();
    const raw = ctx.args[1] || ctx.args[0] || '';
    if (!sub || sub === 'list') return ctx.reply('🛡️ Sudo numbers:\n' + (sudo.all().map((n, i) => `${i + 1}. +${n}`).join('\n') || '—'));
    if (!['add', 'remove', 'del'].includes(sub)) return ctx.reply(`Usage: ${ctx.prefix}sudo add <number> | ${ctx.prefix}sudo remove <number> | ${ctx.prefix}sudo list`);
    const n = String(raw).replace(/\D/g, '');
    if (!config.isOwnerNumber(n) && n === num(ctx.sender)) return ctx.reply('⚠️ owner number is already trusted');
    const ok = sub === 'add' ? sudo.add(n) : sudo.remove(n);
    return ctx.reply(ok ? `✅ ${sub === 'add' ? 'Sudo added' : 'Sudo removed'}: +${n}` : '⚠️ invalid or not found number');
  }
};
