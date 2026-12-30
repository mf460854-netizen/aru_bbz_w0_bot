// auto-added: .chat — chat with the AI — it remembers the conversation  .chat <message>
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'chat',
  alias: ['talk', 'aichat', 'kakashi'],
  category: 'ai',
  description: 'chat with the AI — it remembers the conversation  .chat <message>',
  run: async (ctx) => {
    try {
      if (ctx.isGroup && !mem.groupEnabled(ctx.jid)) return;
      const q = ctx.raw.trim(); if (!q) return ctx.reply(theme.usageCard(ctx.prefix + 'chat <message>\n' + ctx.prefix + 'chatreset  ➜  ' + sc('forget') + '\n' + ctx.prefix + 'persona <style>'));
      const k = key(ctx);
      const usage = mem.checkUsage(k);
      if (!usage.ok) return ctx.reply(`⏳ ${sc('daily AI limit reached')} (${usage.used}/${usage.limit}). ${sc('try again tomorrow')}.`);
      const { askAI } = require('../lib/ai');
      ctx.sock.sendPresenceUpdate('composing', ctx.jid).catch(() => {});
      const r = await askAI(mem.prompt(k, q), { system: mem.system(k, ctx.isGroup ? ctx.jid : null), maxTokens: 500 });
      if (!r || !r.ok || !r.text) return ctx.reply('❌ ' + sc('the AI is busy, try again in a moment'));
      mem.add(k, 'u', q); mem.add(k, 'a', r.text); mem.useOne(k);
      return ctx.send({ text: r.text });
    } catch (e) {
      console.error('[chat]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
