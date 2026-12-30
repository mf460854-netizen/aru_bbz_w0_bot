const f = require('../lib/cmd-factory');
module.exports = f.text('atbash2', 'text', 'text transform', (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); }));
