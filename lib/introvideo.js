// The Kakashi X MD intro video: pre-rendered visuals + background music (assets/kakashi-intro.mp4) and a Bangla
// voice-over made with the bot's own TTS (lib/voice.js) the first time it is needed, then cached.
//   no internet / TTS down -> the video is still sent, with the music only.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
const VISUAL = path.join(ROOT, 'assets', 'kakashi-intro.mp4');
const SCRIPT = path.join(ROOT, 'assets', 'intro-script.json');
const CACHE_DIR = path.join(ROOT, 'data', 'cache');
const bin = () => { try { const p = require('ffmpeg-static'); return typeof p === 'string' && p ? p : 'ffmpeg'; } catch (_) { return 'ffmpeg'; } };

const ff = (args) => new Promise((ok, bad) => execFile(bin(), ['-y', '-hide_banner', ...args], { timeout: 240000, maxBuffer: 1 << 25 }, (e, out, err) => (e ? bad(new Error(String(err || e.message).split('\n').slice(-3).join(' ').slice(0, 300))) : ok(String(err || '')))));
const duration = async (file) => {
  const out = await ff(['-i', file, '-f', 'null', '-']).catch((e) => e.message);
  const m = /Duration:\s*(\d+):(\d+):(\d+\.\d+)/.exec(out); return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
};
const scenes = () => JSON.parse(fs.readFileSync(SCRIPT, 'utf8'));
const hashOf = () => crypto.createHash('sha1').update(fs.readFileSync(SCRIPT)).update(String(fs.statSync(VISUAL).size)).digest('hex').slice(0, 12);
const cachedFile = () => path.join(CACHE_DIR, `kakashi-intro-${hashOf()}.mp4`);

let building = null;
const build = async (speak) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kk_intro_'));
  try {
    const list = scenes(); const total = list[list.length - 1].start + list[list.length - 1].dur;
    const parts = []; let voiced = 0;
    for (let i = 0; i < list.length; i++) {
      const sc = list[i]; const wav = path.join(tmp, `s${i}.wav`);
      let ok = false;
      try {
        const { buffer } = await speak(sc.text);
        const mp3 = path.join(tmp, `s${i}.mp3`); fs.writeFileSync(mp3, buffer);
        const len = await duration(mp3); const room = sc.dur - 0.5;
        const tempo = len > room && len > 0 ? Math.min(1.4, len / room) : 1;
        await ff(['-i', mp3, '-af', `aresample=44100,${tempo > 1.01 ? `atempo=${tempo.toFixed(3)},` : ''}adelay=350|350,apad=whole_dur=${sc.dur}`, '-ac', '2', '-t', String(sc.dur), wav]);
        ok = true; voiced++;
      } catch (e) { console.error('[introvideo] scene', i, e.message); }
      if (!ok) await ff(['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', String(sc.dur), wav]);
      parts.push(wav);
    }
    if (!voiced) return null;
    const listFile = path.join(tmp, 'list.txt'); fs.writeFileSync(listFile, parts.map((p) => `file '${p}'`).join('\n'));
    const voice = path.join(tmp, 'voice.wav'); await ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', voice]);
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const out = cachedFile(), part = out + '.part';
    await ff(['-i', VISUAL, '-i', voice, '-filter_complex', '[0:a]volume=0.55[m];[1:a]volume=1.0[v];[m][v]amix=inputs=2:duration=first,volume=2[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-t', String(total), '-movflags', '+faststart', '-f', 'mp4', part]);
    fs.renameSync(part, out);
    for (const f of fs.readdirSync(CACHE_DIR)) if (f.startsWith('kakashi-intro-') && path.join(CACHE_DIR, f) !== out) try { fs.unlinkSync(path.join(CACHE_DIR, f)); } catch (_) {}
    return out;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
};

// -> { file, voiced }
const get = async (speak = require('./voice').speak) => {
  if (!fs.existsSync(VISUAL)) throw new Error('assets/kakashi-intro.mp4 is missing');
  const hit = cachedFile(); if (fs.existsSync(hit)) return { file: hit, voiced: true };
  if (!building) building = build(speak).finally(() => { building = null; });
  const made = await building.catch((e) => { console.error('[introvideo]', e.message); return null; });
  return made ? { file: made, voiced: true } : { file: VISUAL, voiced: false };
};
const ready = () => { try { return fs.existsSync(cachedFile()); } catch (_) { return false; } };

// send the video in a chat
const send = async (ctx, caption) => {
  // a premium owner's own .mybotvideo replaces the shared intro video for THEIR session only (no auto voice-over)
  try {
    const own = require('./sessioncustom').videoPath(ctx.sessionId);
    if (own) { await ctx.sock.sendMessage(ctx.jid, { video: { url: own }, mimetype: 'video/mp4', caption }, { quoted: ctx.msg }); return true; }
  } catch (_) { /* fall through to the shared video */ }
  if (!ready()) ctx.sock.sendMessage(ctx.jid, { text: '🎬 preparing the intro video with voice-over — first time only, about a minute…' }).catch(() => {});
  const { file, voiced } = await get();
  await ctx.sock.sendMessage(ctx.jid, { video: { url: file }, mimetype: 'video/mp4', caption: caption + (voiced ? '' : '\n\n(voice-over unavailable right now)') }, { quoted: ctx.msg });
  return voiced;
};
module.exports = { get, send, ready, build };
