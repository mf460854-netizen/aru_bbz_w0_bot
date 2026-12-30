// API health check: every external host the bot talks to is pinged; a host that answers (any HTTP status < 500) is "up".
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const ROOT = path.join(__dirname, '..');
const hosts = () => {
  const set = new Set();
  const scan = (dir) => { for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.js')) continue; let t = ''; try { t = fs.readFileSync(path.join(dir, f), 'utf8'); } catch (_) {} for (const m of t.matchAll(/https?:\/\/([a-z0-9][a-z0-9.-]+\.[a-z]{2,})/gi)) set.add(m[1].toLowerCase()); } };
  for (const d of ['lib', 'lib/scrape', 'command']) { try { scan(path.join(ROOT, d)); } catch (_) {} }
  for (const x of ['example.com', 'x.com', 'y.com', 'chat.whatsapp.com', 'wa.me', 'schema.org', 'w3.org', 'github.com', 'i.ytimg.com', 'telegra.ph', 'catbox.moe', 'files.catbox.moe']) set.delete(x);
  return [...set].sort();
};

let last = null;
const check = async () => {
  const list = hosts(); const out = []; let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const h = list[i++]; const t0 = Date.now();
      try { const r = await axios.get('https://' + h + '/', { timeout: 7000, validateStatus: () => true, maxRedirects: 3, headers: { 'User-Agent': 'Mozilla/5.0' } }); out.push({ host: h, up: r.status < 500, ms: Date.now() - t0, status: r.status }); }
      catch (e) { out.push({ host: h, up: false, ms: Date.now() - t0, status: e.code || 'ERR' }); }
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  last = { at: Date.now(), list: out.sort((a, b) => (b.up - a.up) || a.ms - b.ms) };
  return last;
};
const report = (r) => {
  const up = r.list.filter((x) => x.up), down = r.list.filter((x) => !x.up);
  return { up, down, text: [`✅ Online: ${up.length}   ❌ Down: ${down.length}   (total ${r.list.length})`, '', ...(down.length ? ['❌ Down / blocked:', ...down.map((x) => `• ${x.host} (${x.status})`)] : ['🎉 Everything answers.']), '', '⚡ Fastest:', ...up.slice(0, 5).map((x) => `• ${x.host} — ${x.ms} ms`)].join('\n') };
};
module.exports = { check, report, hosts, last: () => last };
