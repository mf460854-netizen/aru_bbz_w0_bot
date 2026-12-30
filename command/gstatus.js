// .gstatus <text>[,color]  or reply to image / video / audio  — posts a GROUP STATUS (group admins + owners).
// .gstatus <groupjid>,<text>[,color]  from the owner's DM posts into another group.
const perm = require('../lib/perm');
const groups = require('../lib/group');
const gs = require('../lib/gstatus');
const status = require('../lib/status');
const { sc } = require('../lib/util');

module.exports = {
  name: 'gstatus',
  alias: ['groupstatus', 'gcstatus', 'gsstatus'],
  category: 'status',
  description: 'post a group status (text / reply to media)',
  run: async (ctx) => {
    const react = (e) => ctx.sock.sendMessage(ctx.jid, { react: { text: e, key: ctx.msg.key } }).catch(() => {});
    let target = ctx.jid;
    let text = ctx.raw.trim();
    let color;

    // owner may target another group:  .gstatus 1203...@g.us,hello,red
    const m = text.match(/^(\d[\d-]*@g\.us)\s*,?\s*(.*)$/s);
    if (m) { if (!ctx.isOwner) return; target = m[1]; text = m[2].trim(); }
    else if (!ctx.isGroup) return ctx.reply(`ℹ️ ${sc('use this in a group (or: .gstatus groupjid,text)')}`);

    if (!ctx.isOwner && !(await perm.senderAdmin(ctx))) return ctx.reply(`⛔ ${sc('only group admins can post a group status')}`);

    // "text,color"
    const parts = text.split(',').map((x) => x.trim());
    if (parts.length > 1 && gs.COLORS[parts[parts.length - 1].toLowerCase()]) { color = gs.COLORS[parts.pop().toLowerCase()]; text = parts.join(', '); }

    const file = await gs.pickMedia(ctx);
    if (!file && !text) {
      return ctx.reply(`📢 ${sc('usage')}:\n${ctx.prefix}gstatus hello everyone\n${ctx.prefix}gstatus hello,red\n${ctx.prefix}gstatus  (${sc('reply to a photo / video / audio')})\n\n🎨 ${Object.keys(gs.COLORS).join(', ')}`);
    }
    await react('⏳');
    try {
      const id = await gs.post(ctx.sock, target, { text: text || '', color, file });
      status.add(id);
      await react('✅');
      return ctx.reply(`✅ ${sc('group status posted')}`);
    } catch (e) {
      console.error('[gstatus]', e.message);
      await react('❌');
      return ctx.reply(`❌ ${sc('could not post the group status')}: ${e.message}\n${sc('make sure the bot is in the group and your whatsapp library supports group status')}`);
    }
  }
};
