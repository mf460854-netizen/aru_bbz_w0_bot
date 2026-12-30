const f = require('../lib/cmd-factory');
module.exports = f.text('leet2', 'text', 'text transform', (s) => s.replace(/[aeiou]/gi, (c) => ({a:'4',e:'3',i:'1',o:'0',u:'_|_'}[c.toLowerCase()])));
