// .aigroup on|off|<persona style>|reset — owner/group-admin: this group's AI settings
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc } = require('../lib/util');

module.exports = {
  name: 'aigroup',
  alias: ['groupai', 'aisettings'],
  category: 'ai',
  description: 'owner/admin: turn this group\'s AI on/off or set its persona  .aigroup on|off|<style>|reset',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!ctx.isOwner && !(await perm.senderAdmin(ctx))) return ctx.reply(`⛔ ${sc('only group admins can change this')}`);
    const arg = ctx.raw.trim();
    const g = mem.group(ctx.jid);
    if (!arg) return ctx.send({ text: theme.box('🤖 ' + sc('group ai'), [`${sc('status')}: ${g.aiEnabled !== false ? '🟢 on' : '🔴 off'}`, `${sc('persona')}: ${g.persona || sc('default')}`, '', ctx.prefix + 'aigroup on', ctx.prefix + 'aigroup off', ctx.prefix + 'aigroup funny bangla friend', ctx.prefix + 'aigroup reset']) });
    const low = arg.toLowerCase();
    if (low === 'on' || low === 'off') { mem.setGroupEnabled(ctx.jid, low === 'on'); return ctx.reply(`✅ ${sc('group ai is now')} ${low}`); }
    if (low === 'reset') { mem.setGroupPersona(ctx.jid, ''); return ctx.reply('✅ ' + sc('group persona reset to default')); }
    mem.setGroupPersona(ctx.jid, arg);
    return ctx.reply('✅ ' + sc('group persona saved'));
  }
};
