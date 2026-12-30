const f = require('../lib/cmd-factory');
module.exports = f.tool('countwords', 'tools', 'tool: countwords', (args) => `📝 ${(args.join(' ').split(/\s+/).filter(Boolean)).length} words`);
