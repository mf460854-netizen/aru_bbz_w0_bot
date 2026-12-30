/* ====================================================================================
   Animated "web dashboard" ping card  (mp4 that plays like a gif)
   - every text is rendered through sharp's own text engine with the bundled font, so it
     never turns into empty boxes on a server that has no system fonts
   - bars fill up, the ms counter counts up and the ONLINE dot pulses
   ==================================================================================== */
const os = require('os');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const FONT = path.join(__dirname, '..', 'assets', 'welcome-font.ttf');

const W = 800, H = 450, FRAMES = 22, FPS = 11;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const txt = async (text, size, color = '#ffffff', bold = true) => {
  const markup = `<span foreground="${color}">${esc(text)}</span>`;
  return sharp({ text: { text: markup, font: `DejaVu Sans ${bold ? 'Bold ' : ''}${size}`, fontfile: FONT, rgba: true, dpi: 72 } }).png().toBuffer();
};

const fmtUp = (s) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m ${Math.floor(s % 60)}s`; };

const stats = () => {
  const total = os.totalmem(), free = os.freemem(), cores = os.cpus().length || 1;
  const rss = process.memoryUsage().rss;
  const cpu = Math.min(100, Math.round((os.loadavg()[0] / cores) * 100));
  return {
    cores, cpu,
    ramPct: Math.round(((total - free) / total) * 100),
    ramText: `${((total - free) / 1073741824).toFixed(1)} / ${(total / 1073741824).toFixed(1)} GB`,
    botPct: Math.min(100, Math.round((rss / total) * 100)),
    botText: `${Math.round(rss / 1048576)} MB`,
    up: fmtUp(process.uptime()), host: os.hostname().slice(0, 18), plat: `${os.platform()} ${os.arch()}`, node: process.version
  };
};

const makeAnimated = async (ms, botName = 'SXTLOVE') => {
  const s = stats();
  const speed = Math.max(4, Math.min(100, Math.round(100 - ms / 15)));
  const rows = [
    { label: 'CPU LOAD', pct: s.cpu, val: `${s.cpu}%`, c1: '#38bdf8', c2: '#6366f1' },
    { label: 'SYSTEM RAM', pct: s.ramPct, val: s.ramText, c1: '#34d399', c2: '#10b981' },
    { label: 'BOT MEMORY', pct: Math.max(s.botPct, 3), val: s.botText, c1: '#f472b6', c2: '#a855f7' },
    { label: 'SPEED', pct: speed, val: `${speed}%`, c1: '#fbbf24', c2: '#f97316' }
  ];
  const RY = (i) => 138 + i * 52, BX = 60, BW = 330;

  // static layer: background + window + empty bar tracks, then all static texts
  const baseSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070b16"/><stop offset="1" stop-color="#17133a"/></linearGradient>
    <linearGradient id="hd" x1="0" x2="1"><stop offset="0" stop-color="#1b2745"/><stop offset="1" stop-color="#241a4d"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <circle cx="90" cy="60" r="150" fill="#3b82f6" opacity="0.10"/><circle cx="730" cy="410" r="170" fill="#a855f7" opacity="0.12"/>
    <rect x="24" y="24" width="752" height="402" rx="20" fill="#0d1426" stroke="#2a3a63" stroke-width="2"/>
    <path d="M24 44a20 20 0 0 1 20-20h712a20 20 0 0 1 20 20v30H24z" fill="url(#hd)"/>
    <circle cx="52" cy="49" r="7" fill="#ff5f57"/><circle cx="76" cy="49" r="7" fill="#febc2e"/><circle cx="100" cy="49" r="7" fill="#28c840"/>
    <rect x="200" y="36" width="400" height="26" rx="13" fill="#0a1020" stroke="#2f4170"/>
    <line x1="520" y1="100" x2="520" y2="330" stroke="#22305a" stroke-width="2"/>
    ${rows.map((_, i) => `<rect x="${BX}" y="${RY(i) + 6}" width="${BW}" height="14" rx="7" fill="#17213f"/>`).join('')}
    <rect x="44" y="352" width="712" height="52" rx="14" fill="#101a33" stroke="#22305a"/>
    <rect x="548" y="268" width="196" height="40" rx="20" fill="#0f2a22" stroke="#1f7a55"/>
  </svg>`;
  const layers = [];
  const put = async (t, x, y, size, color, bold = true) => { const b = await txt(t, size, color, bold); layers.push({ input: b, left: Math.round(x), top: Math.round(y) }); return b; };
  await put('sxtlove.server/status', 312, 40, 13, '#9db4ff', false);
  for (let i = 0; i < rows.length; i++) {
    await put(rows[i].label, BX, RY(i) - 14, 12, '#8aa0d6');
    const v = await txt(rows[i].val, 13, '#ffffff'); const m = await sharp(v).metadata();
    layers.push({ input: v, left: BX + BW - m.width, top: RY(i) - 15 });
  }
  await put(botName.toUpperCase().slice(0, 16), 548, 96, 15, '#c4b5fd');
  await put('RESPONSE', 548, 124, 12, '#8aa0d6');
  await put('ms', 690, 196, 18, '#7dd3fc');
  await put('ONLINE', 600, 277, 15, '#34d399');
  const chips = [`NODE ${s.node}`, s.plat.toUpperCase(), `${s.cores} CORES`, `UP ${s.up}`];
  let cx = 62;
  for (const c of chips) { const b = await txt(c, 12, '#a5b4fc'); const m = await sharp(b).metadata(); layers.push({ input: b, left: cx, top: 369 }); cx += m.width + 34; }
  const base = await sharp(Buffer.from(baseSvg)).composite(layers).png().toBuffer();

  const dir = path.join(os.tmpdir(), `kk_ping_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  fs.mkdirSync(dir, { recursive: true });
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  try {
    for (let f = 0; f < FRAMES; f++) {
      const t = ease(Math.min(1, f / (FRAMES * 0.6)));
      const shimmer = ((f / FRAMES) * (BW + 80)) - 40;
      const bars = rows.map((r, i) => {
        const w = Math.max(10, Math.round((BW * r.pct / 100) * t));
        return `<defs><linearGradient id="g${i}" x1="0" x2="1"><stop offset="0" stop-color="${r.c1}"/><stop offset="1" stop-color="${r.c2}"/></linearGradient>
          <clipPath id="c${i}"><rect x="${BX}" y="${RY(i) + 6}" width="${w}" height="14" rx="7"/></clipPath></defs>
          <rect x="${BX}" y="${RY(i) + 6}" width="${w}" height="14" rx="7" fill="url(#g${i})"/>
          <rect x="${BX + shimmer}" y="${RY(i) + 6}" width="38" height="14" fill="#fff" opacity="0.28" clip-path="url(#c${i})" transform="skewX(-20)" />`;
      }).join('');
      const pulse = 5 + 3 * Math.sin((f / FRAMES) * Math.PI * 2);
      const glow = 0.25 + 0.2 * Math.sin((f / FRAMES) * Math.PI * 2);
      const over = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${bars}
        <circle cx="572" cy="288" r="${pulse + 5}" fill="#34d399" opacity="${glow}"/><circle cx="572" cy="288" r="5" fill="#34d399"/>
        <rect x="548" y="228" width="${Math.round(196 * t)}" height="3" rx="2" fill="#38bdf8" opacity="0.8"/></svg>`;
      const shown = Math.round(ms * ease(Math.min(1, f / (FRAMES * 0.55))));
      const num = await txt(String(shown), 54, '#ffffff');
      const nm = await sharp(num).metadata();
      const frame = await sharp(base).composite([
        { input: Buffer.from(over), left: 0, top: 0 },
        { input: num, left: Math.max(548, 676 - nm.width), top: 138 }
      ]).png().toBuffer();
      fs.writeFileSync(path.join(dir, `f${String(f).padStart(3, '0')}.png`), frame);
    }
    const out = path.join(dir, 'ping.mp4');
    await require('./ffmpeg').run(['-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-vf', 'scale=800:450', '-movflags', '+faststart', '-an', out]);
    const buf = fs.readFileSync(out);
    return buf;
  } finally { fs.rm(dir, { recursive: true, force: true }, () => {}); }
};

module.exports.makeAnimated = makeAnimated;
module.exports.stats = stats;
