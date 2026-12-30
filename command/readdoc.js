// .readdoc [question] — reply to a PDF/DOCX/text file: the AI reads it and answers
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'readdoc',
  alias: ['docai', 'summarize', 'askdoc'],
  category: 'ai',
  description: 'AI reads a replied PDF/Word/text file and answers  .readdoc [question]',
  run: async (ctx) => {
    try {
      if (ctx.isGroup && !mem.groupEnabled(ctx.jid)) return;
      const media = require('../lib/media'); const docai = require('../lib/docai');
      let f = await media.fromMessage(ctx.msg.message);
      if (!f || f.type !== 'document') f = await media.downloadQuoted(ctx.sock, ctx.msg);
      if (!f || f.type !== 'document') return ctx.reply(theme.usageCard(sc('reply to a PDF / Word / text file') + ' ➜ ' + ctx.prefix + 'readdoc summarize this'));
      const k = key(ctx);
      const usage = mem.checkUsage(k);
      if (!usage.ok) return ctx.reply(`⏳ ${sc('daily AI limit reached')} (${usage.used}/${usage.limit}).`);
      await ctx.sock.sendMessage(ctx.jid, { react: { text: '📄', key: ctx.msg.key } }).catch(() => {});
      let text;
      try { text = await docai.extract(f.buffer, f.mimetype, f.fileName || ''); }
      catch (e) { return ctx.reply('❌ ' + String(e.message).slice(0, 150)); }
      const question = ctx.raw.trim() || 'Summarize this document in a few clear sentences.';
      const { askAI } = require('../lib/ai');
      const r = await askAI(`Document content:\n${text}\n\nQuestion: ${question}`, { system: mem.system(k, ctx.isGroup ? ctx.jid : null) + '\nAnswer only from the document content given above.', maxTokens: 600 });
      if (!r || !r.ok || !r.text) return ctx.reply('❌ ' + sc('the AI is busy, try again in a moment'));
      mem.useOne(k);
      return ctx.send({ text: theme.box('📄 ' + sc('document'), [r.text.slice(0, 2000)]) });
    } catch (e) {
      console.error('[readdoc]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
