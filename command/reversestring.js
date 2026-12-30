const f = require('../lib/cmd-factory');
module.exports = f.tool('reversestring', 'tools', 'tool: reversestring', (args) => [...args.join(' ')].reverse().join(''));
