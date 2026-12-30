// Small global settings store (data/settings.json). Used by the panel and by commands such as .songmode / .pairmode.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'settings.json');
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db, null, 1)); } catch (_) {} }, 300); };
const get = (k, d) => (db[k] === undefined ? d : db[k]);
const set = (k, v) => { db[k] = v; save(); return v; };
module.exports = { get, set, all: () => ({ ...db }) };
