const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data');
const cache = new Map();
const timers = new Map();

const file = (id) => path.join(DIR, `${String(id)}.json`);

const load = (id) => {
  id = String(id);
  if (cache.has(id)) return cache.get(id);
  let data = { groups: {} };
  try { data = JSON.parse(fs.readFileSync(file(id), 'utf8')); } catch (_) {}
  if (!data.groups) data.groups = {};
  cache.set(id, data);
  return data;
};

const save = (id) => {
  id = String(id);
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(() => {
    try {
      fs.mkdirSync(DIR, { recursive: true });
      const tmp = file(id) + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(load(id)));
      fs.renameSync(tmp, file(id));
    } catch (error) {
      console.error('[store]', error.message);
    }
  }, 400));
};

const group = (id, jid) => {
  const db = load(id);
  const g = (db.groups[jid] = db.groups[jid] || {});
  g.anti = g.anti || {};
  g.warns = g.warns || {};
  return g;
};

module.exports = { load, save, group };
