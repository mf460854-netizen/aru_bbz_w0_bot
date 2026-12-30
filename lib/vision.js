// "See" a picture: Gemini (when GEMINI_API_KEY is set) -> free Pollinations vision endpoint.
const axios = require('axios');
const env = (k) => String(process.env[k] || '').trim();
const keys = () => [...new Set(`${env('GEMINI_API_KEYS')},${env('GEMINI_API_KEY')}`.split(/[\s,]+/).filter(Boolean))];

const viaGemini = async (buffer, mime, question) => {
  const errs = [];
  for (const key of keys()) {
    for (const model of ['gemini-2.0-flash', 'gemini-2.5-flash']) {
      try {
        const r = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
          contents: [{ parts: [{ text: question }, { inline_data: { mime_type: mime, data: buffer.toString('base64') } }] }]
        }, { timeout: 30000 });
        const text = r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content && r.data.candidates[0].content.parts.map((p) => p.text || '').join('').trim();
        if (text) return text;
      } catch (e) { errs.push(e.message); }
    }
  }
  throw new Error(errs[0] || 'no gemini key');
};
const viaPollinations = async (buffer, mime, question) => {
  const r = await axios.post('https://text.pollinations.ai/openai', {
    model: 'openai', max_tokens: 500,
    messages: [{ role: 'user', content: [{ type: 'text', text: question }, { type: 'image_url', image_url: { url: `data:${mime};base64,${buffer.toString('base64')}` } }] }]
  }, { timeout: 40000, headers: { 'Content-Type': 'application/json' } });
  const text = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
  if (!text) throw new Error('empty');
  return String(text).trim();
};
const describe = async (buffer, mime, question) => {
  const q = question || 'Describe this picture clearly. If there is text, read it.';
  const tries = [];
  if (keys().length) tries.push(viaGemini);
  tries.push(viaPollinations);
  let last;
  for (const fn of tries) { try { return await fn(buffer, mime || 'image/jpeg', q); } catch (e) { last = e; } }
  throw last || new Error('vision unavailable');
};
module.exports = { describe };
