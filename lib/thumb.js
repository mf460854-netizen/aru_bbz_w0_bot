// small jpeg thumbnail for the location-style header (same technique as the JUBAYET bot)
const cache = new Map();

const make = async (url) => {
  if (!url) return Buffer.alloc(0);
  if (cache.has(url)) return cache.get(url);

  let out = Buffer.alloc(0);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = Buffer.from(await res.arrayBuffer());
    try {
      const { Jimp, JimpMime } = await import('jimp');
      const image = await Jimp.read(raw);
      image.resize({ w: 300, h: 300 });
      out = await image.getBuffer(JimpMime.jpeg, { quality: 80 });
    } catch (_) {
      // jimp missing — use the original bytes only if they are small enough for a thumbnail
      out = raw.length < 60000 ? raw : Buffer.alloc(0);
    }
  } catch (error) {
    console.error('[thumb]', error.message);
  }
  cache.set(url, out);
  return out;
};

// thumbnail from a picture the user sent (center-cropped square, so it is not stretched)
const fromBuffer = async (raw) => {
  if (!raw || !raw.length) return Buffer.alloc(0);
  try {
    const { Jimp, JimpMime } = await import('jimp');
    const image = await Jimp.read(raw);
    if (typeof image.cover === 'function') image.cover({ w: 300, h: 300 });
    else image.resize({ w: 300, h: 300 });
    return await image.getBuffer(JimpMime.jpeg, { quality: 80 });
  } catch (_) {
    return raw.length < 60000 ? raw : Buffer.alloc(0);
  }
};

module.exports = { make, fromBuffer };
