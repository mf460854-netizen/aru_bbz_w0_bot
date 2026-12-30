// .apistatus — owner only: which external APIs the bot depends on are alive right now
const perm = require('../lib/perm');
const health = require('../lib/health');
const theme = require('../lib/theme');
module.exports = {
  name: 'apistatus',
  alias: ['apihealth', 'checkapi'],
  category: 'system',
  description: 'check which APIs are alive (owner)',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    await ctx.reply('🩺 _checking every API, ~15 seconds..._');
    const r = health.report(await health.check());
    return ctx.send({ text: theme.RAW + r.text });
  }
};
