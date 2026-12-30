// Tracks the bot's own status (story) message ids so .delgstatus can wipe them.
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'own_status.json');

let ids = [];
try { ids = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (_) {}

const save = () => {
  try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(ids)); } catch (_) {}
};

const add = (id) => {
  if (!id || ids.includes(id)) return;
  ids.unshift(id);
  if (ids.length > 60) ids.length = 60;
  save();
};

const remove = (id) => {
  ids = ids.filter((x) => x !== id);
  save();
};

const all = () => [...ids];

module.exports = { add, remove, all };
