// Tiny ffmpeg runner for .tomp3 / .tomp4 / .bass / .volume
// Uses the `ffmpeg-static` package when installed, otherwise the system `ffmpeg`.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const media = require('./media');

const bin = () => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch (_) { return 'ffmpeg'; } };

const run = (args) => new Promise((resolve, reject) => {
  execFile(bin(), ['-y', '-hide_banner', '-loglevel', 'error', ...args], { timeout: 180000, maxBuffer: 1 << 24 }, (err, _o, stderr) => {
    if (err) return reject(new Error(err.code === 'ENOENT' ? 'ffmpeg is not installed' : String(stderr || err.message).split('\n')[0]));
    resolve();
  });
});

const tmp = (ext) => path.join(os.tmpdir(), `kk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`);

// the audio/video the person sent or replied to -> { buffer, type, mimetype } | null
const input = async (ctx) => {
  let file = await media.fromMessage(ctx.msg.message);
  if (!file || !['audio', 'video'].includes(file.type)) file = await media.downloadQuoted(ctx.sock, ctx.msg);
  return file && ['audio', 'video'].includes(file.type) ? file : null;
};

// convert(file, outExt, ffmpegArgsBuilder(inPath,outPath)) -> Buffer
const convert = async (file, outExt, build) => {
  const inExt = file.type === 'video' ? 'mp4' : 'ogg';
  const a = tmp(inExt), b = tmp(outExt);
  try {
    fs.writeFileSync(a, file.buffer);
    await run(build(a, b));
    return fs.readFileSync(b);
  } finally { fs.unlink(a, () => {}); fs.unlink(b, () => {}); }
};

module.exports = { input, convert, run };
