// Text -> speech. ElevenLabs when ELEVENLABS_API_KEY is set (natural voice), otherwise Google TTS (free, any language).
const axios = require('axios');
const env = (k) => (process.env[k] || '').trim();

const lang = (text) => (/[\u0980-\u09FF]/.test(text) ? 'bn' : /[\u0900-\u097F]/.test(text) ? 'hi' : /[\u0600-\u06FF]/.test(text) ? 'ar' : 'en');

const eleven = async (text) => {
  const key = env('ELEVENLABS_API_KEY');
  if (!key) throw new Error('no key');
  const voice = env('ELEVENLABS_VOICE_ID') || 'EXAVITQu4vr4xnSDxMaL';
  const models = [env('ELEVENLABS_MODEL'), 'eleven_v3', 'eleven_multilingual_v2'].filter(Boolean);
  let last;
  for (const model_id of models) {
    try {
      const res = await axios.post(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
        { text, model_id }, { headers: { 'xi-api-key': key, 'content-type': 'application/json' }, responseType: 'arraybuffer', timeout: 45000 });
      const buf = Buffer.from(res.data);
      if (buf.length > 1500) return buf;
    } catch (e) { last = e; if (e.response && (e.response.status === 401 || e.response.status === 402)) break; }
  }
  throw last || new Error('elevenlabs failed');
};

// Google TTS handles ~200 characters per call -> split on sentences and join the mp3 parts
const google = async (text, tl) => {
  const parts = text.match(/[^.!?।\n]{1,180}[.!?।\n]?/g) || [text];
  const bufs = [];
  for (const q of parts.map((x) => x.trim()).filter(Boolean).slice(0, 8)) {
    const res = await axios.get('https://translate.google.com/translate_tts', {
      params: { ie: 'UTF-8', q, tl, client: 'tw-ob' }, responseType: 'arraybuffer', timeout: 20000,
      headers: { 'User-Agent': 'Mozilla/5.0 Chrome/124 Safari/537.36' }
    });
    bufs.push(Buffer.from(res.data));
  }
  return Buffer.concat(bufs);
};

// -> { buffer, engine }
const speak = async (text, forced) => {
  const t = String(text).trim().slice(0, 900);
  try { return { buffer: await eleven(t), engine: 'elevenlabs' }; } catch (_) { /* fall back */ }
  return { buffer: await google(t, forced || lang(t)), engine: 'google' };
};

module.exports = { speak, lang };
