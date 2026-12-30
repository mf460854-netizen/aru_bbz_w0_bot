// Live web dashboard (no extra packages). Opens on SERVER_PORT / PORT (Pterodactyl gives your allocated port) or WEB_PORT.
// Public data only: uptime, RAM, CPU, ping, number of commands / sessions. No tokens, no numbers, no chats.
const http = require('http');
const https = require('https');
const fs = require('fs');
const os = require('os');
const security = require('./security');

const snapshot = () => {
  let commands = 0, cats = {}, sessions = 0, online = 0;
  try { const all = require('./loader').all(); commands = all.length; for (const c of all) cats[c.category || 'other'] = (cats[c.category || 'other'] || 0) + 1; } catch (_) {}
  try { const s = require('./sessions'); const l = s.list(); sessions = l.length; online = l.filter((x) => s.active.get(String(x))).length; } catch (_) {}
  const total = os.totalmem(), free = os.freemem(), cores = os.cpus().length || 1;
  return {
    name: require('../config').botName, uptime: Math.floor(process.uptime()), node: process.version, platform: `${os.platform()} ${os.arch()}`,
    cpu: Math.min(100, Math.round(os.loadavg()[0] / cores * 100)), cores, ramUsedMB: Math.round((total - free) / 1048576), ramTotalMB: Math.round(total / 1048576),
    botMB: Math.round(process.memoryUsage().rss / 1048576), commands, categories: cats, sessions, online, at: Date.now()
  };
};

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bot Status</title>
<style>:root{--bg:#070b16;--card:#0f172a;--line:#22304f;--tx:#e6ecff;--mu:#8aa0d6}*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:radial-gradient(1200px 600px at 10% -10%,#1b2a5c55,transparent),radial-gradient(900px 500px at 100% 110%,#5b21b655,transparent),var(--bg);color:var(--tx);min-height:100vh;padding:18px}
.win{max-width:860px;margin:auto;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 20px 60px #0008}.bar{display:flex;gap:8px;align-items:center;padding:12px 16px;background:linear-gradient(90deg,#1b2745,#241a4d)}.d{width:12px;height:12px;border-radius:50%}.url{margin-left:12px;flex:1;text-align:center;background:#0a1020;border:1px solid #2f4170;border-radius:20px;padding:5px;font-size:13px;color:#9db4ff}
.body{padding:22px;display:grid;gap:18px;grid-template-columns:1fr 220px}@media(max-width:640px){.body{grid-template-columns:1fr}}.row{margin-bottom:16px}.lb{display:flex;justify-content:space-between;font-size:12px;color:var(--mu);margin-bottom:6px;letter-spacing:.06em}.track{height:14px;background:#17213f;border-radius:8px;overflow:hidden}.fill{height:100%;width:0;border-radius:8px;transition:width 1s ease;position:relative}.fill:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,#fff5,transparent);animation:sh 2s linear infinite}@keyframes sh{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.side{border-left:1px solid var(--line);padding-left:18px}@media(max-width:640px){.side{border:0;padding:0}}.big{font-size:44px;font-weight:800}.pill{display:inline-flex;gap:8px;align-items:center;background:#0f2a22;border:1px solid #1f7a55;color:#34d399;border-radius:20px;padding:6px 14px;font-weight:700;margin-top:10px}.dot{width:10px;height:10px;border-radius:50%;background:#34d399;animation:p 1.4s infinite}@keyframes p{0%{box-shadow:0 0 0 0 #34d39988}100%{box-shadow:0 0 0 12px #34d39900}}
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 22px 22px}.chip{background:#101a33;border:1px solid var(--line);color:#a5b4fc;border-radius:12px;padding:8px 12px;font-size:12px}h3{margin:6px 0;font-size:13px;color:var(--mu);letter-spacing:.08em}</style></head><body>
<div class="win"><div class="bar"><i class="d" style="background:#ff5f57"></i><i class="d" style="background:#febc2e"></i><i class="d" style="background:#28c840"></i><div class="url" id="nm">status</div></div>
<div class="body"><div id="bars"></div><div class="side"><h3>RESPONSE</h3><div class="big"><span id="ms">0</span><small style="font-size:16px;color:#7dd3fc"> ms</small></div><div class="pill"><i class="dot"></i>ONLINE</div><h3 style="margin-top:22px">NUMBERS</h3><div id="num" style="font-size:18px"></div></div></div>
<div class="chips" id="chips"></div></div>
<script>
const rows=[['CPU LOAD','cpu',['#38bdf8','#6366f1']],['SYSTEM RAM','ram',['#34d399','#10b981']],['BOT MEMORY','bot',['#f472b6','#a855f7']]];
document.getElementById('bars').innerHTML=rows.map(r=>'<div class="row"><div class="lb"><span>'+r[0]+'</span><b id="v_'+r[1]+'"></b></div><div class="track"><div class="fill" id="f_'+r[1]+'" style="background:linear-gradient(90deg,'+r[2][0]+','+r[2][1]+')"></div></div></div>').join('');
const up=s=>{const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return(d?d+'d ':'')+h+'h '+m+'m '+(s%60)+'s'};
async function tick(){const t=performance.now();try{const r=await fetch('api/stats',{cache:'no-store'});const s=await r.json();const ms=Math.round(performance.now()-t);
document.getElementById('nm').textContent=s.name+' • server status';document.getElementById('ms').textContent=ms;
const set=(k,p,t)=>{document.getElementById('f_'+k).style.width=Math.max(3,p)+'%';document.getElementById('v_'+k).textContent=t};
set('cpu',s.cpu,s.cpu+'%');set('ram',s.ramUsedMB/s.ramTotalMB*100,s.ramUsedMB+' / '+s.ramTotalMB+' MB');set('bot',s.botMB/s.ramTotalMB*100,s.botMB+' MB');
document.getElementById('num').innerHTML=s.online+' online / '+s.sessions+' total';
document.getElementById('chips').innerHTML=['UPTIME '+up(s.uptime),'NODE '+s.node,s.platform.toUpperCase(),s.cores+' CORES',s.commands+' COMMANDS'].concat(Object.entries(s.categories).sort((a,b)=>b[1]-a[1]).slice(0,6).map(e=>e[0].toUpperCase()+' '+e[1])).map(x=>'<span class="chip">'+x+'</span>').join('')}catch(e){document.getElementById('ms').textContent='—'}}
tick();setInterval(tick,3000);
</script></body></html>`;


/* ---------------- owner panel (login link from .webpanel) ---------------- */
const crypto = require('crypto');
const keys = new Map(); // key -> expiry
const createLink = () => {
  const port = Number(process.env.WEB_PORT || process.env.SERVER_PORT || process.env.PORT || 0);
  if (!port) return null;
  const key = crypto.randomBytes(14).toString('hex'); keys.set(key, Date.now() + 2 * 3600000);
  const base = (process.env.PANEL_URL || ('http://YOUR-SERVER-IP:' + port)).replace(/\/$/, '');
  return base + '/panel?key=' + key;
};
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const authed = (req, url) => {
  const k = req.headers['x-key'] || new URL(url, 'http://x').searchParams.get('key');
  const e = keys.get(k);
  if (!e || e < Date.now()) { keys.delete(k); security.log('PANEL_LOGIN_FAIL', `ip=${clientIp(req)}`); return false; }
  security.log('PANEL_LOGIN_OK', `ip=${clientIp(req)}`);
  return true;
};
const body = (req) => new Promise((ok) => { let d = ''; req.on('data', (c) => { d += c; if (d.length > 20000) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (_) { ok({}); } }); });
const findSock = () => { try { for (const v of require('./sessions').active.values()) { if (v && typeof v.sendMessage === 'function') return v; if (v && v.sock && typeof v.sock.sendMessage === 'function') return v.sock; } } catch (_) {} return null; };

const PANEL = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Owner Panel</title>
<style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#070b16;color:#e6ecff;padding:14px}.w{max-width:760px;margin:auto}h1{font-size:20px}.c{background:#0f172a;border:1px solid #22304f;border-radius:14px;padding:14px;margin:12px 0}h2{margin:0 0 10px;font-size:14px;color:#8aa0d6;letter-spacing:.08em}input,select,textarea,button{font:inherit;border-radius:10px;border:1px solid #2f4170;background:#0a1020;color:#e6ecff;padding:9px;margin:3px 0}button{background:linear-gradient(90deg,#2563eb,#7c3aed);border:0;cursor:pointer;font-weight:700}textarea{width:100%}.row{display:flex;gap:8px;flex-wrap:wrap}.t{border-top:1px solid #22304f;padding:8px 0;font-size:14px}.m{color:#8aa0d6;font-size:12px}code{background:#17213f;padding:2px 6px;border-radius:6px}.ok{color:#34d399}.bad{color:#f87171}</style></head><body><div class="w"><h1>🌐 Owner Panel</h1>
<div class="c"><h2>OVERVIEW</h2><div id="ov">…</div></div>
<div class="c"><h2>PREMIUM CODES</h2><div class="row"><input id="days" type="number" value="30" style="width:90px"><select id="type"><option>user</option><option>group</option></select><input id="cnt" type="number" value="1" style="width:80px"><button onclick="gen()">Generate</button></div><div id="codes" class="m"></div></div>
<div class="c"><h2>PENDING ORDERS</h2><div id="od">…</div></div>
<div class="c"><h2>OPEN TICKETS</h2><div id="tk">…</div></div>
<div class="c"><h2>API HEALTH</h2><button onclick="hl()">Check now</button><pre id="hl" class="m" style="white-space:pre-wrap"></pre></div></div>
<script>
const K=new URLSearchParams(location.search).get('key');const api=(p,b)=>fetch('/panel/api/'+p,{method:b?'POST':'GET',headers:{'x-key':K,'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(r=>r.json());
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
async function load(){const o=await api('overview');if(o.error){document.body.innerHTML='<h1>Link expired — send .webpanel again</h1>';return}
ov.innerHTML='Premium users <b>'+o.users+'</b> • groups <b>'+o.groups+'</b> • free codes <b>'+o.freeCodes.length+'</b> • premium cmds: '+(o.cmds.map(c=>'<code>'+esc(c)+'</code>').join(' ')||'none');
codes.innerHTML=o.freeCodes.map(c=>'<div><code>'+c.code+'</code> '+c.days+'d '+c.type+'</div>').join('');
orders(o.orders||[]);tk.innerHTML=o.tickets.length?o.tickets.map(t=>'<div class="t"><b>#'+t.id+'</b> <span class="m">'+esc(t.from.split('@')[0])+'</span><div>'+esc(t.text)+'</div><textarea id="r'+t.id+'" rows="2" placeholder="Reply…"></textarea><div class="row"><button onclick="rp('+t.id+')">Send reply</button><button onclick="cl('+t.id+')" style="background:#334155">Close</button></div></div>').join(''):'<span class="ok">No open tickets 🎉</span>'}
function orders(l){od.innerHTML=l.length?l.map(o=>'<div class="t"><b>#'+o.id+'</b> +'+esc(o.buyer)+' — '+esc(o.planName)+' — <b>'+o.price+'</b> ('+esc(o.method)+')<div class="m">TrxID: '+esc(o.trx)+'</div><div class="row"><button onclick="ap('+o.id+')">✅ Approve</button><button onclick="rj('+o.id+')" style="background:#7f1d1d">❌ Reject</button></div></div>').join(''):'<span class="ok">No pending orders 🎉</span>'}
async function ap(id){var r=await api('approve',{id});alert(r.ok?'Approved ✅':('Failed: '+r.error));load()}
async function rj(id){var why=prompt?'':'';var r=await api('reject',{id,reason:'payment could not be verified'});alert(r.ok?'Rejected':('Failed: '+r.error));load()}
async function gen(){await api('gen',{days:+days.value,type:type.value,count:+cnt.value});load()}
async function rp(id){const r=await api('reply',{id,text:document.getElementById('r'+id).value});alert(r.ok?'Sent ✅':('Failed: '+r.error));load()}
async function cl(id){await api('close',{id});load()}
async function hl(){document.getElementById('hl').textContent='checking… (~15s)';const r=await api('health',{});document.getElementById('hl').textContent=r.text||r.error}
load();
</script></body></html>`;

const route = async (req, res) => {
  const url = req.url || '/'; const p = url.split('?')[0];
  const json = (o, c = 200) => { res.writeHead(c, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  // ---- public pair portal ----
  if (p === '/pair' || p.startsWith('/pair/api/')) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const out = (o, c = 200) => { res.writeHead(c, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors }); res.end(JSON.stringify(o)); };
    const portal = require('./pairportal');
    if (p === '/pair') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(require('./webpages').pairPortalPage({ botName: require('../config').botName, base: '', prefix: require('../config').prefix })); }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (p === '/pair/api/stats') return out(portal.stats());
    if (p === '/pair/api/request' && req.method === 'POST') { if (!security.allow('pair:' + ip)) return out({ error: 'too many requests, slow down' }, 429); const b = await body(req); return out(await portal.request(ip, b.number)); }
    if (p === '/pair/api/status') return out(portal.status(new URL(url, 'http://x').searchParams.get('token')));
    return out({ error: 'unknown' }, 404);
  }
  if (p === '/api/stats') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify(snapshot())); }
  if (p === '/' || p === '/index.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(PAGE); }
  if (p === '/panel' || p.startsWith('/panel/api/')) {
    if (!security.allow('panel:' + clientIp(req))) return json({ error: 'too many requests, slow down' }, 429);
  }
  if (p === '/panel') { if (!authed(req, url)) { res.writeHead(403, { 'Content-Type': 'text/plain' }); return res.end('link expired — send .webpanel to the bot again'); } res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(PANEL); }
  if (p.startsWith('/panel/api/')) {
    if (!authed(req, url)) return json({ error: 'expired' }, 403);
    const prem = require('./premium'), tk = require('./tickets'); const b = req.method === 'POST' ? await body(req) : {};
    try {
      if (p.endsWith('/overview')) return json({ ...prem.info(), tickets: tk.open().slice(-30), orders: require('./shop').list('pending').slice(-30) });
      if (p.endsWith('/approve') || p.endsWith('/reject')) {
        const shop = require('./shop'); const ok = p.endsWith('/approve');
        security.log('PANEL_ORDER', `${ok ? 'approve' : 'reject'} #${b.id} ip=${clientIp(req)}`);
        const r = ok ? shop.approve(b.id, 'web') : shop.reject(b.id, 'web', b.reason);
        if (r.error) return json({ ok: false, error: r.error });
        const s = findSock(), o = r.order;
        if (s) { const text = ok ? '💎 Premium activated — #' + o.id + ' ' + o.planName + ' (' + o.days + ' days). Thank you!' : '❌ Order #' + o.id + ' rejected' + (o.reason ? ': ' + o.reason : ''); s.sendMessage(o.from, { text }).catch(() => {}); if (ok && o.where) s.sendMessage(o.where, { text: '💎 This group is now premium for ' + o.days + ' days' }).catch(() => {}); }
        return json({ ok: true });
      }
      if (p.endsWith('/gen')) { security.log('PANEL_GEN_CODE', `ip=${clientIp(req)}`); return json({ codes: prem.gen(Math.max(1, +b.days || 30), b.type === 'group' ? 'group' : 'user', Math.min(20, +b.count || 1), 'web') }); }
      if (p.endsWith('/reply')) { const s = findSock(); if (!s) return json({ ok: false, error: 'no connected WhatsApp session' }); await tk.answer(s, b.id, String(b.text || '').slice(0, 1500), 'web'); return json({ ok: true }); }
      if (p.endsWith('/close')) { tk.close(b.id); return json({ ok: true }); }
      if (p.endsWith('/health')) { const h = require('./health'); return json({ text: h.report(await h.check()).text }); }
    } catch (e) { return json({ ok: false, error: e.message }, 500); }
    return json({ error: 'unknown' }, 404);
  }
  res.writeHead(404); res.end('not found');
};

let server = null;
// HTTPS: set SSL_CERT_PATH + SSL_KEY_PATH in .env to terminate TLS here directly (optional —
// most hosts/Pterodactyl put a reverse proxy with HTTPS in front, which needs nothing extra).
const tlsOptions = () => {
  const cert = process.env.SSL_CERT_PATH, key = process.env.SSL_KEY_PATH;
  if (!cert || !key) return null;
  try { return { cert: fs.readFileSync(cert), key: fs.readFileSync(key) }; }
  catch (e) { console.error('[webpanel] could not read SSL_CERT_PATH/SSL_KEY_PATH:', e.message); return null; }
};
const start = () => {
  const port = Number(process.env.WEB_PORT || process.env.SERVER_PORT || process.env.PORT || 0);
  if (!port || server) return null;
  const onReq = (req, res) => { route(req, res).catch(() => { try { res.writeHead(500); res.end('error'); } catch (_) {} }); };
  const tls = tlsOptions();
  server = tls ? https.createServer(tls, onReq) : http.createServer(onReq);
  server.on('error', (e) => { console.error('[webpanel]', e.message); server = null; });
  server.listen(port, '0.0.0.0', () => console.log(`[webpanel] dashboard on port ${port}${tls ? ' (https)' : ''}`));
  return server;
};
module.exports = { start, snapshot, createLink };
