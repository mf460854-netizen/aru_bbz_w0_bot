// .aitest — owner: which AI providers work right now, and how fast (never shows a key)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { diagnose } = require('../lib/ai');

module.exports = {
  name: 'aitest',
  alias: ['aicheck', 'aistatus'],
  category: 'ai',
  description: 'owner: test every AI provider (speed + errors)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const rows = await diagnose();
    const icon = { ok: '✅', fail: '❌', 'no key': '➖', empty: '⚠️' };
    return ctx.send({ text: theme.box('🧪 ᴀɪ ᴛᴇsᴛ', [
      ...rows.map((r) => `${icon[r.state] || '❔'} ${r.name} : ${r.state}${r.ms ? ` · ${r.ms}ms` : ''}${r.why ? ` · ${r.why}` : ''}`),
      '', 'ʀᴀsᴛᴀ ᴘᴀɪʟᴇ ᴏᴛᴀʀ ᴀɢᴇ ᴀɪ ʀᴇᴘʟʏ ᴅᴇʙᴇ! 🥷']) });
  }
};
