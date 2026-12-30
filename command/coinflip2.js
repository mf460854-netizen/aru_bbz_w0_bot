const f = require('../lib/cmd-factory');
module.exports = f.tool('coinflip2', 'tools', 'tool: coinflip2', () => Math.random() < 0.5 ? 'Heads' : 'Tails');
