// .speed — same result card as .ping
const ping = require('./ping');
module.exports = { name: 'speed', category: 'system', description: 'bot speed', run: (ctx) => ping.run(ctx) };
