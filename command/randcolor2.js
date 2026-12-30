const f = require('../lib/cmd-factory');
module.exports = f.tool('randcolor2', 'tools', 'tool: randcolor2', () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'));
