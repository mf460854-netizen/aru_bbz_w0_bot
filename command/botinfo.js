// .botinfo — bot information card with the intro video (visuals + voice-over)
const introvideo = require('../lib/introvideo');
const introcaption = require('../lib/introcaption');
const webcmd = require('../lib/webcmd');
module.exports = {
  name: 'botinfo',
  alias: ['aboutbot', 'about'],
  category: 'info',
  description: 'bot info + intro video',
  run: async (ctx) => {
    const caption = introcaption.make(webcmd.botName(ctx));
    try { await introvideo.send(ctx, caption); }
    catch (e) { console.error('[botinfo]', e.message); return ctx.send({ text: caption }); }
  }
};
