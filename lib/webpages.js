// HTML pages for the in-chat web view (menu2, p, owner2, botinfo, pr2, wallet2, premium2, groupinfo2).
// Pure strings: no network, no external files.  Premium glass design, animated aurora, tap-to-copy chips.
const CREATOR = 'ARIYAN';
const { jsIcons } = require('./icons');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const data = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

const ICONS = { ai: '🤖', downloader: '⬇️', download: '⬇️', search: '🔎', tools: '🛠️', tool: '🛠️', fun: '🎭', game: '🎮', games: '🎮', group: '👥', owner: '👑', system: '⚙️', image: '🖼️', sticker: '🧩', islamic: '🕌', economy: '🪙', protection: '🛡️', lock: '🔒', status: '📢', info: 'ℹ️', music: '🎵', anime: '🌸', member: '🙋', education: '📚', text: '✍️', ephoto: '✨', photo: '📷', audio: '🎧', video: '🎬', social: '💬', stalk: '🕵️', ban: '⛔', admin: '🛂', news: '📰', religion: '🙏', random: '🎲', convert: '🔁', other: '📦' };
const iconName = (k) => require('./icons').forCategory(k);
const icon = (k) => ICONS[String(k).toLowerCase()] || '📂';

const CSS = `*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{--ice:#e0f2fe;--sky:#38bdf8;--deep:#2563eb;--txt:#f1f7ff;--mut:#9ec5ff}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--txt);background:#030818;padding:12px;position:relative;overflow-x:hidden;-webkit-font-smoothing:antialiased}
.ic{width:1.15em;height:1.15em;display:inline-block;vertical-align:-.2em;flex:none;stroke:currentColor}
/* the scene behind the glass: slow drifting light, so the glass has something to refract */
.bg{position:fixed;inset:0;z-index:-1;overflow:hidden;background:radial-gradient(120% 80% at 50% 0%,#0b1d4d 0%,#040b22 55%,#02050f 100%)}
.bg i{position:absolute;border-radius:50%;filter:blur(46px);opacity:.8;animation:none;will-change:auto}
.bg i:nth-child(1){width:62vw;height:62vw;left:-18vw;top:-8vw;background:#2563eb}
.bg i:nth-child(2){width:54vw;height:54vw;right:-16vw;top:22vh;background:#06b6d4;animation-delay:-5s;animation-duration:22s}
.bg i:nth-child(3){width:58vw;height:58vw;left:8vw;bottom:-18vw;background:#6366f1;animation-delay:-9s;animation-duration:26s}
.bg i:nth-child(4){width:30vw;height:30vw;right:12vw;bottom:14vh;background:#a5f3fc;opacity:.35;animation-delay:-3s}
@keyframes fl{from{transform:translate3d(-4vw,-3vh,0) scale(1)}to{transform:translate3d(6vw,5vh,0) scale(1.18)}}
/* liquid glass: translucent body + blur/saturate + bright top edge + soft inner glow + a specular highlight */
.hero,.sec,.tile,.card,.search,.pill,.c,.tab,.chip,.btn,.more,.dg,.ring,.fb,.warn,.stat div{backdrop-filter:blur(var(--b,16px)) saturate(185%) brightness(1.08);-webkit-backdrop-filter:blur(var(--b,16px)) saturate(185%) brightness(1.08)}
.hero,.sec{--b:26px;position:relative;border-radius:30px;background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.055) 55%,rgba(255,255,255,.1));border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(255,255,255,.12),inset 1.5px 0 0 rgba(255,255,255,.2),inset -1px 0 0 rgba(255,255,255,.08),inset 0 0 28px rgba(255,255,255,.06),0 28px 60px -12px rgba(0,0,0,.55),0 4px 14px rgba(0,0,0,.35)}
.hero{overflow:hidden;padding:22px 14px 16px;text-align:center}
.hero:before{content:"";position:absolute;inset:-70% -40%;background:conic-gradient(from 0deg,transparent,rgba(125,211,252,.18),transparent 28%,rgba(165,180,252,.16),transparent 58%);animation:none;pointer-events:none}
.hero:after,.sec:after{content:"";position:absolute;left:-18%;top:-55%;width:80%;height:95%;background:radial-gradient(closest-side,rgba(255,255,255,.34),rgba(255,255,255,0));transform:rotate(-24deg);pointer-events:none;mix-blend-mode:screen}
@keyframes sp{to{transform:rotate(360deg)}}.hero>*{position:relative}
.sec{margin-top:14px;padding:14px;overflow:hidden;animation:none}.sec>*{position:relative}
.cover{margin:-22px -14px 12px;height:158px;position:relative;overflow:hidden}.cover img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(1.15) contrast(1.05)}.cover:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.14),transparent 30%,rgba(3,8,24,.92))}
.logo{width:64px;height:64px;margin:2px auto 4px;border-radius:22px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(145deg,rgba(255,255,255,.34),rgba(255,255,255,.07));border:1px solid rgba(255,255,255,.38);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),inset 0 -6px 14px rgba(56,189,248,.28),0 14px 30px rgba(14,116,244,.45);animation:none}
.logo .ic{width:34px;height:34px;stroke-width:1.6;filter:drop-shadow(0 2px 6px rgba(56,189,248,.8))}@keyframes fl2{50%{transform:translateY(-5px)}}
.title{font-size:27px;font-weight:900;letter-spacing:.07em;margin:4px 0 2px;background:linear-gradient(100deg,#fff,#a5e6ff 35%,#7dd3fc 50%,#fff 75%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:none;text-shadow:0 0 30px rgba(125,211,252,.25)}
@keyframes shn{to{background-position:260% 0}}.sub{font-size:12px;color:#bfe3ff;letter-spacing:.14em;text-transform:uppercase}
.by{display:inline-flex;align-items:center;gap:7px;margin-top:10px;padding:6px 15px;border-radius:22px;font-size:11px;font-weight:800;letter-spacing:.09em;color:#4a2a00;background:linear-gradient(180deg,#fff3c4,#fcd34d 55%,#f59e0b);border:1px solid rgba(255,255,255,.65);box-shadow:inset 0 1px 0 #fff,0 6px 18px rgba(245,158,11,.45)}
.by .ic{width:13px;height:13px}
.pills{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.pill{--b:10px;border:1px solid rgba(255,255,255,.28);border-radius:22px;padding:5px 12px;font-size:11px;color:#e8f6ff;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.05));box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}
.search{--b:12px;display:block;width:100%;margin:14px 0 8px;padding:14px 16px;border-radius:20px;border:1px solid rgba(255,255,255,.22);background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(255,255,255,.05));color:#fff;font-size:15px;outline:none;box-shadow:inset 0 2px 10px rgba(0,0,0,.45),inset 0 -1px 0 rgba(255,255,255,.25)}.search:focus{border-color:rgba(125,211,252,.9);box-shadow:inset 0 2px 10px rgba(0,0,0,.45),0 0 0 3px rgba(56,189,248,.28),0 0 24px rgba(56,189,248,.35)}.search::placeholder{color:#8fb7e8}
.tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}
.tab{--b:10px;flex:none;border:1px solid rgba(255,255,255,.26);background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.05));color:#eaf6ff;border-radius:16px;padding:8px 13px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.5);display:inline-flex;gap:6px;align-items:center}
.tab.on{background:linear-gradient(180deg,rgba(125,211,252,.95),rgba(37,99,235,.8));border-color:rgba(255,255,255,.6);color:#fff;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),0 6px 20px rgba(37,99,235,.6)}
.meta{font-size:11px;color:var(--mut);margin:2px 6px 9px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.card{--b:9px;position:relative;border-radius:22px;padding:13px 12px 12px;background:linear-gradient(150deg,rgba(255,255,255,.2),rgba(255,255,255,.05) 60%,rgba(255,255,255,.1));border:1px solid rgba(255,255,255,.2);min-height:112px;display:flex;flex-direction:column;gap:6px;overflow:hidden;animation:none;box-shadow:inset 0 1.2px 0 rgba(255,255,255,.6),inset 0 -1px 0 rgba(255,255,255,.08),0 14px 28px -8px rgba(0,0,0,.5)}
.card:before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0;background:var(--a,linear-gradient(#38bdf8,#2563eb));box-shadow:0 0 12px rgba(56,189,248,.8)}
.card:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,rgba(255,255,255,.22),rgba(255,255,255,0) 38%);pointer-events:none}
@keyframes in{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.no{position:absolute;top:10px;right:12px;font-size:10px;color:rgba(255,255,255,.55)}
.cic{width:38px;height:38px;border-radius:13px;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,255,255,.34),rgba(255,255,255,.07));border:1px solid rgba(255,255,255,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 6px 14px rgba(37,99,235,.35);color:#fff}.cic .ic{width:20px;height:20px}
.nm{font-weight:800;font-size:14px;color:#fff;word-break:break-word}.ds{font-size:11px;color:#d4e8ff;opacity:.9;flex:1;line-height:1.35}
.chip{--b:8px;align-self:flex-start;display:inline-flex;gap:6px;align-items:center;border:1px solid rgba(255,255,255,.7);border-radius:16px;padding:7px 12px;font-size:12px;font-weight:800;color:#052a47;background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(186,230,253,.55) 60%,rgba(125,211,252,.5));cursor:pointer;font-family:ui-monospace,Menlo,monospace;box-shadow:inset 0 1px 0 #fff,inset 0 -2px 6px rgba(56,189,248,.35),0 6px 16px rgba(14,165,233,.4);transition:transform .15s}.chip:active{transform:scale(.94)}
.chip.done{background:linear-gradient(180deg,rgba(220,252,231,.95),rgba(134,239,172,.7));color:#064e3b;box-shadow:inset 0 1px 0 #fff,0 6px 16px rgba(34,197,94,.5)}.card.done{border-color:rgba(74,222,128,.8);box-shadow:inset 0 1.2px 0 rgba(255,255,255,.6),0 0 0 2px rgba(74,222,128,.35),0 14px 28px -8px rgba(0,0,0,.5)}
.more{--b:12px;display:flex;gap:8px;align-items:center;justify-content:center;margin:18px auto 4px;border:1px solid rgba(255,255,255,.42);background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.07));color:#fff;padding:13px 28px;border-radius:30px;font-weight:800;font-size:14px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.7),0 10px 28px rgba(0,0,0,.4)}
.foot{text-align:center;font-size:11px;color:#a9cfff;margin:20px 0 8px;line-height:1.8}.foot b{color:#fcd34d}.foot .ic{width:12px;height:12px;color:#fb7185;fill:#fb7185}
.empty{grid-column:1/-1;text-align:center;color:var(--mut);padding:28px}
.sh{display:flex;align-items:center;gap:7px;font-size:11px;letter-spacing:.16em;color:#7dd3fc;font-weight:800;margin-bottom:11px;text-transform:uppercase}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:13px}.row:last-child{border:0}.row span{color:var(--mut);display:inline-flex;gap:7px;align-items:center}.row b{color:#fff;text-align:right;word-break:break-word}
.bar{margin:13px 0}.bl{display:flex;justify-content:space-between;font-size:11px;color:var(--mut);margin-bottom:6px;letter-spacing:.07em}.bl b{color:#fff}
.bt{height:14px;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(255,255,255,.06));border-radius:10px;overflow:hidden;box-shadow:inset 0 2px 5px rgba(0,0,0,.5),0 1px 0 rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.1)}
.bf{height:100%;width:0;border-radius:10px;transition:width 1.4s cubic-bezier(.2,.8,.2,1);position:relative;box-shadow:0 0 14px rgba(56,189,248,.6)}.bf:before{content:"";position:absolute;left:0;right:0;top:0;height:46%;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0));border-radius:10px 10px 0 0}.bf:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:none}@keyframes sw{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tile{--b:10px;position:relative;border-radius:20px;padding:13px;background:linear-gradient(150deg,rgba(255,255,255,.17),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 10px 22px -8px rgba(0,0,0,.45)}
.tile i{font-style:normal;display:inline-flex;width:34px;height:34px;border-radius:12px;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,255,255,.3),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.65);color:#bae6fd}.tile i .ic{width:18px;height:18px}
.tile b{display:block;font-size:19px;margin-top:8px;color:#fff}.tile span{font-size:10px;color:var(--mut);letter-spacing:.11em}
.chips{display:flex;flex-wrap:wrap;gap:8px}.c{--b:8px;display:inline-flex;gap:6px;align-items:center;border:1px solid rgba(255,255,255,.22);background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.04));color:#e4f2ff;border-radius:14px;padding:7px 11px;font-size:11px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}
.on{color:#4ade80}.off{color:#fb7185}.gold{color:#fcd34d}
.big{font-size:56px;font-weight:900;line-height:1;background:linear-gradient(180deg,#fff,#a5e6ff);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 18px rgba(56,189,248,.45))}.big small{font-size:16px;color:#7dd3fc;-webkit-text-fill-color:#7dd3fc;margin-left:5px}
.live{display:inline-flex;gap:8px;align-items:center;border:1px solid rgba(74,222,128,.55);background:linear-gradient(180deg,rgba(74,222,128,.28),rgba(22,163,74,.12));color:#86efac;border-radius:24px;padding:7px 15px;font-weight:800;font-size:13px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 0 22px rgba(74,222,128,.25)}.dot{width:9px;height:9px;border-radius:50%;background:#4ade80;animation:pu 1.4s infinite}@keyframes pu{0%{box-shadow:0 0 0 0 rgba(74,222,128,.7)}100%{box-shadow:0 0 0 12px rgba(74,222,128,0)}}
.btns{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin-top:16px}
.btn{--b:10px;display:inline-flex;gap:7px;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.5);border-radius:18px;padding:13px 8px;font-weight:800;font-size:13px;color:#fff;background:linear-gradient(180deg,rgba(125,211,252,.85),rgba(37,99,235,.72) 55%,rgba(30,64,175,.7));cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),inset 0 -3px 8px rgba(30,64,175,.5),0 10px 24px rgba(37,99,235,.5);transition:transform .15s;text-shadow:0 1px 2px rgba(0,30,90,.5)}.btn:active{transform:scale(.95)}
.btn.done{background:linear-gradient(180deg,rgba(134,239,172,.9),rgba(22,163,74,.75));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),0 10px 24px rgba(34,197,94,.5)}
.owner-grid{grid-template-columns:1fr}.owner-card{display:flex;flex-direction:row;align-items:center;min-height:118px}.owner-avatar{width:78px;height:78px;border-radius:50%;object-fit:cover;background:linear-gradient(145deg,#38bdf8,#2563eb);border:2px solid rgba(255,255,255,.65);flex:none}.owner-info{min-width:0;display:flex;flex-direction:column;gap:6px;padding-left:12px}.owner-info .chip{font-size:10px;padding:6px 9px}.warn{--b:10px;margin-top:14px;border-radius:20px;padding:12px 14px;font-size:11px;color:#ffd2da;background:linear-gradient(180deg,rgba(251,113,133,.22),rgba(127,29,29,.18));border:1px solid rgba(251,113,133,.4);text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
`;

