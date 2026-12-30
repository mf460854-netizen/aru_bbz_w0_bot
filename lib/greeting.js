// Welcome / goodbye handler — wired into the group-participants.update event.
// Per-group config lives in the store: g.greeting = { welcome:{on,msg}, goodbye:{on,msg} }
//
// Placeholders usable in .setwelcome / .setgoodbye:
//   @user   -> the member(s) who joined / left (real mention)
//   @group  -> the group name
//   @count  -> current member count
// Bengali text is wrapped in *...* automatically so it shows bold in WhatsApp.

const store = require('./store');
const reply = require('./reply');
const { sc, num } = require('./util');
const theme = require('./theme');
const custom = require('./custom');
const config = require('../config');

// a run of Bengali words (letters, digits, spaces and ,।!?- in between), starting and ending on a Bengali character
const BN = '[\\u0980-\\u09FF\\u0964\\u0965]';
const BN_RUN = new RegExp(`${BN}(?:[\\u0980-\\u09FF\\u0964\\u0965\\u200c\\u200d ,!?:;'\\-]*${BN})?`, 'g');

// অবাংলা ও *আগে থেকে bold* করা অংশ ছাড়া সব বাংলা অংশ *...* এর ভিতরে যাবে
const boldBangla = (text) =>
  String(text).replace(BN_RUN, (run, offset, whole) => {
    const before = whole[offset - 1];
    const after = whole[offset + run.length];
    if (before === '*' || after === '*') return run; // user already made it bold
    return `*${run}*`;
  });

// participants can be plain jids or { id, phoneNumber, lid } objects (newer Baileys)
const jidOf = (p) => (typeof p === 'string' ? p : p?.phoneNumber || p?.id || '');

const render = (tpl, { users, group, count }) => {
  let t = boldBangla(tpl); // bold first, so names / group titles are never touched
  const userText = users.map((u) => `@${num(u)}`).join(', ');
  return t
    .replace(/@user|@mention|@name/gi, () => userText)
    .replace(/@group/gi, () => group)
    .replace(/@count/gi, () => String(count));
};

const onEvent = async (sock, sessionId, event) => {
  const jid = event.id;
  if (!jid || !jid.endsWith('@g.us')) return;
  const action = event.action;
  if (action !== 'add' && action !== 'remove') return;

  const g = store.group(sessionId, jid);
  g.greeting = g.greeting || { welcome: { on: false, msg: '' }, goodbye: { on: false, msg: '' } };

  const who = (event.participants || []).map(jidOf).filter(Boolean);
  if (!who.length) return;

  // ban enforcement: a banned member trying to rejoin is removed again
  if (action === 'add') {
    const banned = g.banned || {};
    const rejoin = who.filter((w) => banned[num(w)]);
    if (rejoin.length) {
      try { await sock.groupParticipantsUpdate(jid, rejoin, 'remove'); } catch (_) {}
      try { await reply.send(sock, jid, { text: '🚫 @' + num(rejoin[0]) + ' ' + 'is banned and was removed', mentions: rejoin }); } catch (_) {}
      return;
    }
  }

  const cfg = action === 'add' ? g.greeting.welcome : g.greeting.goodbye;
  if (!cfg || !cfg.on) return;

  // fresh group info for @group and @count
  let group = 'Group';
  let count = 0;
  try {
    const md = await sock.groupMetadata(jid);
    group = md.subject || group;
    count = (md.participants || []).length;
  } catch (_) {}

  // new members: one picture card per person (max 6 per event so a mass-add can't flood the group)
  if (action === 'add') {
    for (const user of who.slice(0, 6)) {
      await welcomeOne(sock, jid, user, { group, count, cfg, sessionId });
      await new Promise((r) => setTimeout(r, 1200));
    }
    return;
  }

  const body = cfg.msg
    ? render(cfg.msg, { users: who, group, count })
    : (action === 'add'
        ? `✨ ${sc('welcome')} ${who.map((w) => '@' + num(w)).join(', ')} ${sc('to the group!')} 🎉`
        : `👋 ${who.map((w) => '@' + num(w)).join(', ')} ${sc('left the group.')} 🍃`);

  try {
    await reply.send(sock, jid, { text: body, mentions: who });
  } catch (_) {}
};

/* ---------- welcome picture (one card per new member) ---------- */
const NOTES = [
  ['ɢʀᴏᴜᴘ ᴇ sᴡᴀɢᴏᴛᴏᴍ ʙʜᴀɪ! 🎉', 'ʀᴜʟᴇs ᴍᴀɴᴏ, ᴍᴇᴍᴇ sʜᴇᴀʀ ᴋᴏʀᴏ,', 'ᴀʀ ᴀᴅᴍɪɴ ᴇʀ sᴀᴛʜᴇ ʙᴀʀᴀʙᴀʀɪ ᴋᴏʀᴏ ɴᴀ! 😂'],
  ['ᴇᴋᴛᴀ ɴᴀʙᴀɪ ᴀsʜʟᴏ ʀᴇ! 🥷', 'ᴘᴀɢᴀʟᴀᴍɪ ᴋᴏʀᴏ ɴᴀ ᴛᴏ ᴀɢᴇ ᴛʜᴇᴋᴇ ʙᴏʟᴇ ᴅɪʟᴀᴍ,', 'ᴋᴀᴋᴀsʜɪ sᴀʙ ᴅᴇᴋʜᴛᴇsᴇ! 👀'],
  ['ʜᴇʏ ɴᴇᴡʙɪᴇ! 😎', 'ɢʀᴏᴜᴘ ᴇʀ ᴋᴏɴᴏ ʀᴜʟᴇs ᴏ ᴏ ᴍᴀɴᴀʀ ʙᴀʏᴀᴘᴀʀ ᴀᴄʜᴇ,', 'ʙᴀᴋɪ ᴛᴀ ᴛᴏ ᴍᴀᴢᴀ ᴋᴏʀᴀʀ ᴊᴏɴɴᴏ! 🍿']
];
const pickNote = () => NOTES[Math.floor(Math.random() * NOTES.length)];

const downloadDp = async (sock, jid) => {
  try {
    const url = await sock.profilePictureUrl(jid, 'image');
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (_) { return null; } // no picture / hidden by privacy -> template silhouette stays
};

const welcomeOne = async (sock, jid, user, { group, count, cfg, sessionId }) => {
  const panelNote = custom.welcomeNote();
  const note = cfg.msg
    ? render(cfg.msg, { users: [user], group, count }).split('\n')
    : panelNote ? panelNote.split('\n') : pickNote();
  const caption = theme.box('🎉 ᴡᴇʟᴄᴏᴍᴇ', [
    `ɢʀᴏᴜᴘ : ${group}`,
    `ᴜsᴇʀ : @${num(user)}`,
    `ᴍᴇᴍʙᴇʀ : #${count}`,
    '',
    ...note
  ]);
  if (!custom.welcomeCardOn()) return sock.sendMessage(jid, { text: caption, mentions: [user] }); // picture switched off in the panel
  try {
    const { makeCard } = require('./welcomecard');
    const card = await makeCard({
      id: num(user),
      botName: require('./custom').botName(sessionId) || config.botName,
      count,
      avatar: await downloadDp(sock, user),
      style: require('./custom').welcomeStyle()
    });
    await sock.sendMessage(jid, { image: card, caption, mentions: [user] });
  } catch (error) {
    console.error('[welcome card]', error.message);
    await sock.sendMessage(jid, { text: caption, mentions: [user] }); // picture failed -> same note as text
  }
};

module.exports = { onEvent, render, boldBangla, welcomeOne };
