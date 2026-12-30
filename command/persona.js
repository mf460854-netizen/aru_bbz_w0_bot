// auto-added: .persona — give the AI a personality  .persona <style> | reset
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'persona',
  alias: ['aipersona','setpersona'],
  category: 'ai',
  description: 'give the AI a personality  .persona <style> | reset',
  run: async (ctx) => {
    try {
  const t = ctx.raw.trim();
  if (!t) return ctx.send({ text: theme.box('🎭 ' + sc('persona'), [mem.user(key(ctx)).persona || sc('default'), '', ctx.prefix + 'persona funny bangla friend', ctx.prefix + 'persona reset']) });
  mem.setPersona(key(ctx), t.toLowerCase() === 'reset' ? '' : t);
  return ctx.reply('✅ ' + sc('persona saved') + (t.toLowerCase() === 'reset' ? ' (' + sc('default') + ')' : ''));
    } catch (e) {
      console.error('[persona]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
