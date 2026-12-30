// .groupsjid — in the bot's inbox (DM), list every group the bot is in with name + jid.
const { num } = require('../lib/util');

module.exports = {
  name: 'groupsjid',
  category: 'group',
  description: 'list all groups (name + jid) the bot is in — DM only',
  run: async (ctx) => {
    if (ctx.isGroup) return ctx.reply('📩 use this in the bot inbox (DM), not in a group');
    try {
      const all = Object.values(await ctx.sock.groupFetchAllParticipating());
      if (!all.length) return ctx.reply('⚠️ the bot is not in any group');
      const lines = ['╭━「 📋 GROUPS 」', '┃'];
      all.forEach((g, i) => {
        lines.push(`┃ ${i + 1}. ${g.subject || '-'}`);
        lines.push(`┃    ↳ ${g.id}`);
      });
      lines.push('┃', `╰━ total: ${all.length}`);
      return ctx.reply(lines.join('\n'));
    } catch (e) { return ctx.reply('⚠️ ' + e.message); }
  }
};
