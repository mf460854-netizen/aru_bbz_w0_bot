// Free Google translate endpoint (no key) — used by .translate and .autotranslate
const axios = require('axios');
const UA = 'Mozilla/5.0 Chrome/124 Safari/537.36';

// -> { text, from }
const translate = async (text, to, from = 'auto') => {
  const { data } = await axios.get('https://translate.googleapis.com/translate_a/single', {
    params: { client: 'gtx', sl: from, tl: to, dt: 't', q: String(text).slice(0, 4500) },
    timeout: 15000, headers: { 'User-Agent': UA }
  });
  const out = (data[0] || []).map((p) => p[0]).join('');
  const detected = data[2] || from;
  return { text: out, from: detected };
};

module.exports = { translate };
