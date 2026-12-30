// .vvfix [number] (owner) — shows which WhatsApp identity this number uses and repairs it when .vv does not work.
// .vv needs the "Android" identity. If a session was pushed back to the browser identity (a failed login, a network
// hiccup) .vv can not open view-once media. This clears that mark and reconnects the session on Android.
const theme = require('../lib/theme');
const wa = require('../lib/whatsapp');
const sessions = require('../lib/sessions');
const waIdentity = require('../lib/waIdentity');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'vvfix',
  alias: ['vvstatus', 'fixvv', 'fixbot'],
  category: 'owner',
  description: 'check / repair the view-once (.vv) identity of this number (owner)',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const id = String(ctx.args[0] || '').replace(/\D/g, '') || String(ctx.sessionId);
    if (!sessions.list().includes(id)) return ctx.reply('❌ ' + sc('that number is not connected here'));
    const sock = sessions.active.get(id);
    const before = (sock && sock.__waId && sock.__waId.identity) || 'unknown';
    const mark = waIdentity.readMark(sessions.dir(id));
    await ctx.reply('🔧 ' + sc('repairing') + ' +' + id + '…');
    waIdentity.clearMark(sessions.dir(id));
    await wa.disconnect(id);
    await new Promise((r) => setTimeout(r, 1500));
    let ok = true;
    try { await wa.connect(id); } catch (e) { ok = false; console.error('[vvfix]', e.message); }
    await new Promise((r) => setTimeout(r, 6000));
    const now = sessions.active.get(id);
    const after = (now && now.__waId && now.__waId.identity) || 'unknown';
    return ctx.send({ text: theme.box('🔧 ' + sc('vv fix'), [`📱 +${id}`, `🆔 ${sc('before')} : ${before}${mark ? ' (' + mark + ')' : ''}`, `🆔 ${sc('now')} : ${after}`, `🔌 ${sc('connected')} : ${now && now.user ? '🟢' : '⏳ ' + sc('still connecting')}`, '', after === 'android' ? '✅ ' + sc('.vv should work now — send a NEW view-once to test') : '⚠️ ' + sc('still on the browser identity — check VV_ANDROID in .env'), ok ? '' : '❌ ' + sc('reconnect failed, see console')].filter((x, i, a) => x !== '' || a[i - 1] !== '') ) });
  }
};
