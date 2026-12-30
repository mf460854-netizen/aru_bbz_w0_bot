// .ping — animated "web dashboard" status card (mp4 that loops like a gif) + server info + buttons.
// Order of attempts: animated card with buttons -> animated card alone -> mini fallback video -> text card. No still picture is ever sent.
const fs = require('fs');
const os = require('os');
const path = require('path');
const theme = require('../lib/theme');
const pingcard = require('../lib/pingcard');
const buttons = require('../lib/buttons');
const config = require('../config');
const { sc } = require('../lib/util');

const captionOf = (ms, name) => {
  const s = pingcard.stats();
  return theme.box('⚡ sᴇʀᴠᴇʀ sᴛᴀᴛᴜs', [
    `🏓 ${sc('response')} : ${ms} ms`,
    `🟢 ${sc('status')} : ${sc('online')}`,
    `⏱️ ${sc('uptime')} : ${s.up}`,
    `🧠 ${sc('cpu')} : ${s.cpu}% (${s.cores} ${sc('cores')})`,
    `💾 ${sc('ram')} : ${s.ramText}`,
    `🤖 ${sc('bot mem')} : ${s.botText}`,
    `🖥️ ${sc('host')} : ${s.plat}`,
    `🟩 ${sc('node')} : ${s.node}`,
    '',
    `✨ ${name}`
  ]);
};

module.exports = {
  name: 'ping',
  category: 'system',
  description: 'bot speed + server info (animated card)',
  run: async ({ sock, jid, send, msg, sessionId }) => {
    const t0 = Date.now();
    let first = null;
    try { first = await send({ text: theme.pingingText() }); } catch (_) { /* fall through */ }
    const ms = Math.max(1, Date.now() - t0);
    let name = config.botName;
    try { name = theme.nameOf(sessionId) || name; } catch (_) {}
    const caption = captionOf(ms, name);
    const done = () => { if (first && first.key) sock.sendMessage(jid, { delete: first.key }).catch(() => {}); };

    let file = null;
    try {
      const video = await pingcard.makeAnimated(ms, name);
      file = path.join(os.tmpdir(), `kk_pingcard_${Date.now()}.mp4`);
      fs.writeFileSync(file, video);
      try {
        await buttons.send(sock, jid, {
          video: file, caption, footer: name,
          buttons: [
            { id: `${config.prefix}menu`, text: '📜 ᴍᴇɴᴜ' },
            { id: `${config.prefix}owner`, text: '👑 ᴏᴡɴᴇʀ' },
            { id: `${config.prefix}ping`, text: '🔄 ᴘɪɴɢ ᴀɢᴀɪɴ' }
          ]
        }, msg);
        return done();
      } catch (e) { console.error('[ping buttons]', e.message); }
      await sock.sendMessage(jid, { video, gifPlayback: true, mimetype: 'video/mp4', caption }, { quoted: msg });
      return done();
    } catch (error) {
      console.error('[ping animated]', error.message);
    } finally { if (file) setTimeout(() => fs.unlink(file, () => {}), 60000); }

    // the full animated card failed (e.g. ffmpeg missing on this host) — fall back to a small
    // pre-rendered mini video, never a static picture.
    try {
      const mini = path.join(__dirname, '..', 'assets', 'ping-mini.mp4');
      if (fs.existsSync(mini)) { await sock.sendMessage(jid, { video: fs.readFileSync(mini), gifPlayback: true, mimetype: 'video/mp4', caption }, { quoted: msg }); return done(); }
    } catch (error) { console.error('[ping mini video]', error.message); }
    if (first && first.key) {
      try { return await sock.sendMessage(jid, { text: caption, edit: first.key }); } catch (_) { /* edit not possible */ }
    }
    return send({ text: caption });
  }
};
