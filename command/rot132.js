const f = require('../lib/cmd-factory');
module.exports = f.text('rot132', 'text', 'text transform', (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); }));