const COPY = `function fb(t){try{var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.focus();a.select();document.execCommand('copy');document.body.removeChild(a)}catch(e){}}
function cp(t,el){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).catch(function(){fb(t)})}else{fb(t)}}catch(e){fb(t)}
var c=el.closest?el.closest('.card'):null;if(!el.__h)el.__h=el.innerHTML;el.classList.add('done');if(c)c.classList.add('done');el.textContent='✓ '+t;
setTimeout(function(){el.classList.remove('done');if(c)c.classList.remove('done');el.innerHTML=el.__h},1600)}
function bars(){setTimeout(function(){var f=document.querySelectorAll('.bf');for(var i=0;i<f.length;i++)f[i].style.width=f[i].getAttribute('data-w')+'%'},150)}
function count(id,to,ms){var e=document.getElementById(id);if(!e)return;var s=Date.now();(function t(){var p=Math.min(1,(Date.now()-s)/(ms||1200));e.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(t)})()}`;

const COVER = () => { const u = require('./banner').get(); return u ? `<div class="cover"><img src="${u}" alt=""></div>` : ''; };
const HEAD = (extra = '') => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}${extra}</style></head><body><div class="bg"><i></i><i></i><i></i><i></i></div>`;
const FOOT = (botName, line = '') => `<div class="foot">${line}Created by <b>${CREATOR}</b> <span class="heart">♥</span><br>Powered by ${esc(botName)}</div>`;
const ACCENTS = ['linear-gradient(#38bdf8,#2563eb)', 'linear-gradient(#818cf8,#6366f1)', 'linear-gradient(#22d3ee,#0ea5e9)', 'linear-gradient(#a78bfa,#7c3aed)', 'linear-gradient(#60a5fa,#1d4ed8)']

// ---------------- menu: category page ----------------
const menuPage = ({ botName, category, cmds, prefix, total, cats = [], page = 1, pages = 1 }) => HEAD() + `
<div class="hero">${COVER()}<div class="logo">{{ic:${iconName(category)}}}</div><div class="title">${esc(botName)}</div><div class="sub">${esc(category)} menu</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
<div class="pills"><span class="pill">${total} commands</span><span class="pill">Tap to copy</span>${pages > 1 ? `<span class="pill">Page ${page}/${pages}</span>` : ''}</div></div>
<div class="tabs" id="tabs"></div>
<input class="search" id="q" placeholder="🔍  Command khoj..." autocomplete="off">
<div class="meta" id="meta"></div><div class="grid" id="g"></div>
<button class="more" id="more" style="display:none"></button>
${FOOT(botName, pages > 1 ? `Next page: <b>${esc(prefix)}menu2 ${esc(category)} ${Math.min(page + 1, pages)}</b><br>` : `All categories: <b>${esc(prefix)}menu2</b><br>`)}
<script>${jsIcons([...cats.map((c) => c.i), 'copy'])}var D=${data(cmds)},CT=${data(cats)},CUR=${data(category)},P=${data(prefix)},AC=${data(ACCENTS)},N=0,STEP=40,Q='';${COPY}
(function(){var t=document.getElementById('tabs');CT.forEach(function(c){var b=document.createElement('button');b.className='tab'+(c.k===CUR?' on':'');b.innerHTML=I(c.i)+' '+c.k;b.onclick=function(){cp(P+'menu2 '+c.k,b);};t.appendChild(b)})})();
function list(){var q=Q.toLowerCase();return D.filter(function(c){return !q||c.n.indexOf(q)>-1||(c.d||'').toLowerCase().indexOf(q)>-1})}
function draw(reset){var g=document.getElementById('g');var l=list();if(reset){g.innerHTML='';N=0}
var end=Math.min(l.length,N+STEP);for(var i=N;i<end;i++){var c=l[i];var d=document.createElement('div');d.className='card';d.style.setProperty('--a',AC[i%AC.length]);d.style.animationDelay=((i-N)%12*40)+'ms';d.innerHTML='<span class="no">'+(i+1)+'</span><div class="nm"></div><div class="ds"></div>';
d.querySelector('.nm').textContent=c.n;d.querySelector('.ds').textContent=c.d||'';var b=document.createElement('button');b.className='chip';b.innerHTML=I('copy')+' '+P+c.n;(function(t,b){b.onclick=function(){cp(t,b)}})(P+c.n,b);d.appendChild(b);g.appendChild(d)}
N=end;if(!l.length)g.innerHTML='<div class="empty">Kichu pawa jay nai 😅</div>';
document.getElementById('meta').textContent=l.length+' / '+D.length+' dekhano hocche';var m=document.getElementById('more');var left=l.length-N;m.style.display=left>0?'block':'none';m.textContent='⏬ Aur dikhao • '+left+' bache'}
document.getElementById('more').onclick=function(){draw(false)};document.getElementById('q').oninput=function(){Q=this.value;draw(true)};draw(true);
</script></body></html>`;

// ---------------- menu: overview ----------------
const overviewPage = ({ botName, prefix, cats, total, featured = [], groups = {} }) => HEAD() + `
<div class="hero">${COVER()}<div class="logo">{{ic:shuriken}}</div><div class="title">${esc(botName)}</div><div class="sub">Power · Style · Control</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
<div class="pills"><span class="pill">${total} commands</span><span class="pill">${cats.length} categories</span><span class="pill">Prefix  ${esc(prefix)}</span></div></div>
${featured.length ? `<div class="sec"><div class="sh">⚡ Quick commands</div><div class="chips" id="fe"></div></div>` : ''}
<div id="nav" style="display:none;margin:12px 0"><button class="btn" id="back">↩ Back to categories</button></div>
<input class="search" id="q" placeholder="🔍  Category khoj..." autocomplete="off"><div class="meta" id="meta">Tap a category to open it here</div><div class="grid" id="g"></div>
${FOOT(botName)}
<script>${jsIcons([...cats.map((c) => c.i), 'folder', 'bolt'])}var D=${data(cats)},F=${data(featured)},P=${data(prefix)},G=${data(groups)},AC=${data(ACCENTS)},MAX=${Math.max(1, ...cats.map((c) => c.n))};${COPY}
(function(){var f=document.getElementById('fe');if(!f)return;F.forEach(function(n){var b=document.createElement('button');b.className='chip';b.innerHTML=I('bolt')+' '+P+n;b.onclick=function(){cp(P+n,b)};f.appendChild(b)})})();
function commandPage(key){var g=document.getElementById('g'),list=G[key]||[];document.getElementById('nav').style.display='block';document.getElementById('q').style.display='none';document.getElementById('meta').textContent=key+' · '+list.length+' commands';g.innerHTML='';list.forEach(function(c,i){var d=document.createElement('div');d.className='card';d.innerHTML='<span class="no">'+(i+1)+'</span><div class="nm"></div><div class="ds"></div>';d.querySelector('.nm').textContent=c.n;d.querySelector('.ds').textContent=c.d||'';var b=document.createElement('button');b.className='chip';b.innerHTML=I('folder')+' '+P+c.n;b.onclick=function(){cp(P+c.n,b)};d.appendChild(b);g.appendChild(d)})}
function draw(q){var g=document.getElementById('g');g.innerHTML='';var n=0;q=(q||'').toLowerCase();D.forEach(function(c,i){if(q&&c.k.indexOf(q)<0)return;n++;var d=document.createElement('div');d.className='card';d.style.setProperty('--a',AC[i%AC.length]);d.innerHTML='<span class="no">'+(i+1)+'</span><div class="cic"></div><div class="nm"></div><div class="ds"></div>';d.querySelector('.cic').innerHTML=I(c.i);d.querySelector('.nm').textContent=c.k;d.querySelector('.ds').innerHTML='<b style="color:#fde68a">'+c.n+'</b> commands';var b=document.createElement('button');b.className='chip';b.innerHTML=I('folder')+' Open category';b.onclick=function(){commandPage(c.k)};d.appendChild(b);g.appendChild(d)});if(!n)g.innerHTML='<div class="empty">No category found</div>'}
document.getElementById('back').onclick=function(){document.getElementById('nav').style.display='none';document.getElementById('q').style.display='block';document.getElementById('meta').textContent='Tap a category to open it here';draw(document.getElementById('q').value)};document.getElementById('q').oninput=function(){draw(this.value)};draw('');
</script></body></html>`;


// ---------------- owner cards ----------------
const OWNER_CSS = `@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=Rajdhani:wght@500;700&display=swap');@property --a{syntax:'<angle>';initial-value:0deg;inherits:false}@keyframes spin{to{--a:360deg}}@keyframes shine{to{background-position:-250% 0}}body{font-family:Rajdhani,system-ui,sans-serif;background:radial-gradient(circle at 15% 10%,#1747c955,transparent 45%),radial-gradient(circle at 90% 55%,#7a2cff44,transparent 45%),#02040d}.hero,.owner-card{border:2px solid transparent;background:linear-gradient(160deg,#111f4af2,#050a1cf7 70%) padding-box,conic-gradient(from var(--a),#1d4ed8,#67e8f9,#1d4ed8,#a855f7,#1d4ed8) border-box;animation:spin 6s linear infinite}.hero{padding-bottom:22px}.owner-title{font-family:Cinzel,serif;font-size:36px;letter-spacing:2px;background:linear-gradient(100deg,#b7791f,#fff6c2,#f5b301,#b7791f);-webkit-background-clip:text;background-clip:text;color:transparent;background-size:250% 100%;animation:shine 4s linear infinite}.owner-logo{border-radius:50%;outline:2px solid #ffd45c88;outline-offset:6px;background:linear-gradient(145deg,#fff1b0,#f5a800);color:#3b2300}.owner-card{padding:18px;min-height:0}.owner-card:after{background:linear-gradient(115deg,transparent 40%,#ffffff1f 50%,transparent 60%);background-size:250% 100%;animation:shine 5s linear infinite}.owner-card.gold{background:linear-gradient(160deg,#2a1d06f7,#0a0814fa 65%) padding-box,conic-gradient(from var(--a),#7a4b00,#fff3b0,#d69a00,#7a4b00,#fff3b0,#7a4b00) border-box}.owner-avatar{width:104px;height:104px;border:3px solid #62c8ff;box-shadow:0 0 24px #38bdf8aa}.gold .owner-avatar{border-color:#ffc83d;box-shadow:0 0 28px #ffbe2ecc}.owner-info{gap:8px}.owner-info .nm{font-family:Cinzel,serif;font-size:23px}.owner-info .ds{font-size:15px}.owner-info .chip{font-family:Rajdhani,system-ui,sans-serif;font-size:16px}.owner-card.gold .chip{background:linear-gradient(#ffe58a,#e79b00);color:#2b1800;border-color:#fff3b0}`;
const ownerPage = ({ botName, owners = [], buttons = [] }) => HEAD(OWNER_CSS) + `
<div class="hero"><div class="logo owner-logo">{{ic:crown}}</div><div class="owner-title">OWNERS</div><div class="sub">${esc(botName)}</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div><div class="pills"><span class="pill">{{ic:users}} ${owners.length} owners</span><span class="pill">{{ic:copy}} Tap number to copy</span></div></div>
<div class="grid owner-grid">${owners.map((o, i) => `<div class="card owner-card ${i === 0 ? 'gold' : ''}"><div class="top"><img class="owner-avatar" src="${esc(o.avatar || '')}" alt=""><div class="owner-info"><div class="nm">${esc(o.name || 'Owner')}</div><div class="ds"><span class="tag">{{ic:crown}} ${esc(o.role || 'Owner')}</span><br><b>+${esc(o.number)}</b></div></div></div><button class="chip" onclick="cp('+${esc(o.number)}',this)">{{ic:copy}} Copy number</button></div>`).join('')}</div>
<div class="btns" id="bt"></div>${FOOT(botName)}<script>${jsIcons(['copy','crown','users'])}var B=${data(buttons)};${COPY};(function(){var w=document.getElementById('bt');B.forEach(function(x){var b=document.createElement('button');b.className='btn';b.innerHTML=x.label;b.onclick=function(){cp(x.copy,b)};w.appendChild(b)})})();</script></body></html>`;

