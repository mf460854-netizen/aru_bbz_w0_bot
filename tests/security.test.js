const test = require('node:test');
const assert = require('assert');
const security = require('../lib/security');

test('audit log masks numbers and keeps recent entries', () => {
  security.log('TEST_EVENT', 'ip=203.0.113.9 number=8801700000000');
  const rows = security.recent(5);
  assert(rows.some((r) => r.includes('[TEST_EVENT]')));
  assert(!rows.join('').includes('8801700000000'));
});

test('per-key rate limiter blocks after the configured count', () => {
  const key = 'test:' + Date.now();
  let okCount = 0;
  for (let i = 0; i < 25; i++) if (security.allow(key)) okCount++;
  assert(okCount <= Number(process.env.WEB_RATE || 20));
  assert.strictEqual(security.allow(key), false);
});

test('maintenance mode toggles and persists via settings', () => {
  security.setMaintenance(true);
  assert.strictEqual(security.maintenanceOn(), true);
  security.setMaintenance(false);
  assert.strictEqual(security.maintenanceOn(), false);
});
