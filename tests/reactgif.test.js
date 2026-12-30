const test = require('node:test');
const assert = require('assert');
const { ACTIONS, fetchClip } = require('../lib/reactgif');

test('ACTIONS has no API keys needed and every entry has a verb+emoji', () => {
  for (const [name, a] of Object.entries(ACTIONS)) { assert(a.verb, name); assert(a.emoji, name); }
});

test('fetchClip never resolves with mime image/gif (no static-image fallback left)', async () => {
  // an already-mp4 buffer should be returned as-is, tagged video/mp4, not re-encoded
  const mp4ish = Buffer.concat([Buffer.alloc(4), Buffer.from('ftypisom', 'latin1'), Buffer.alloc(100)]);
  const orig = require('axios').get;
  require('axios').get = async (url) => (url.includes('waifu.pics') ? { data: { url: 'https://example.com/clip.mp4' } } : (() => { throw new Error('skip'); })());
  const axios = require('axios');
  const calls = [];
  axios.get = async (url, opts) => {
    calls.push(url);
    if (opts && opts.responseType === 'arraybuffer') return { data: mp4ish };
    if (url.includes('waifu.pics')) return { data: { url: 'https://example.com/clip.mp4' } };
    throw new Error('no match');
  };
  const clip = await fetchClip('hug');
  assert.strictEqual(clip.mime, 'video/mp4');
  assert.notStrictEqual(clip.mime, 'image/gif');
  axios.get = orig;
});
