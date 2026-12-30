const fs = require('fs');
const path = require('path');

const COMMAND_DIR = path.join(__dirname, '..', 'command');
const registry = new Map();

const loadCommands = () => {
  registry.clear();
  for (const file of fs.readdirSync(COMMAND_DIR).filter((f) => f.endsWith('.js'))) {
    const full = path.join(COMMAND_DIR, file);
    delete require.cache[require.resolve(full)];
    const command = require(full);
    if (!command || !command.name) continue;
    registry.set(command.name, command);
    for (const alias of command.alias || []) registry.set(alias, command);
  }
  return registry;
};

const all = () => [...new Set(registry.values())];

// re-apply any active plugins after a fresh loadCommands() clears the registry
const loadAll = () => {
  loadCommands();
  try { require('./plugins').reapply(); } catch (e) { console.error('[loader] plugin reapply:', e.message); }
  return registry;
};

module.exports = { registry, loadCommands, loadAll, all };
