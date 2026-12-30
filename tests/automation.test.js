const test = require('node:test');
const assert = require('assert');
const auto = require('../lib/automation');

const jid = 'test-group@g.us';
const sid = 'test-session';

test('rule add/match/remove works and tracks hit count', async () => {
  const rule = auto.addRule(sid, jid, 'good morning', 'contains', 'reply', 'Good morning! ☀️');
  let sent = null;
  const fakeSock = { sendMessage: async (j, c) => { sent = c; } };
  const handled = await auto.applyRule(fakeSock, sid, jid, { key: {} }, 'say good morning to everyone');
  assert.strictEqual(handled, true);
  assert.strictEqual(sent.text, 'Good morning! ☀️');
  assert.strictEqual(auto.listRules(sid, jid)[0].hits, 1);
  const gone = auto.removeRule(sid, jid, 0);
  assert.strictEqual(gone.trigger, 'good morning');
  assert.strictEqual(auto.listRules(sid, jid).length, 0);
});

test('max 25 rules per group is enforced', () => {
  const j2 = 'limit-group@g.us';
  for (let i = 0; i < 25; i++) auto.addRule(sid, j2, 'x' + i, 'exact', 'reply', 'y');
  assert.throws(() => auto.addRule(sid, j2, 'one more', 'exact', 'reply', 'y'), /max 25/);
});

test('a past date is rejected for announcements', () => {
  const fakeSock = { sendMessage: async () => {} };
  assert.throws(() => auto.addAnnouncement(fakeSock, sid, jid, Date.now() - 1000, 'late'), /already in the past/);
});

test('history log records what fired', async () => {
  auto.log('test-kind', sid, jid, 'something happened');
  const rows = auto.recent(5);
  assert(rows.some((r) => r.kind === 'test-kind' && r.detail === 'something happened'));
});
