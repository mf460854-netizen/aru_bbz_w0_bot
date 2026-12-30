// node --test tests/   (no credentials or network needed)
const test = require('node:test');
const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const monitor = require('../lib/monitor');
const { sc } = require('../lib/util');

test('numbers and tokens are hidden', () => {
  assert(!monitor.scrub('+8801700000000 123456789:' + 'A'.repeat(35)).match(/8801700000000|AAAAAAAA/));
});
test('source backup leaves out secrets and data', async () => {
  const f = await monitor.makeSourceBackup();
  const list = execFileSync('tar', ['-tzf', f]).toString().split('\n');
  fs.unlinkSync(f);
  assert(list.includes('./index.js'));
  assert(!list.some((n) => /^\.\/(\.env($|\.)|sessions\/|data\/|node_modules\/)/.test(n) && n !== './.env.example'));
});
test('small caps leaves Bangla alone', () => { assert.strictEqual(sc('play বাংলা'), 'ᴘʟᴀʏ বাংলা'); });
test('nothing sends system messages to the owner on WhatsApp', () => {
  for (const f of ['lib/startupnotice.js', 'lib/errlog.js', 'command/report.js', 'command/paid.js']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert(!/sendMessage\((owner|jid, \{ text: '🛒|n \+ '@s)/.test(s), f);
  }
});
