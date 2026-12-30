const f = require('../lib/cmd-factory');
module.exports = f.tool('date2epoch', 'tools', 'tool: date2epoch', (args) => { const d = new Date(args.join(' ')); return Number.isNaN(d.getTime()) ? 'invalid' : String(Math.floor(d.getTime() / 1000)); });
