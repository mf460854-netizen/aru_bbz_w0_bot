// auto-added: .report — send a problem / idea to the bot owners  .report <message>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'report',
  alias: ['ticket','feedback'],
  category: 'member',
  description: 'send a problem / idea to the bot owners  .report <message>',
  run: async (ctx) => {
    try {
  const tickets = require('../lib/tickets'); const config = require('../config');
  const text = ctx.raw.trim(); if (text.length < 5) return ctx.reply(theme.usageCard(ctx.prefix + 'report <your message>'));
  const tk = tickets.add({ from: ctx.sender, name: ctx.pushName || '', text, where: ctx.isGroup ? ctx.jid : 'dm' });
  require('../lib/monitor').notify('TICKET', 'New ticket #' + tk.id + ' (read it with .tickets)', 'tk' + tk.id);
  return ctx.send({ text: theme.box('🎫 ' + sc('ticket sent'), ['#' + tk.id, sc('the owners will answer you here soon')]) });
    } catch (e) {
      console.error('[report]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
