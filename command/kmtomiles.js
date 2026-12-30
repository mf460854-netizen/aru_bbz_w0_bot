const f = require('../lib/cmd-factory');
module.exports = f.tool('kmtomiles', 'tools', 'convert: kmtomiles', (args) => { const k = Number(args[0]); return Number.isFinite(k) ? `${(k * 0.621371).toFixed(2)} mi` : 'usage: .kmtomiles <km>'; });
