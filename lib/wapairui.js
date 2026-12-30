// The chat side of WhatsApp pairing: normal text version (web=false) and premium web-view version (web=true).
const config = require('../config');
const theme = require('./theme');
const wapair = require('./wapair');
const phone = require('./phone');
const richhtml = require('./richhtml');
const pages = require('./webpages');
const webcmd = require('./webcmd');
const { sc } = require('./util');

const REASONS = {
  off: 'pairing from WhatsApp is switched off',
  owner: 'only the owners can pair numbers right now',
  invalid: 'that number does not look right — use the country code, e.g. 8801XXXXXXXXX',
  full: 'this bot has reached its session limit'
};

const handle = async (ctx, web) => {
  const p = config.prefix;
  const cmd = web ? 'pair2' : 'pair';
  const raw = ctx.raw.trim();
  if (!raw) return ctx.send({ text: theme.box('🔗 ' + sc('pair a number'), [`${p}${cmd} 8801XXXXXXXXX`, '', sc('1. send the number you want to connect'), sc('2. you get an 8-digit code'), sc('3. enter it in whatsapp ➜ linked devices'), '', `${p}unpair <number>  ➜  ${sc('disconnect')}`]) });

  // in a group the code is sent to the requester's PRIVATE chat, never to the group
  const target = ctx.isGroup ? ctx.sender : ctx.jid;
  const quoted = ctx.isGroup ? undefined : ctx.msg;
  const name = webcmd.botName(ctx);
  const useWeb = web && (await richhtml.supported(ctx.sock).catch(() => false));
  let first = Promise.resolve(null);
  const note = (text) => ctx.sock.sendMessage(target, { text }).catch((e) => { if (ctx.isGroup) ctx.reply(`⚠️ ${sc('i could not message you privately — send any message to the bot in private chat first, then try again')}`).catch(() => {}); return null; });
  const edit = async (text) => {
    const m = await first;
    if (m && m.key) { try { await ctx.sock.sendMessage(target, { text, edit: m.key }); return; } catch (_) { /* send a new one */ } }
    await note(text);
  };
  const info = (number) => { try { return phone.lookup(number); } catch (_) { return { flag: '', country: '' }; } };

  const res = await wapair.start({
    raw, requester: ctx.sender, isOwner: ctx.isOwner,
    on: async (event, d = {}) => {
      try {
        if (event === 'loading') { first = note(theme.box('⏳ ' + sc('connecting'), [sc('generating your pairing code...'), sc('please wait a few seconds')])); return; }
        const i = info(d.number);
        if (event === 'code') {
          if (useWeb) {
            try { await richhtml.send(ctx.sock, target, pages.pairCodePage({ botName: name, number: d.number, code: d.code, ttl: d.ttl, prefix: p, country: `${i.flag} ${i.country}`.trim() }), quoted); return; }
            catch (e) { console.error('[pair2 web]', e.message); }
          }
          return edit(theme.box('🔐 ' + sc('pairing code'), [`📱 +${d.number} ${i.flag}`, '', '```' + d.code + '```', '', `⏳ ${sc('valid for 60 seconds')}`, '', `1️⃣ ${sc('whatsapp')} ➜ ${sc('linked devices')}`, `2️⃣ ${sc('link a device')} ➜ ${sc('link with phone number instead')}`, `3️⃣ ${sc('enter the code')}`, '', `🔒 ${sc('never share this code')}`]));
        }
        if (event === 'connected') {
          if (useWeb) {
            try { await richhtml.send(ctx.sock, target, pages.pairDonePage({ botName: name, number: d.number, prefix: p, country: `${i.flag} ${i.country}`.trim() }), quoted); return; }
            catch (e) { console.error('[pair2 web]', e.message); }
          }
          return note(theme.box('✅ ' + sc('connected'), [`📱 +${d.number} ${i.flag}`, sc('your bot is live! a welcome message was sent to your chat'), '', `${p}menu  •  ${p}menu2  •  ${p}ping`, `${p}unpair +${d.number}  ➜  ${sc('disconnect')}`]));
        }
        if (event === 'expired' || event === 'failed') {
          if (useWeb) {
            try { await richhtml.send(ctx.sock, target, pages.pairFailPage({ botName: name, number: d.number, prefix: p, reason: event }), quoted); return; }
            catch (e) { console.error('[pair2 web]', e.message); }
          }
          return note(theme.box(event === 'expired' ? '⌛ ' + sc('code expired') : '❌ ' + sc('could not pair'), [`📱 +${d.number}`, '', `${sc('try again')}: ${p}${cmd} ${d.number}`]));
        }
      } catch (e) { console.error('[wapairui]', e.message); }
    }
  });
  if (res.ok) { if (ctx.isGroup) await ctx.reply(`📩 ${sc('check your private chat — your pairing code is coming there')} (+${res.number})`); return; }
  if (res.reason === 'connected') return ctx.send({ text: theme.box('✅ ' + sc('already connected'), [`📱 +${res.number}`, `${p}unpair +${res.number}  ➜  ${sc('disconnect it')}`]) });
  if (res.reason === 'cooldown') return ctx.reply(`⏳ ${sc('please wait')} ${res.wait}s ${sc('before pairing again')}`);
  return ctx.reply(`❌ ${sc(REASONS[res.reason] || 'could not start pairing')}`);
};
module.exports = { handle };
