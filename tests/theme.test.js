const test = require('node:test');
const assert = require('assert');
const theme = require('../lib/theme');

test('auto() wraps a plain caption/text but never double-wraps an already-boxed one', () => {
  const plain = theme.auto('Here is your file', 's1');
  assert(plain.includes('❀'), 'plain text should get the card border');
  const already = theme.box('TITLE', ['line one']);
  const rewrapped = theme.auto(already, 's1');
  assert.strictEqual(rewrapped, already, 'an already-designed box must be left untouched');
});

test('auto() leaves a raw-marked string untouched (minus the marker)', () => {
  const out = theme.auto(theme.RAW + 'exact text', 's1');
  assert.strictEqual(out, 'exact text');
});
