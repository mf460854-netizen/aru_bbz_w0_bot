// .cv — the Kakashi X MD intro video: every feature explained with visuals and a Bangla voice-over.
const introvideo = require('../lib/introvideo');
const introcaption = require('../lib/introcaption');
const webcmd = require('../lib/webcmd');
module.exports = {
  name: 'cv',
  alias: ['introvideo', 'botvideo', 'features'],
  category: 'info',
  description: 'intro video: all bot features with voice-over',
  run: async (ctx) => {
    try { await introvideo.send(ctx, introcaption.make(webcmd.botName(ctx))); }
    catch (e) { console.error('[cv]', e.message); return ctx.reply('❌ ' + e.message); }
  }
};
