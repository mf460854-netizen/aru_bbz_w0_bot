const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'sessions');
const active = new Map();

const dir = (id) => path.join(ROOT, String(id));

const list = () => {
  if (!fs.existsSync(ROOT)) return [];
  return fs.readdirSync(ROOT).filter((name) => {
    const full = path.join(ROOT, name);
    return fs.statSync(full).isDirectory() && fs.existsSync(path.join(full, 'creds.json'));
  });
};

const remove = (id) => {
  active.delete(String(id));
  fs.rmSync(dir(id), { recursive: true, force: true });
};

module.exports = { ROOT, active, dir, list, remove };
