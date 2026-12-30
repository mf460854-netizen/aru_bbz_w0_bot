// .vv2 — opens the view-once silently in the bot's own chat (see vv.js)
const vv = require('./vv');
module.exports = { name: 'vv2', category: 'media', description: 'open a view-once silently in your own chat', run: (ctx) => vv.runSilent(ctx) };
