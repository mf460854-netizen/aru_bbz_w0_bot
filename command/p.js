// .p — the ping as an in-chat WEB VIEW: live-looking server dashboard. (.ping stays the animated video card.)
const os = require('os');
const fs = require('fs');
const axios = require('axios');
const pingcard = require('../lib/pingcard');
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');

const loopLag = () => new Promise((ok) => { const t = process.hrtime.bigint(); setImmediate(() => ok(Number(process.hrtime.bigint() - t) / 1e6)); });
const netPing = async () => { const t = Date.now(); try { await axios.head('https://web.whatsapp.com', { timeout: 3000, validateStatus: () => true }); return Date.now() - t; } catch (_) { return null; } };
const disk = async () => { try { const s = await fs.promises.statfs('/'); const total = s.blocks * s.bsize, free = s.bavail * s.bsize; return { pct: Math.round(((total - free) / total) * 100), text: `${((total - free) / 1073741824).toFixed(1)} / ${(total / 1073741824).toFixed(1)} GB` }; } catch (_) { return null; } };
const ago = (s) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };

module.exports = {
  name: 'p',
  alias: ['webping', 'pingweb'],
  category: 'system',
  description: 'ping as a web-view dashboard card',
  run: async (ctx) => {
    const t0 = Date.now();
    const sent = Number((ctx.msg.messageTimestamp && ctx.msg.messageTimestamp.low) || ctx.msg.messageTimestamp) * 1000;
    const lag = sent ? Date.now() - sent : 0;
    const [net, loop, dk] = await Promise.all([netPing(), loopLag(), disk()]);
    const ms = lag > 0 && lag < 10000 ? lag : Math.max(1, Date.now() - t0);
    const s = pingcard.stats(); const snap = (() => { try { return require('../lib/webpanel').snapshot(); } catch (_) { return {}; } })();
    const name = webcmd.botName(ctx); const mem = process.memoryUsage();
    const speed = Math.max(4, Math.min(100, Math.round(100 - ms / 15)));
    const la = os.loadavg().map((x) => x.toFixed(2));
    const page = () => pages.infoPage({
      botName: name, icon: '⚡', title: name, sub: 'server status', live: true, pills: [`v${require('../package.json').version}`, `${snap.commands || '—'} commands`, new Date().toLocaleTimeString()],
      sections: [
        { title: 'Response', big: [{ id: 'ms', l: 'MESSAGE LATENCY', v: ms, u: 'ms' }], tiles: [
          { i: '🌐', v: net == null ? '—' : net + ' ms', l: 'WHATSAPP WEB' }, { i: '🔁', v: loop.toFixed(1) + ' ms', l: 'EVENT LOOP' },
          { i: '🤖', v: `${snap.online ?? '—'}/${snap.sessions ?? '—'}`, l: 'BOTS ONLINE' }, { i: '📦', v: String(snap.commands || '—'), l: 'COMMANDS' }] },
        { title: 'Resources', bars: [
          { l: 'CPU LOAD', p: s.cpu, t: s.cpu + '%', c: '#38bdf8,#6366f1' }, { l: 'SYSTEM RAM', p: s.ramPct, t: s.ramText, c: '#34d399,#10b981' },
          { l: 'BOT HEAP', p: (mem.heapUsed / mem.heapTotal) * 100, t: `${Math.round(mem.heapUsed / 1048576)} / ${Math.round(mem.heapTotal / 1048576)} MB`, c: '#f472b6,#a855f7' },
          ...(dk ? [{ l: 'DISK', p: dk.pct, t: dk.text, c: '#fb923c,#ef4444' }] : []), { l: 'SPEED SCORE', p: speed, t: speed + '%', c: '#fbbf24,#f97316' }] },
        { title: 'Server', rows: [['⏱ Bot uptime', s.up], ['🖥 System uptime', ago(os.uptime())], ['🧩 Platform', `${s.plat} (${os.release()})`], ['⚙ CPU', `${((os.cpus()[0] || {}).model || '—').slice(0, 30)} ×${s.cores}`], ['📈 Load avg', la.join(' / ')], ['🟩 Node', s.node], ['🏷 Host', s.host], ['🧠 RSS', Math.round(mem.rss / 1048576) + ' MB']] }
      ],
      buttons: [{ label: '📜 ' + config.prefix + 'menu2', copy: config.prefix + 'menu2' }, { label: '👑 ' + config.prefix + 'owner2', copy: config.prefix + 'owner2' }, { label: '🤖 ' + config.prefix + 'botinfo2', copy: config.prefix + 'botinfo2' }, { label: '🔄 ' + config.prefix + 'p', copy: config.prefix + 'p' }]
    });
    return webcmd.reply(ctx, page, '⚡ ᴘɪɴɢ', [`🏓 ${ms} ms`, `🧠 CPU ${s.cpu}% • RAM ${s.ramText}`, `⏱ ${s.up}`, `🖥 ${s.plat}`, `🟩 ${s.node}`]);
  }
};
