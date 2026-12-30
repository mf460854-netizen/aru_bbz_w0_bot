// auto-added: .tickets — list open tickets (owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'tickets',
  alias: ['alltickets','openreports'],
  category: 'owner',
  description: 'list open tickets (owner)',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const l = require('../lib/tickets').open().slice(-15);
  if (!l.length) return ctx.reply('🎉 ' + sc('no open tickets'));
  return ctx.send({ text: theme.box('🎫 ' + sc('open tickets') + ' (' + l.length + ')', l.flatMap((t) => ['#' + t.id + ' @' + num(t.from), t.text.slice(0, 120), ''])), mentions: l.map((t) => t.from) });
    } catch (e) {
      console.error('[tickets]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
