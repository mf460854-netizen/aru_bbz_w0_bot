const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'sudo.json');
let list = [];
try { list = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (_) {}
const clean = (v) => String(v || '').replace(/\D/g, '');
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify([...new Set(list.filter(Boolean))], null, 2)); };
const all = () => [...new Set(list)];
const has = (v) => { const n = clean(v); return Boolean(n) && all().includes(n); };
const add = (v) => { const n = clean(v); if (!n || n.length < 7) return false; if (!list.includes(n)) { list.push(n); save(); } return true; };
const remove = (v) => { const n = clean(v); const old = list.length; list = list.filter((x) => x !== n); if (old !== list.length) save(); return old !== list.length; };
module.exports = { all, has, add, remove };
