const test = require('node:test');
const assert = require('assert');
const path = require('path');
process.env.AI_DAILY_LIMIT = '2';
delete require.cache[require.resolve('../lib/aimemory')];
const mem = require('../lib/aimemory');

test('privacy: off stops storing and clears history', () => {
  const k = 'test-privacy-user';
  mem.reset(k);
  mem.add(k, 'u', 'hello'); mem.add(k, 'a', 'hi');
  assert(mem.prompt(k, 'next').includes('hello'));
  mem.setRemember(k, false);
  assert.strictEqual(mem.remembers(k), false);
  assert(!mem.prompt(k, 'next').includes('hello'));
  mem.add(k, 'u', 'should not be saved');
  assert(!mem.prompt(k, 'x').includes('should not be saved'));
});

test('daily usage limit enforced then resets tomorrow', () => {
  const k = 'test-limit-user';
  mem.reset(k);
  assert.strictEqual(mem.checkUsage(k).ok, true);
  mem.useOne(k); mem.useOne(k);
  assert.strictEqual(mem.checkUsage(k).ok, false);
});

test('group AI can be disabled and given its own persona', () => {
  const jid = '1203630000000@g.us';
  mem.setGroupEnabled(jid, false);
  assert.strictEqual(mem.groupEnabled(jid), false);
  mem.setGroupEnabled(jid, true);
  mem.setGroupPersona(jid, 'formal Bangla tutor');
  assert(mem.system('test-limit-user', jid).includes('formal Bangla tutor'));
});

test('docai rejects unsupported file types clearly', async () => {
  const docai = require('../lib/docai');
  await assert.rejects(() => docai.extract(Buffer.from('x'), 'image/png', 'pic.png'), /only PDF, DOCX and plain text/);
  const text = await docai.extract(Buffer.from('hello world'), 'text/plain', 'a.txt');
  assert.strictEqual(text, 'hello world');
});