// ---------------- generic info page ----------------
// sections: [{title, rows:[[label,value]], bars:[{l,p,t,c}], tiles:[{i,v,l}], chips:[text], copy:[text]}]
const infoPage = ({ botName, icon: ic = '✨', title, sub = '', pills = [], sections = [], buttons = [], live = false }) => HEAD() + `
<div class="hero">${COVER()}<div class="logo">${ic}</div><div class="title">${esc(title)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}<div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
${live ? '<div style="margin-top:12px"><span class="live"><i class="dot"></i>ONLINE</span></div>' : ''}${pills.length ? `<div class="pills">${pills.map((p) => `<span class="pill">${esc(p)}</span>`).join('')}</div>` : ''}</div>
${sections.map((s, si) => `<div class="sec" style="animation-delay:${si * 80}ms">${s.title ? `<div class="sh">${esc(s.title)}</div>` : ''}
${(s.big || []).map((b) => `<div style="display:flex;justify-content:space-between;align-items:center"><div><div class="sub">${esc(b.l)}</div><div class="big"><span id="${b.id}">0</span><small>${esc(b.u || '')}</small></div></div></div>`).join('')}
${(s.tiles || []).length ? `<div class="tiles">${s.tiles.map((t) => `<div class="tile"><i>${t.i || ''}</i><b>${esc(t.v)}</b><span>${esc(t.l)}</span></div>`).join('')}</div>` : ''}
${(s.bars || []).map((b) => `<div class="bar"><div class="bl"><span>${esc(b.l)}</span><b>${esc(b.t)}</b></div><div class="bt"><div class="bf" data-w="${Math.max(2, Math.min(100, Math.round(b.p)))}" style="background:linear-gradient(90deg,${b.c || '#a855f7,#ec4899'})"></div></div></div>`).join('')}
${(s.rows || []).map((r) => `<div class="row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}
${(s.chips || []).length ? `<div class="chips">${s.chips.map((c) => `<span class="c">${esc(c)}</span>`).join('')}</div>` : ''}
${(s.lines || []).map((l) => `<div class="row"><span>${esc(l[0])}</span><b class="${l[2] || ''}">${esc(l[1])}</b></div>`).join('')}
</div>`).join('')}
${buttons.length ? `<div class="btns" id="bt"></div>` : ''}
${FOOT(botName)}
<script>${jsIcons(['copy'])}var B=${data(buttons)};${COPY}
(function(){var w=document.getElementById('bt');if(w)B.forEach(function(x){var b=document.createElement('button');b.className='btn';b.innerHTML=x.label;b.onclick=function(){cp(x.copy,b)};w.appendChild(b)})})();
bars();${sections.flatMap((s) => (s.big || []).map((b) => `count(${data(b.id)},${Number(b.v) || 0},1300);`)).join('')}
</script></body></html>`;


// ---------------- WhatsApp pairing pages ----------------
const stepsHtml = (number) => [['📱', 'Open WhatsApp on <b>+' + esc(number) + '</b>'], ['⚙️', 'Tap <b>⋮ / Settings ➜ Linked devices</b>'], ['🔗', 'Tap <b>Link a device</b> ➜ <b>Link with phone number instead</b>'], ['⌨️', 'Enter the code above and wait a few seconds']]
  .map((s, i) => `<div class="st" style="animation-delay:${300 + i * 140}ms"><i>${s[0]}</i><div><small>STEP ${i + 1}</small><div>${s[1]}</div></div></div>`).join('');

const PAIRCSS = `.ring{position:relative;width:132px;height:132px;margin:14px auto 4px}.ring svg{transform:rotate(-90deg)}.ring .t{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.ring .t b{font-size:34px;font-weight:900}.ring .t span{font-size:10px;letter-spacing:.14em;color:#d8b4fe}
.code{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:nowrap;margin:16px 0 8px}.dg{width:34px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:25px;font-weight:900;font-family:ui-monospace,Menlo,monospace;color:#fff;background:linear-gradient(160deg,#ffffff2e,#ffffff0d);border:1px solid #ffffff3a;box-shadow:0 8px 20px #0007,inset 0 1px 0 #ffffff40;animation:flip .7s cubic-bezier(.2,.8,.2,1) both}.dash{font-size:24px;color:#fcd34d;font-weight:900;padding:0 2px}
@keyframes flip{from{opacity:0;transform:rotateX(90deg) translateY(10px)}to{opacity:1;transform:none}}
.st{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #ffffff14;animation:in .5s both;font-size:13px}.st:last-child{border:0}.st i{font-style:normal;width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:19px;background:linear-gradient(135deg,#2563eb66,#06b6d466);flex:none}.st small{color:#fcd34d;font-size:9px;letter-spacing:.15em;font-weight:800}
.wait{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:6px;color:#d8b4fe;font-size:12px}.wait .dot{background:#fbbf24;animation:pu2 1.4s infinite}@keyframes pu2{0%{box-shadow:0 0 0 0 #fbbf2499}100%{box-shadow:0 0 0 12px #fbbf2400}}
.warn{margin-top:12px;border-radius:14px;padding:10px 12px;font-size:11px;color:#fecdd3;background:#7f1d1d44;border:1px solid #fb718566;text-align:center}
.okc{width:104px;height:104px;margin:6px auto 4px}.okc circle{stroke-dasharray:300;stroke-dashoffset:300;animation:dr 1s .1s ease forwards}.okc path{stroke-dasharray:60;stroke-dashoffset:60;animation:dr .6s .9s ease forwards}@keyframes dr{to{stroke-dashoffset:0}}
.bad{color:#fb7185}`;

// premium page that shows the pairing code
const pairCodePage = ({ botName, number, code, ttl = 60000, prefix, country }) => HEAD(PAIRCSS) + `
<div class="hero">${COVER()}<div class="logo">🔐</div><div class="title">Pair Device</div><div class="sub">link ${esc(botName)} to WhatsApp</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
<div class="pills"><span class="pill">${country ? esc(country) + ' ' : ''}+${esc(number)}</span><span class="pill">8-digit code</span></div></div>
<div class="sec" style="text-align:center"><div class="sh">Your pairing code</div>
<div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs><circle cx="66" cy="66" r="58" fill="none" stroke="#ffffff1c" stroke-width="9"/><circle id="arc" cx="66" cy="66" r="58" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="364.4" stroke-dashoffset="0"/></svg><div class="t"><b id="sec">${Math.round(ttl / 1000)}</b><span>SECONDS LEFT</span></div></div>
<div class="code" id="code"></div>
<button class="btn" id="cb" style="width:100%;max-width:260px">📋 Copy code</button>
<div class="wait" id="wt"><i class="dot"></i><span>Waiting for you to enter the code…</span></div></div>
<div class="sec"><div class="sh">How to link</div>${stepsHtml(number)}</div>
<div class="warn">🔒 Never share this code with anyone. It gives full access to the WhatsApp account.</div>
${FOOT(botName)}
<script>var C=${data(code)},TTL=${Number(ttl)},P=${data(prefix)};${COPY}
(function(){var w=document.getElementById('code');var a=C.split('');a.forEach(function(ch,i){var e=document.createElement(ch==='-'?'span':'div');e.className=ch==='-'?'dash':'dg';e.textContent=ch==='-'?'–':ch;e.style.animationDelay=(i*70)+'ms';w.appendChild(e)})})();
document.getElementById('cb').onclick=function(){cp(C.replace(/-/g,''),this)};
var s=Date.now(),L=364.4;(function t(){var left=Math.max(0,TTL-(Date.now()-s));document.getElementById('sec').textContent=Math.ceil(left/1000);document.getElementById('arc').style.strokeDashoffset=String(L*(1-left/TTL));
if(left>0){setTimeout(t,200)}else{document.getElementById('wt').innerHTML='<span class="bad">⌛ Code expired — send '+P+'pair2 '+${data('+' + number)}+' again</span>';document.getElementById('cb').style.display='none'}})();
</script></body></html>`;

// premium success page
const pairDonePage = ({ botName, number, prefix, country }) => HEAD(PAIRCSS) + `
<div class="hero">${COVER()}<svg class="okc" viewBox="0 0 104 104"><circle cx="52" cy="52" r="46" fill="#16a34a33" stroke="#4ade80" stroke-width="6" stroke-linecap="round"/><path d="M30 54l15 15 29-32" fill="none" stroke="#bbf7d0" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
<div class="title">Connected!</div><div class="sub">${esc(botName)} is now live</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
<div class="pills"><span class="pill">${country ? esc(country) + ' ' : ''}+${esc(number)}</span><span class="pill gold">session saved</span></div></div>
<div class="sec"><div class="sh">What now?</div>
<div class="row"><span>1</span><b>The bot sent a welcome message to your chat</b></div><div class="row"><span>2</span><b>Open the menu and explore</b></div><div class="row"><span>3</span><b>Sessions restart automatically</b></div></div>
<div class="btns" id="bt"></div>
<div class="warn" style="background:#14532d44;border-color:#4ade8066;color:#bbf7d0">✨ To disconnect any time: send ${esc(prefix)}unpair +${esc(number)}</div>
${FOOT(botName)}
<script>var P=${data(prefix)};${COPY}
[['📜 '+P+'menu',P+'menu'],['🌐 '+P+'menu2',P+'menu2'],['⚡ '+P+'p',P+'p'],['👑 '+P+'owner2',P+'owner2']].forEach(function(x){var b=document.createElement('button');b.className='btn';b.innerHTML=x[0];b.onclick=function(){cp(x[1],b)};document.getElementById('bt').appendChild(b)});
</script></body></html>`;

// failed / expired
const pairFailPage = ({ botName, number, prefix, reason }) => HEAD(PAIRCSS) + `
<div class="hero">${COVER()}<div class="logo">⌛</div><div class="title">${reason === 'expired' ? 'Code expired' : 'Could not pair'}</div><div class="sub">+${esc(number)}</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div></div>
<div class="sec"><div class="sh">Try again</div><div class="row"><span>1</span><b>Check the number is correct (with country code)</b></div><div class="row"><span>2</span><b>Make sure WhatsApp on that phone is open</b></div><div class="row"><span>3</span><b>Send the command again</b></div></div>
<div class="btns" id="bt"></div>${FOOT(botName)}
<script>var P=${data(prefix)};${COPY}var b=document.createElement('button');b.className='btn';b.innerHTML='🔄 '+P+'pair2 +${esc(number)}';b.onclick=function(){cp(P+'pair2 +${esc(number)}',b)};document.getElementById('bt').appendChild(b);
</script></body></html>`;

// ---------------- public pair portal (hosted at /pair and posted by .pairc) ----------------
const PORTALCSS = `.in{display:flex;gap:8px;margin:12px 0 4px}.in input{flex:1;min-width:0;padding:14px;border-radius:14px;border:1px solid #ffffff30;background:#00000055;color:#fff;font-size:16px;outline:none;letter-spacing:.04em}.in input:focus{border-color:#38bdf8;box-shadow:0 0 0 3px #38bdf833}.go{border:0;border-radius:14px;padding:0 18px;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(90deg,#2563eb,#06b6d4);cursor:pointer;box-shadow:0 6px 18px #2563eb66}.go[disabled]{opacity:.5}
.hint{font-size:11px;color:#93c5fd;margin:4px 2px}.err{color:#fb7185;font-size:12px;margin:8px 2px;min-height:16px}.spin{width:38px;height:38px;border-radius:50%;border:4px solid #ffffff22;border-top-color:#38bdf8;animation:sp 1s linear infinite;margin:14px auto}@keyframes sp{to{transform:rotate(360deg)}}
.stat{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:12px}.stat div{border-radius:14px;padding:10px 4px;background:#00000040;border:1px solid #ffffff1f;text-align:center}.stat b{display:block;font-size:19px}.stat span{font-size:9px;letter-spacing:.1em;color:#93c5fd}
.fb{display:none;margin-top:12px;padding:12px;border-radius:14px;background:#78350f44;border:1px solid #fbbf2466;color:#fde68a;font-size:12px;text-align:center}`;
const pairPortalPage = ({ botName, base = '', prefix }) => HEAD(PAIRCSS + PORTALCSS) + `
<div class="hero">${COVER()}<div class="logo">🔗</div><div class="title">Pair Portal</div><div class="sub">connect your number to ${esc(botName)}</div><div class="by">{{ic:crown}} CREATED BY ${CREATOR}</div>
<div class="stat"><div><b id="s1">–</b><span>BOTS ONLINE</span></div><div><b id="s2">–</b><span>PING</span></div><div><b id="s3">–</b><span>UPTIME</span></div></div></div>
<div class="sec" id="box"><div class="sh">1 · Your WhatsApp number</div>
<div class="in"><input id="num" type="tel" inputmode="numeric" placeholder="8801XXXXXXXXX" autocomplete="off"><button class="go" id="go">Get code</button></div>
<div class="hint">Country code first, no + or spaces. Only YOU will see your code.</div><div class="err" id="er"></div></div>
<div class="sec" id="wait" style="display:none;text-align:center"><div class="spin"></div><div class="hint">Talking to WhatsApp… generating your code</div></div>
<div id="out"></div>
<div class="fb" id="fb">This view cannot reach the server. Open the portal in your browser:<br><b id="fl"></b><br><button class="btn" id="fc" style="margin-top:8px">📋 Copy link</button></div>
${FOOT(botName, '🔒 Each visitor only ever sees their own code<br>')}
<script>var B=${data(base)},P=${data(prefix)},TOK='',TIMER=null;${COPY}
function $(i){return document.getElementById(i)}
function api(p,b){return fetch(B+'/pair/api/'+p,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{cache:'no-store'}).then(function(r){return r.json()})}
function up(s){var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+m+'m':m+'m'}
function st(){var t=Date.now();api('stats').then(function(s){$('s1').textContent=s.online+'/'+s.total;$('s2').textContent=(Date.now()-t)+' ms';$('s3').textContent=up(s.uptime);if(s.mode!=='public'){$('er').textContent=s.mode==='off'?'Pairing is switched off right now.':'Pairing is open for owners only.'}}).catch(function(){$('fb').style.display='block';$('fl').textContent=(B||location.origin)+'/pair';$('fc').onclick=function(){cp((B||location.origin)+'/pair',$('fc'))}})}
st();setInterval(st,6000);
function show(h){$('out').innerHTML=h}
function digits(c){return c.split('').map(function(ch,i){return ch==='-'?'<span class="dash">–</span>':'<div class="dg" style="animation-delay:'+(i*70)+'ms">'+ch+'</div>'}).join('')}
function poll(){api('status?token='+TOK).then(function(s){
 if(s.state==='loading'){return}
 if(s.state==='code'){$('wait').style.display='none';var left=Math.ceil(s.left/1000);show('<div class="sec" style="text-align:center"><div class="sh">2 · Your pairing code</div><div class="code">'+digits(s.code)+'</div><button class="btn" id="cb" style="width:100%;max-width:260px">📋 Copy code</button><div class="wait"><i class="dot"></i><span>Expires in <b id="lf">'+left+'</b>s — enter it in WhatsApp ➜ Linked devices ➜ Link with phone number</span></div></div>');$('cb').onclick=function(){cp(s.code.replace(/-/g,''),$('cb'))};return}
 if(s.state==='connected'){clearInterval(TIMER);$('wait').style.display='none';show('<div class="sec" style="text-align:center"><div class="logo">✅</div><div class="title">Connected!</div><div class="hint">+'+s.number+' is now linked. Send <b>'+P+'menu</b> to the bot in WhatsApp.</div></div>');$('go').disabled=false;return}
 clearInterval(TIMER);$('wait').style.display='none';$('go').disabled=false;show('<div class="sec" style="text-align:center"><div class="logo">⌛</div><div class="title">'+(s.state==='expired'?'Code expired':'Could not pair')+'</div><div class="hint">Check the number and try again.</div></div>')}).catch(function(){})}
$('go').onclick=function(){var n=$('num').value.replace(/\D/g,'');$('er').textContent='';if(n.length<8){$('er').textContent='Enter your full number with country code';return}
 $('go').disabled=true;$('wait').style.display='block';show('');
 api('request',{number:n}).then(function(r){if(r.error){$('wait').style.display='none';$('go').disabled=false;$('er').textContent=r.error;return}TOK=r.token;clearInterval(TIMER);TIMER=setInterval(poll,1500);poll()}).catch(function(){$('wait').style.display='none';$('go').disabled=false;$('fb').style.display='block';$('fl').textContent=(B||location.origin)+'/pair';$('fc').onclick=function(){cp((B||location.origin)+'/pair',$('fc'))}})}
</script></body></html>`;

// ---------------- .hack2 : animated prank terminal ----------------
const hackPage = ({ botName, target, ip, device, files, pass }) => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#020617;color:#7dd3fc;font-family:ui-monospace,Menlo,Consolas,monospace;padding:10px;overflow-x:hidden}
.w{position:relative;border:1px solid #0ea5e966;border-radius:16px;overflow:hidden;background:#030a1c;box-shadow:0 0 30px #0ea5e944,inset 0 0 40px #0ea5e91a}
canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.28}.bar{position:relative;display:flex;gap:7px;align-items:center;padding:10px 12px;background:linear-gradient(90deg,#0b1b3a,#0a2a4a);border-bottom:1px solid #0ea5e944}.d{width:11px;height:11px;border-radius:50%}.t{margin-left:8px;font-size:11px;color:#7dd3fc99}
#term{position:relative;padding:14px;min-height:330px;font-size:12px;line-height:1.65;white-space:pre-wrap;word-break:break-word}.ok{color:#4ade80}.wn{color:#fbbf24}.er{color:#f87171}.dim{color:#7dd3fc88}
.pb{display:inline-block;width:130px;height:9px;border-radius:5px;background:#0b2447;vertical-align:middle;overflow:hidden;margin:0 6px}.pb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22d3ee,#4ade80);transition:width .15s}
#res{display:none;position:relative;text-align:center;padding:18px 12px 20px;border-top:1px solid #0ea5e944;background:linear-gradient(180deg,#052e1666,#030a1c)}
.big{font-size:26px;font-weight:900;letter-spacing:.14em;color:#4ade80;text-shadow:0 0 18px #22c55e;animation:pl 1.2s ease-in-out infinite alternate}@keyframes pl{from{opacity:.75}to{opacity:1}}
.chk{width:74px;height:74px;margin:0 auto 6px}.chk circle{stroke-dasharray:240;stroke-dashoffset:240;animation:dr 1s ease forwards}.chk path{stroke-dasharray:50;stroke-dashoffset:50;animation:dr .6s .8s ease forwards}@keyframes dr{to{stroke-dashoffset:0}}
.k{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:12px 0 4px;text-align:left}.k div{border:1px solid #14532d;background:#05250f88;border-radius:10px;padding:7px 9px;font-size:11px;color:#bbf7d0}.k b{display:block;color:#4ade80;font-size:9px;letter-spacing:.12em}
.pr{margin-top:10px;font-size:11px;color:#fde68a}.ft{text-align:center;font-size:10px;color:#7dd3fc88;margin-top:8px}
</style></head><body><div class="w"><canvas id="mx"></canvas><div class="bar"><i class="d" style="background:#ff5f57"></i><i class="d" style="background:#febc2e"></i><i class="d" style="background:#28c840"></i><span class="t">${esc(botName)} — root@kakashi:~#</span></div>
<div id="term"></div>
<div id="res"><svg class="chk" viewBox="0 0 74 74"><circle cx="37" cy="37" r="33" fill="#16a34a22" stroke="#4ade80" stroke-width="4" stroke-linecap="round"/><path d="M21 38l11 11 22-24" fill="none" stroke="#bbf7d0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>
<div class="big">SUCCESS</div><div class="dim" style="font-size:11px">ACCESS GRANTED</div>
<div class="k"><div><b>TARGET</b>${esc(target)}</div><div><b>DEVICE</b>${esc(device)}</div><div><b>IP</b>${esc(ip)}</div><div><b>FILES</b>${files} copied</div></div>
<div class="pr">⚠️ Just a prank — nothing was hacked 😆</div></div></div>
<div class="ft">Created by ${CREATOR} ♥ ${esc(botName)}</div>
<script>
var T=${data(target)},IP=${data(ip)},DV=${data(device)},FL=${files},PW=${data(pass)};
var L=[['[*] Starting exploit kit v3.1','dim'],['[*] Resolving target '+T+' ...',''],['[+] Device found: '+DV,'ok'],['[+] IP address: '+IP,'ok'],['[*] Bypassing firewall','bar'],['[!] 2FA detected — brute forcing','wn'],['[*] Cracking password','bar'],['[+] Password found: '+PW,'ok'],['[*] Reading chats / media','bar'],['[+] '+FL+' files indexed','ok'],['[*] Uploading data to server','bar'],['[+] Upload complete','ok']];
var term=document.getElementById('term'),i=0;
function typeLine(txt,cls,done){var d=document.createElement('div');if(cls&&cls!=='bar')d.className=cls;term.appendChild(d);var k=0;(function s(){d.textContent=txt.slice(0,++k);if(k<txt.length)setTimeout(s,14);else done(d)})()}
function bar(d,done){var w=document.createElement('span');w.className='pb';var b=document.createElement('i');w.appendChild(b);var p=document.createElement('span');p.className='dim';d.appendChild(w);d.appendChild(p);var v=0;(function s(){v+=Math.floor(Math.random()*9)+3;if(v>100)v=100;b.style.width=v+'%';p.textContent=v+'%';if(v<100)setTimeout(s,70);else done()})()}
function next(){if(i>=L.length){setTimeout(fin,500);return}var x=L[i++];typeLine(x[0],x[1],function(d){if(x[1]==='bar'||/^\[\*\] (Bypassing|Cracking|Reading|Uploading)/.test(x[0]))bar(d,function(){setTimeout(next,160)});else setTimeout(next,220)})}
function fin(){document.getElementById('res').style.display='block';term.style.minHeight='0'}
next();
// matrix rain
var c=document.getElementById('mx'),x=c.getContext('2d');function rs(){c.width=c.offsetWidth;c.height=c.offsetHeight}rs();var cols=Math.floor(c.width/14),dr=[];for(var j=0;j<cols;j++)dr[j]=Math.random()*c.height/14;
setInterval(function(){x.fillStyle='rgba(3,10,28,.18)';x.fillRect(0,0,c.width,c.height);x.fillStyle='#22d3ee';x.font='13px monospace';for(var j=0;j<cols;j++){x.fillText(String.fromCharCode(0x30A0+Math.random()*60),j*14,dr[j]*14);if(dr[j]*14>c.height&&Math.random()>.97)dr[j]=0;dr[j]++}},60);
</script></body></html>`;

const W = (f) => (...a) => require('./icons').iconize(f(...a));
module.exports = { hackPage: W(hackPage), pairPortalPage: W(pairPortalPage), menuPage: W(menuPage), overviewPage: W(overviewPage), ownerPage: W(ownerPage), infoPage: W(infoPage), pairCodePage: W(pairCodePage), pairDonePage: W(pairDonePage), pairFailPage: W(pairFailPage), icon, iconName, CREATOR };
