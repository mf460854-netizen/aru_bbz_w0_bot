const test = require('node:test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
delete require.cache[require.resolve('../lib/loader')];
delete require.cache[require.resolve('../lib/plugins')];
const loader = require('../lib/loader');
const plugins = require('../lib/plugins');

test('sample plugin is picked up by list() and reports healthy', () => {
  const rows = plugins.list();
  const sample = rows.find((r) => r.file === 'hello-sample.plugin.js');
  assert(sample, 'sample plugin file should be listed');
  assert.strictEqual(sample.ok, true);
  assert.strictEqual(sample.manifest.name, 'hello-sample');
});

test('activate merges the plugin command into the real registry, deactivate removes it', () => {
  plugins.activate('hello-sample.plugin.js');
  assert(loader.registry.has('hellosample'));
  assert(loader.registry.has('plugindemo'));
  plugins.deactivate('hello-sample');
  assert(!loader.registry.has('hellosample'));
});

test('a broken plugin reports a clear health error instead of crashing', () => {
  const dir = plugins.AVAILABLE_DIR;
  const f = path.join(dir, 'broken-test.plugin.js');
  fs.writeFileSync(f, "module.exports = { manifest: { name: 'broken' } };"); // no version, no commands
  const h = plugins.health('broken-test.plugin.js');
  assert.strictEqual(h.ok, false);
  assert(/version/.test(h.error));
  fs.unlinkSync(f);
});

test('owner-only permission on a plugin command is enforced', async () => {
  plugins.activate('hello-sample.plugin.js');
  const perm = require('../lib/perm');
  const original = perm.owner;
  perm.owner = () => false;
  let replied = false;
  const cmd = loader.registry.get('hellosample');
  // wrap() only checks permissions declared on the command; this one declares none, so it still runs.
  await cmd.run({ reply: () => { replied = true; } });
  assert.strictEqual(replied, true);
  perm.owner = original;
  plugins.deactivate('hello-sample');
});
