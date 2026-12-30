// One place that asks an AI. Keyed providers are tried in order (fast, reliable),
// then every free public endpoint is raced at the same time — the first answer wins.
//   .env:  GEMINI_API_KEY / GEMINI_API_KEYS=k1,k2   (free key: https://aistudio.google.com/apikey)
//          ANTHROPIC_API_KEY [CLAUDE_MODEL]   ·   OPENAI_API_KEY [OPENAI_BASE_URL OPENAI_MODEL]
//          AI_FREE_URLS="https://x/api?q={q},https://y/ai?text={q}"   (extra free GET endpoints)
const axios = require('axios');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const clean = (t) => String(t || '').trim().slice(0, 3500);
const env = (k) => (process.env[k] || '').trim();

const geminiKeys = () => [...new Set(`${env('GEMINI_API_KEYS')},${env('GEMINI_API_KEY')}`.split(/[\s,]+/).filter(Boolean))];
let rot = 0;

const viaGemini = async (prompt, system, o = {}) => {
  const keys = geminiKeys();
  if (!keys.length) throw new Error('no key');
  const models = [env('GEMINI_MODEL'), 'gemini-2.0-flash', 'gemini-2.5-flash'].filter(Boolean);
  const start = rot++ % keys.length;
  let last;
  for (let k = 0; k < keys.length; k++) {
    const key = keys[(start + k) % keys.length];
    for (const model of models) {
      try {
        const vertex = /^AQ\./.test(key); // Vertex AI "express mode" keys start with AQ.
        const { data } = await axios.post(
          vertex
            ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`
            : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: o.temperature || 1, maxOutputTokens: o.maxTokens || 400, ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } },
          { headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, timeout: o.timeout || 30000 }
        );
        const out = ((data.candidates && data.candidates[0] && data.candidates[0].content.parts) || []).map((p) => p.text || '').join('');
        if (out.trim()) return out;
      } catch (e) {
        last = e;
        const s = e.response && e.response.status;
        if (s === 429 || s === 403) break; // this key is out of quota -> next key
      }
    }
  }
  throw last || new Error('gemini failed');
};

// Groq (OpenAI-compatible, the fastest option) — GROQ_API_KEY=gsk_...
const viaGroq = async (prompt, system, o = {}) => {
  const keys = `${env('GROQ_API_KEYS')},${env('GROQ_API_KEY')}`.split(/[\s,]+/).filter(Boolean);
  if (!keys.length) throw new Error('no key');
  const models = [env('GROQ_MODEL'), 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'].filter(Boolean);
  let last;
  for (const key of keys) {
    for (const model of models) {
      try {
        const { data } = await axios.post('https://api.groq.com/openai/v1/chat/completions',
          { model, temperature: o.temperature || 1, max_tokens: o.maxTokens || 400, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] },
          { headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' }, timeout: o.timeout || 30000 });
        const out = data.choices && data.choices[0] && data.choices[0].message.content;
        if (out && out.trim()) return out;
      } catch (e) { last = e; const s = e.response && e.response.status; if (s === 401 || s === 403) break; }
    }
  }
  throw last || new Error('groq failed');
};

const viaClaude = async (prompt, system, o = {}) => {
  if (!env('ANTHROPIC_API_KEY')) throw new Error('no key');
  const { data } = await axios.post('https://api.anthropic.com/v1/messages',
    { model: env('CLAUDE_MODEL') || 'claude-haiku-5-5', max_tokens: o.maxTokens || 400, temperature: Math.min(1, o.temperature || 1), system, messages: [{ role: 'user', content: prompt }] },
    { headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, timeout: o.timeout || 30000 });
  return (data.content || []).map((b) => b.text || '').join('');
};

const viaOpenAI = async (prompt, system, o = {}) => {
  if (!env('OPENAI_API_KEY')) throw new Error('no key');
  const base = (env('OPENAI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/$/, '');
  const { data } = await axios.post(`${base}/chat/completions`,
    { model: env('OPENAI_MODEL') || 'gpt-4o-mini', temperature: o.temperature || 1, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] },
    { headers: { Authorization: `Bearer ${env('OPENAI_API_KEY')}` }, timeout: o.timeout || 30000 });
  return (data.choices && data.choices[0] && data.choices[0].message.content) || '';
};

const pickText = (data, depth = 0) => {
  if (typeof data === 'string') return data;
  if (!data || typeof data !== 'object' || depth > 3) return '';
  for (const k of ['result', 'response', 'answer', 'message', 'text', 'data', 'reply', 'content']) {
    const v = data[k];
    if (typeof v === 'string' && v.trim()) return v;
    if (v && typeof v === 'object') { const inner = pickText(v, depth + 1); if (inner) return inner; }
  }
  return '';
};

// public key-less endpoints (best effort — they come and go, so MANY are raced and the first real answer wins).
// {q} = the question, {s} = the system text. Add your own with AI_FREE_URLS in .env.
const FREE_GET = [
  'https://api.siputzx.my.id/api/ai/gpt3?prompt={s}&content={q}',
  'https://api.siputzx.my.id/api/ai/meta-llama-33-70B-instruct-turbo?content={q}',
  'https://api.vreden.my.id/api/gpt4?query={q}',
  'https://api.ryzumi.vip/api/ai/chatgpt?text={q}&prompt={s}',
  'https://api.nekorinn.my.id/ai/gpt-4o?text={q}',
  'https://apis.davidcyriltech.my.id/ai/chatbot?query={q}',
  'https://api.giftedtech.co.ke/api/ai/gpt4o?apikey=gifted&q={q}',
  'https://api.agatz.xyz/api/gpt4?message={q}',
  'https://api.fasturl.link/aiexperience/chatgpt?ask={q}&style={s}'
];

const freeJobs = (prompt, system, o = {}) => {
  const timeout = o.timeout || 25000;
  const tpl = (t) => t.replace('{q}', encodeURIComponent(prompt)).replace('{s}', encodeURIComponent(system.slice(0, 600)));
  const jobs = [
    axios.post('https://text.pollinations.ai/openai',
      { model: 'openai', messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] },
      { headers: { 'content-type': 'application/json', 'User-Agent': UA }, timeout }).then((r) => r.data.choices[0].message.content),
    axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?system=${encodeURIComponent(system)}`,
      { timeout, headers: { 'User-Agent': UA }, responseType: 'text' }).then((r) => (typeof r.data === 'string' ? r.data : '')),
    ...[...FREE_GET, ...env('AI_FREE_URLS').split(',').map((x) => x.trim()).filter(Boolean)].map((t) =>
      axios.get(tpl(t), { timeout, headers: { 'User-Agent': UA } }).then((r) => pickText(r.data)))
  ];
  return jobs.map((p) => p.then((t) => {
    const out = String(t || '').trim();
    if (!out || out.length < 2 || /^(error|undefined|null|\{)/i.test(out)) throw new Error('empty');
    return out;
  }));
};

const any = (jobs) => new Promise((resolve, reject) => {
  let left = jobs.length, last;
  if (!left) return reject(new Error('none'));
  jobs.forEach((j) => j.then(resolve, (e) => { last = e; if (--left === 0) reject(last); }));
});

// -> { ok, text, provider }   (never throws)
// Keyed providers start at once; the free public endpoints join 1.5s later (instantly when there is no key),
// so with a key you get a fast answer from it, and without one you still get the fastest free server.
const askAI = async (prompt, { system = 'You are a friendly WhatsApp assistant. Keep answers short.', timeout = 25000, temperature = 1, maxTokens = 400 } = {}) => {
  const o = { timeout, temperature, maxTokens };
  const jobs = [];
  const hasKey = geminiKeys().length || env('GROQ_API_KEY') || env('GROQ_API_KEYS') || env('ANTHROPIC_API_KEY') || env('OPENAI_API_KEY');
  for (const [name, fn] of [['groq', viaGroq], ['gemini', viaGemini], ['claude', viaClaude], ['openai', viaOpenAI]]) {
    jobs.push(fn(prompt, system, o).then((t) => { const out = clean(t); if (!out) throw new Error('empty'); return { ok: true, text: out, provider: name }; }));
  }
  const freeStart = new Promise((r) => setTimeout(r, hasKey ? 1500 : 0));
  jobs.push(freeStart.then(() => any(freeJobs(prompt, system, o))).then((t) => ({ ok: true, text: clean(t), provider: 'free' })));
  try { return await any(jobs); } catch (_) { return { ok: false, text: '', provider: null }; }
};

// which provider answers, how fast, and why a provider fails (never prints a key) — used by .aitest
const diagnose = async () => {
  const sys = 'Reply with the single word OK.';
  const rows = [];
  const one = async (name, has, fn) => {
    if (!has) return rows.push({ name, state: 'no key' });
    const t0 = Date.now();
    try { const out = await fn('Say OK', sys, { timeout: 12000, maxTokens: 20, temperature: 0 }); rows.push({ name, state: out && out.trim() ? 'ok' : 'empty', ms: Date.now() - t0 }); }
    catch (e) { rows.push({ name, state: 'fail', ms: Date.now() - t0, why: e.response ? `HTTP ${e.response.status}` : String(e.message).slice(0, 40) }); }
  };
  await Promise.all([
    one('groq', env('GROQ_API_KEY') || env('GROQ_API_KEYS'), viaGroq),
    one('gemini/vertex', geminiKeys().length, viaGemini),
    one('claude', env('ANTHROPIC_API_KEY'), viaClaude),
    one('openai', env('OPENAI_API_KEY'), viaOpenAI)
  ]);
  const t0 = Date.now();
  try { await any(freeJobs('Say OK', sys, { timeout: 10000 })); rows.push({ name: 'free endpoints', state: 'ok', ms: Date.now() - t0 }); }
  catch (_) { rows.push({ name: 'free endpoints', state: 'fail', ms: Date.now() - t0, why: 'all down' }); }
  return rows;
};

module.exports = { askAI, diagnose };
