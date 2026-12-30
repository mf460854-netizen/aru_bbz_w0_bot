const f = require('../lib/cmd-factory');
module.exports = f.tool('shuffle2', 'tools', 'tool: shuffle2', (args) => { const a = args.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join(' '); });
