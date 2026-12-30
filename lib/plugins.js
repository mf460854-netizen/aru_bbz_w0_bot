// Plugin Marketplace (Part 10.4): drop a single .js plugin file into plugins/available/,
// then .plugin install/activate it. Active plugin commands are merged straight into the
// real command registry (lib/loader.js), so they work exactly like built-in commands.
const fs = require('fs');
const path = require('path');
const loader = require('./loader');

const AVAILABLE_DIR = path.join(__dirname, '..', 'plugins', 'available');
const STATE_FILE = path.join(__dirname, '..', 'data', 'plugins.json');
fs.mkdirSync(AVAILABLE_DIR, { recursive: true });

let state = { active: {} }; // { pluginName: { version, file, activatedAt, commands: [names] } }
try { state = { ...state, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) }; } catch (_) {}
const save = () => { try { fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true }); fs.writeFileSync(STATE_FILE, JSON.stringify(state)); } catch (_) {} };

// A plugin file exports: { manifest: { name, version, author, permissions }, commands: [{ name, alias, category, description, run }] }
const loadFile = (file) => {
  const full = path.join(AVAILABLE_DIR, file);
  delete require.cache[require.resolve(full)];
  const mod = require(full);
  if (!mod || !mod.manifest || !mod.manifest.name) throw new Error('missing manifest.name');
  if (!mod.manifest.version) throw new Error('missing manifest.version');
  if (!Array.isArray(mod.commands) || !mod.commands.length) throw new Error('no commands exported');
  for (const c of mod.commands) {
    if (!c.name || typeof c.run !== 'function') throw new Error(`invalid command in ${mod.manifest.name}`);
  }
  return mod;
};

// list every .js file sitting in plugins/available, with health + active state
const list = () => fs.readdirSync(AVAILABLE_DIR).filter((f) => f.endsWith('.js')).map((file) => {
  const row = { file, ok: false, error: null, manifest: null, active: false };
  try { const mod = loadFile(file); row.ok = true; row.manifest = mod.manifest; row.commandCount = mod.commands.length; } catch (e) { row.error = e.message; }
  const entry = Object.entries(state.active).find(([, v]) => v.file === file);
  if (entry) { row.active = true; row.activeVersion = entry[1].version; row.updateAvailable = row.manifest && row.manifest.version !== entry[1].version; }
  return row;
});

const health = (file) => { try { loadFile(file); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } };

// permissions: a plugin command can declare permissions: ['owner'] / ['group'] — enforced here, wrapping run
const perm = require('./perm');
const wrap = (cmd, pluginName) => ({
  ...cmd,
  category: cmd.category || 'plugin',
  description: `[${pluginName}] ${cmd.description || ''}`.trim(),
  run: async (ctx) => {
    if ((cmd.permissions || []).includes('owner') && !perm.owner(ctx)) return;
    if ((cmd.permissions || []).includes('group') && !ctx.isGroup) return;
    return cmd.run(ctx);
  }
});

const activate = (file) => {
  const mod = loadFile(file); // throws if broken — caller shows the error
  const name = mod.manifest.name;
  if (state.active[name] && state.active[name].file !== file) throw new Error(`a different plugin is already active as "${name}"`);
  const names = [];
  for (const c of mod.commands) {
    const wrapped = wrap(c, name);
    loader.registry.set(c.name, wrapped);
    names.push(c.name);
    for (const a of c.alias || []) { loader.registry.set(a, wrapped); names.push(a); }
  }
  state.active[name] = { version: mod.manifest.version, file, activatedAt: Date.now(), commands: names };
  save();
  return { name, version: mod.manifest.version, commands: mod.commands.map((c) => c.name) };
};

const deactivate = (name) => {
  const entry = state.active[name];
  if (!entry) throw new Error('not active');
  for (const n of entry.commands) loader.registry.delete(n);
  delete state.active[name];
  save();
  return true;
};

const activeList = () => Object.entries(state.active).map(([name, v]) => ({ name, ...v }));

// called once after loader.loadCommands() clears the registry (e.g. on boot) — puts active plugin commands back
const reapply = () => {
  for (const [name, entry] of Object.entries(state.active)) {
    try { const mod = loadFile(entry.file); for (const c of mod.commands) { const wrapped = wrap(c, name); loader.registry.set(c.name, wrapped); for (const a of c.alias || []) loader.registry.set(a, wrapped); } }
    catch (e) { console.error(`[plugins] could not reapply "${name}":`, e.message); }
  }
};

module.exports = { AVAILABLE_DIR, list, health, activate, deactivate, activeList, reapply };
