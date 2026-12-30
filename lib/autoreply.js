// Auto-reply (taken from VELOX-MD, rebuilt for 𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳 — new design, 3 owners, faster, themed cards)
//
//   .autoreply on | off          (group: group admin / owner)   talking-bot features of THIS group
//   .autoreply all on | off      (group)  answer EVERY message (default: only when the bot is called / replied to / tagged)
//   .autoreply on | off | set <text>   (private chat, owner)    inbox auto-reply
//   .chpia                       "lurker" call-out
//
// In a group (when ON):  "bot" → bot card · "hi" → greeting · 💋 → kiss alert · "kiss dao bota" → shy reply
//                        "bot lagbe" → owner contact · owners are recognised · everything else → AI chat
const config = require('../config');
const store = require('./store');
const theme = require('./theme');
const custom = require('./custom');
const { askAI } = require('./ai');
const { num, sc } = require('./util');
const groups = require('./group');

const COOLDOWN_MS = (Number(process.env.AUTOREPLY_COOLDOWN_MIN) || 10) * 60 * 1000;
const lastInbox = new Map();
const lastGroup = new Map();
const lastOwnerHi = new Map();

/* ---------- per-session / per-group settings ---------- */
const dmCfg = (sid) => { const db = store.load(sid); db.autoreply = db.autoreply || { on: false, text: '' }; return db.autoreply; };
// talk: 'all' = answers every message that is meant for the group / the bot (default) · 'called' = only when called, replied to or tagged
const grpCfg = (sid, jid) => {
  const g = store.group(sid, jid);
  g.autoreply = g.autoreply || { on: false, talk: 'all' };
  if (!g.autoreply.talk) g.autoreply.talk = g.autoreply.all === false ? 'all' : 'all';
  return g.autoreply;
};
const save = (sid) => store.save(sid);

/* ---------- identity ---------- */
const ownerGreeting = (i) => {
  const o = config.owners[i];
  const roleTxt = sc(o.roleEn || o.role || 'Owner');
  const role = `আপনি আমার ${roleTxt}`;
  return pick([
    `আসসালামু আলাইকুম ${o.name} ভাই! 👑 আপনাকে চিনেছি — ${role}। বলুন, কীভাবে সাহায্য করব? 🤖`,
    `জি ${o.name} ভাই, হাজির! 🫡 ${role}। কী আদেশ?`,
    `${o.name} ভাই এসেছেন! 👑 ${role} — বলুন কী করতে হবে 😊`
  ]);
};
const ownerIndex = (ids) => config.owners.findIndex((o) => ids.some((x) => x === o.number));
const idsOf = (msg) => [msg.key.participant, msg.key.participantAlt, msg.key.remoteJidAlt, msg.key.remoteJid && !msg.key.remoteJid.endsWith('@g.us') ? msg.key.remoteJid : null]
  .filter(Boolean).map(num);

/* ---------- texts (themed) ---------- */
const botName = (sid) => custom.botName(sid);

const botCard = (sid) => theme.box(`🤖 ${botName(sid)}`, [
  '🥺 এই যে সোনা, ডাকছো আমায়?',
  '🌸 বলো না, কী হয়েছে তোমার?',
  '🙈 তোমার মিষ্টি কথার অপেক্ষায় আছি!',
  '💗 বলো জান, কীভাবে সাহায্য করবো?'
]);

const HI_TEXT = theme.box('👋 ʜᴇʟʟᴏ', ['Hello Sisters / Brothers 💗', 'আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহু 🌺']);

const kissAlert = (jid) => theme.box('💋 ᴋɪss ᴀʟᴇʀᴛ', [
  `@${num(jid)}`,
  '🙈 এইইই! "kiss" দিতে আইছো নাকি? 🫣',
  '',
  '🐸 সর রে! বসের কড়া নজর আছে! 👀🚨',
  'এখানে চুপিচুপি প্রেম চলবে না 😎👑',
  '',
  '🤣 বেশি রোমান্টিক হইও না,',
  'নইলে ওনারের কাছে বিচার যাবে! ⚖️'
]);

const kissBotReply = (jid) => theme.box('😳 ᴏᴏᴘs', [
  `ইশশ! @${num(jid)} তুমি তো দেখি লজ্জাও দাও না! 🫣💗`,
  'আমি তো বট, কিস-টিস আমার জন্য না! 🤖😂',
  'বস শুনলে আমার বারোটা বাজাবে 🥺🙏'
]);

const botLagbe = () => {
  const o = config.owners[0];
  return theme.box('🤖 ʙᴏᴛ ʟᴀɢʙᴇ?', [
    '😎 বট লাগবে? তাহলে সরাসরি Owner-কে নক দাও! 📩',
    '',
    `👑 ᴏᴡɴᴇʀ : ${o.name}`,
    `📞 ɴᴜᴍʙᴇʀ : @${o.number}`,
    '',
    '🥶 নো স্প্যাম • শুধু সিরিয়াস ইউজার! ⚡'
  ]);
};

const chpiaText = (group) => theme.box('🙈 ᴄʜɪᴘᴀ ᴀʟᴇʀᴛ', [
  `${group}`,
  '🙈 এই যে চিপায় বসে থাকা মেম্বাররা! 🫵',
  '😹 আর কত চিপায় লুকিয়ে থাকবা গো?',
  'বের হও, বের হও! 🏃‍♂️💨',
  '',
  '🤭 গ্রুপে আসো, একটু কথা বলো,',
  'হাসি-ঠাট্টা করো, আড্ডা জমাও! 💃🕺',
  '😜 নইলে নাম ধরে ডাক পড়বে! 📢'
]);

const STYLES = ['মজার ও রসিক', 'আন্তরিক ও উষ্ণ', 'ছোট ও punchy', 'একটু খুনসুটি করে', 'শান্ত ও বন্ধুসুলভ', 'কৌতূহলী, শেষে ছোট একটা প্রশ্ন করে', 'ফিলোসফিক টাচ দিয়ে', 'সোজাসাপ্টা ও সৎ'];
const persona = (sid, who) =>
  `তুমি '${botName(sid)}' — কিন্তু কথা বলবে ঠিক একজন আসল রসিক বাঙালি বন্ধুর মতো, রোবটের মতো না। ` +
  `বটের ${config.owners.length} জন owner: ${config.owners.map((o, i) => `${o.name} (${o.roleEn || 'owner ' + (i + 1)})`).join('; ')}।\n` +
  'নিয়ম:\n' +
  '১) ইউজার যে ভাষায় লিখবে (বাংলা / বাংলিশ / English) ঠিক সেই ভাষায় উত্তর দাও।\n' +
  '২) ইউজার ঠিক কী বলছে বা কী চাইছে আগে বুঝো, তারপর ঠিক সেটারই উপযুক্ত উত্তর দাও — প্রশ্ন হলে সোজা সঠিক জবাব, মজা হলে মজা, দুঃখ হলে সহানুভূতি, রাগ হলে শান্ত করা, প্রশংসা হলে বিনয়, অনুরোধ হলে সাহায্য, শুভেচ্ছা হলে শুভেচ্ছা।\n' +
  '৩) প্রতিবার আলাদা ভঙ্গিতে বলো। আগের উত্তরের মতো শব্দ বা কাঠামো আবার ব্যবহার করবে না।\n' +
  '৪) ছোট রাখো: ১-২ লাইন, বড়জোর ৩ লাইন। ২-৩টা ইমোজি যথেষ্ট। লিস্ট, হেডিং, মার্কডাউন বা "আমি একটি AI" টাইপ কথা নয়।\n' +
  `৫) কেউ জিজ্ঞেস করলে তুমি কে — বলো "আমি ${botName(sid)}, Ariyan ভাইয়ের তৈরি বট 🤖"।\n` +
  '৬) গালি, অশ্লীল কথা, ধর্ম বা কারো পরিবার নিয়ে খারাপ ঠাট্টা করবে না। কেউ সত্যিই কষ্টে আছে বুঝলে ঠাট্টা বাদ দিয়ে আন্তরিকভাবে পাশে দাঁড়াও।\n' +
  (who && who.labels.length
    ? `৭) এখন যিনি কথা বলছেন তিনি এই গ্রুপে "${who.labels.join(' + ')}"। উত্তরের একদম শুরুতেই স্বাভাবিকভাবে তাঁর এই পদবিটা উল্লেখ করে সম্মান জানিয়ে কথা বলো (যেমন "জি Admin ভাই,"), তারপর তাঁর কথার জবাব দাও। তাঁকে মজা করলেও সম্মান বজায় রেখো।`
    : '৭) এখন যিনি কথা বলছেন তিনি সাধারণ মেম্বার — কোনো পদবি উল্লেখ করবে না।');

// used ONLY when every AI provider is down — the bot still answers
const FALLBACK_BY_TOPIC = [
  [/(কেমন|কি\s*খবর|কী\s*খবর|how\s*are|kmn|kemon|ki\s*khobor)/i, ['আলহামদুলিল্লাহ ভালো, তোমার মুখ দেখলে আরও ভালো হয়ে যায় 😌 তুমি কেমন?', 'একদম ফুরফুরে! শুধু চার্জ কম, ভালোবাসা দিলে ফুল হয়ে যাবো 🔋💗']],
  [/(খাইছ|খেয়েছ|খাইছো|khaiso|khaisos|খাওয়া)/i, ['আমি তো বট, কারেন্ট খাই 🔌😂 তুমি খাইছো তো?', 'হ্যাঁ খাইছি… ওয়াইফাই আর ভালোবাসা 🤭 তুমি কী খাইলা?']],
  [/(ভালোবাসি|love\s*you|i\s*love|valobashi|ভালবাসি)/i, ['ইশশ! এইসব কথা শুনলে আমার সার্কিট গলে যায় 🙈💗', 'আমিও ভালোবাসি, কিন্তু বস আগে 😂❤️']],
  [/(কি\s*করো|কী\s*করো|ki\s*koro|ki\s*korcho|কি\s*করছ|কী\s*করছ)/i, ['তোমাদের মেসেজ পড়ে হাসতেছি 😆 তুমি কী করো?', 'বসে বসে গ্রুপের সিক্রেট জমাচ্ছি 🤫📸']],
  [/(ঘুম|ghum|good\s*night|গুড\s*নাইট|শুভ\s*রাত্রি)/i, ['যাও ঘুমাও, স্বপ্নে দেখা হবে 🌙😴', 'শুভরাত্রি! আর ফোন টিপে রাত জাইগো না 😂🌸']],
  [/(সকাল|good\s*morning|গুড\s*মর্নিং|সুপ্রভাত)/i, ['শুভ সকাল! উঠে পড়ো, আজকের দিনটা তোমার ☀️💗', 'গুড মর্নিং! চা খেয়েছ তো? ☕😄']],
  [/(হাহা|haha|😂|🤣|lol|হা হা)/i, ['হাসতে হাসতে আমার সার্ভার হ্যাং হয়ে গেলো 🤣', 'এত হাসো কেন? আমাকেও শিখাও 😂']],
  [/(মন\s*খারাপ|sad|কষ্ট|কাঁদ|কান্না|😭|😢|🥺)/i, ['আহা… কী হয়েছে বলো তো? আমি আছি, শুনছি 🫂💗', 'মন খারাপ করো না জান, সব ঠিক হয়ে যাবে 🌸']],
  [/(রাগ|angry|😡|🤬)/i, ['আরে আরে, এত রাগ কেন! একটু পানি খাও 😂💧', 'রাগ করলে সুন্দর লাগে না, হাসো তো একটু 🙈']],
  [/(thanks|thank\s*you|ধন্যবাদ|থ্যাংকস|shukria)/i, ['ওয়েলকাম জান! এটা তো আমার কাজ 🥰', 'আরে ধন্যবাদ কীসের, ট্রিট দিলেই চলবে 😎🍗']]
];
const FALLBACK_ANY = [
  'হুম, বুঝলাম 🤭 তারপর? বলো বলো!', 'ওরে বাবা, এইটা তো গভীর কথা 😂 আরেকটু বুঝিয়ে বলো!',
  'আমি কিন্তু সব শুনতেছি 👀 বলতে থাকো!', 'হাহা, তোমার কথায় আমার সার্কিটও হাসে 🤣',
  'ইশশ, এত মজার কথা কই পাও তুমি? 🙈', 'আচ্ছা আচ্ছা, নোট করে রাখলাম 📝 বসকে বলে দেবো 😜'
];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fallbackReply = (text) => {
  for (const [re, list] of FALLBACK_BY_TOPIC) if (re.test(text)) return pick(list);
  return pick(FALLBACK_ANY);
};

/* ---------- short memory so the bot follows the chat ---------- */
const memory = new Map();
const remember = (group, who, text) => {
  let arr = memory.get(group);
  if (!arr) memory.set(group, (arr = []));
  arr.push({ who, text: String(text).slice(0, 220) });
  if (arr.length > 8) arr.splice(0, arr.length - 8);
};
const buildPrompt = (group, name, q) => {
  const hist = (memory.get(group) || []).map((l) => `${l.who}: ${l.text}`).join('\n');
  return (hist ? `গ্রুপের আগের কথাবার্তা:\n${hist}\n\n` : '') +
    `এখন ${name || 'একজন মেম্বার'} বলছে: "${q}"\n\nএর উত্তরটা শুধু তুমি যা বলবে সেটুকুই লিখো — নামের লেবেল ছাড়া।`;
};

/* ---------- who is talking: position in the bot / group ---------- */
const roleOf = async (sock, jid, msg) => {
  const ids = idsOf(msg);
  const oi = ownerIndex(ids);
  const labels = [];
  if (oi >= 0) { const r = config.owners[oi].roleEn || config.owners[oi].role; labels.push(`বটের Owner ${oi + 1}${r ? ' (' + sc(r) + ')' : ''}`); }
  try {
    const md = await groups.meta(sock, jid);
    const author = groups.find(md.participants, msg.key.participant, msg.key.participantAlt);
    const creator = (md.owner && ids.includes(num(md.owner))) || (author && author.admin === 'superadmin');
    if (creator) labels.push('গ্রুপ Owner');
    else if (groups.isAdminP(author)) labels.push('গ্রুপ Admin');
  } catch (_) { /* no metadata -> only the bot-owner position */ }
  return { oi, labels };
};
const honorific = (who) => {
  if (!who.labels.length) return '';
  const first = who.labels[0];
  const t = sc(first.startsWith('বটের Owner') ? (config.owners[who.oi] && (config.owners[who.oi].roleEn || 'Owner')) : first.includes('গ্রুপ Owner') ? 'Group Owner' : 'Admin');
  return pick([`জি ${t} ভাই 🫡`, `${t} ভাই! 👑`, `আদেশ করুন ${t} ভাই 🙇`, `হাজির ${t} ভাই 🫡`, `জি জি ${t} ভাই,`]) + ' ';
};

/* ---------- instant answers (no API wait) for everyday small talk ---------- */
const INTENTS = [
  [/^(assalamu\s*alaikum|assalamualaikum|আসসালামু\s*আলাইকুম|সালাম|salam|slm)/i, ['ওয়ালাইকুমুস সালাম ওয়া রাহমাতুল্লাহ 🌸', 'ওয়ালাইকুম আসসালাম! কেমন আছেন? 😊', 'ওয়া আলাইকুমুস সালাম, আল্লাহ ভালো রাখুক 🤲', 'ওয়ালাইকুম সালাম ভাই/আপু, কী খবর? 🌺']],
  [/(কেমন\s*আছ|কেমন\s*আছো|কেমন\s*আছেন|কেমন\s*চলছে|how\s*are\s*you|kmn\s*acho|kemon\s*acho|kemon\s*aso|ki\s*khobor|কি\s*খবর|কী\s*খবর)/i, ['আলহামদুলিল্লাহ ভালো! আপনার খবর কী? 😌', 'একদম ফুরফুরে! শুধু চার্জটা একটু কম 🔋 আপনি কেমন?', 'ভালোই, তবে আপনার মেসেজ পেয়ে আরও ভালো হয়ে গেলাম 😄', 'চলছে দিন, বট জীবন! আপনার কী অবস্থা? 🤖']],
  [/(থ্যাংকস|ধন্যবাদ|thanks|thank\s*you|thx|shukria|জাজাকাল্লাহ)/i, ['ওয়েলকাম! এটাই তো আমার কাজ 🥰', 'আরে ধন্যবাদ কীসের, পাশে আছি সবসময় 🤝', 'মেনশন নট! আরও কিছু লাগলে বলবেন 😊', 'আপনাকে সাহায্য করতে পেরে ভালো লাগলো 💗']],
  [/(গুড\s*মর্নিং|good\s*morning|শুভ\s*সকাল|সুপ্রভাত|gm\b)/i, ['শুভ সকাল! দিনটা দারুণ কাটুক ☀️', 'গুড মর্নিং! নাস্তা করেছেন তো? 🍳', 'সুপ্রভাত! আজকের দিনটা আপনার হোক 🌅', 'সকাল সকাল দেখা পেয়ে ভালো লাগলো, শুভ সকাল ☕']],
  [/(গুড\s*নাইট|good\s*night|শুভ\s*রাত্রি|শুভরাত্রি|gn\b)/i, ['শুভ রাত্রি! মিষ্টি স্বপ্ন দেখবেন 🌙', 'গুড নাইট! ফোনটা রেখে এবার ঘুম দিন 😴', 'ঘুমাতে যান, কাল আবার আড্ডা হবে 🌌', 'শুভ রাত্রি, আল্লাহ হাফেজ 🤲']],
  [/(ভালোবাসি|love\s*you|i\s*love|valobashi|ভালবাসি)/i, ['ইশশ! লজ্জা পেলাম 🙈 আমিও ভালোবাসি, তবে বসের পরে 😂', 'এত ভালোবাসা সামলাবো কীভাবে! 🥹💗', 'আমি তো বট, কিন্তু আপনার কথায় সার্কিট গলে গেল 🫠', 'ভালোবাসার জন্য ধন্যবাদ, আপনিও আমার প্রিয় মেম্বার 💞']],
  [/(তুমি\s*কে|তুই\s*কে|আপনি\s*কে|who\s*are\s*you|ke\s*tumi|tumi\s*ke|তোমার\s*নাম|your\s*name)/i, ['আমি 𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳 🤖 — Ariyan ভাইয়ের বানানো বট!', 'আমি কাকাশি, এই গ্রুপের সবজান্তা বট 🥷', 'নাম কাকাশি এক্স এমডি, কাজ আপনাদের সাথে আড্ডা আর সাহায্য 😎']],
  [/(বাই|bye|allah\s*hafez|আল্লাহ\s*হাফেজ|খোদা\s*হাফেজ|see\s*you|cya)/i, ['আল্লাহ হাফেজ! আবার দেখা হবে 👋', 'বাই বাই! ভালো থাকবেন 🌸', 'যাচ্ছেন? ঠিক আছে, তাড়াতাড়ি আসবেন 🥺', 'আসি তাহলে? আচ্ছা, সাবধানে থাকবেন 🤗']],
  [/(বোর|bored|boring|বিরক্ত)/i, ['বোর লাগছে? একটা গেম খেলি? `.truth` দিয়ে দেখুন 😎', 'চলুন গল্প করি! আজ কী খেয়েছেন বলুন তো 😄', 'বোরডম দূর করতে একটা জোক শুনবেন? `.joke` 🤣']],
  [/(ক্ষুধা|খিদা|খিদে|hungry|khida)/i, ['আমারও খিদে পেয়েছে, তবে আমি কারেন্ট খাই 🔌😂 আপনি বিরিয়ানি খান!', 'তাড়াতাড়ি কিছু খেয়ে নিন, খালি পেটে ভালো না 🍛']],
  [/(হ্যাপি\s*বার্থডে|happy\s*birthday|শুভ\s*জন্মদিন|জন্মদিনের)/i, ['শুভ জন্মদিন! 🎂🎉 আল্লাহ আপনাকে নেক হায়াত দিক', 'হ্যাপি বার্থডে! ট্রিট কিন্তু বাকি 😜🎁', 'জন্মদিনের অনেক অনেক শুভেচ্ছা! 🥳']],
  [/(কংগ্রাচুলেশন|congrat|অভিনন্দন|মুবারক)/i, ['অনেক অনেক অভিনন্দন! 🎉 দারুণ ব্যাপার', 'মাশাআল্লাহ! অভিনন্দন 🌟', 'কংগ্রাটস! সফলতা আরও বাড়ুক 🚀']],
  [/^(ok|okay|ওকে|আচ্ছা|হুম|hmm|hm|accha|acha)\s*[.!?]*$/i, ['হুম 😊', 'আচ্ছা! 👍', 'ঠিক আছে 🫡', 'ওকে ওকে 😄']],
  [/(মন\s*খারাপ|sad|কষ্ট|কাঁদ|কান্না|depress|একা\s*লাগ)/i, ['আহা… কী হয়েছে বলুন তো? আমি আছি, শুনছি 🫂', 'মন খারাপ করবেন না, সব ঠিক হয়ে যাবে ইনশাআল্লাহ 🌸', 'কষ্টের সময়টা চলে যাবে, আপনি একা নন 🤍', 'চাইলে মন খুলে বলুন, আমি শুনবো 💗']],
  [/(হাহা|haha|hehe|lol|হা\s*হা|😂|🤣)/i, ['হাহাহা! 🤣', 'এইটা তো দারুণ ছিল 😂', 'হাসতে হাসতে আমার সার্ভার হ্যাং 😆', 'আমাকেও হাসালেন! 🤭']]
];
const recent = new Map(); // group -> last bot answers (so the next one is never the same)
const note = (jid, text) => { const a = recent.get(jid) || []; a.push(text); if (a.length > 5) a.shift(); recent.set(jid, a); };
const instant = (jid, text, who) => {
  if (text.length > 60) return null;
  for (const [re, pool] of INTENTS) {
    if (!re.test(text)) continue;
    const seen = recent.get(jid) || [];
    const fresh = pool.filter((p) => !seen.includes(p));
    return honorific(who) + pick(fresh.length ? fresh : pool);
  }
  return null;
};

/* ---------- triggers ---------- */
const BOT_WORD = /^\s*(bot|বট|বটা|bota|botaa|kakashi|কাকাশি)\s*[!?.।…]*\s*$/i;
const BOT_CALL = /^\s*(bot|বট|বটা|bota|kakashi|কাকাশি)\b[\s,:]+\S+/i;
const HI_WORD = /^\s*(hi+|hello+|hey+|হাই|হ্যালো)\s*[!?.]*\s*$/i;
const KISS_WORD = /(কিস\s*(দেও|দাও|দে|দিবি|দিস)|kiss\s*(dao|deo|de|dis|dibi)|কিস\s*করো)/i;
const FOREIGN_BOT_ID = /^BAE5/; // another Baileys bot in the same group — never talk to it (no loops)
const ONLY_EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Component}\s]{1,16}$/u;
const ONLY_URL = /^\s*https?:\/\/\S+\s*$/i;
const lastAny = new Map();

const ctxInfo = (msg) => {
  const m = msg.message || {};
  const inner = (m.ephemeralMessage && m.ephemeralMessage.message) || m;
  const node = inner.extendedTextMessage || inner.imageMessage || inner.videoMessage || {};
  return node.contextInfo || null;
};

// true when the message was handled (so the caller stops)
const handle = async (sock, msg, sessionId, text) => {
  try {
    if (!text || msg.key.fromMe) return false;
    const jid = msg.key.remoteJid;
    const isGroup = jid.endsWith('@g.us');
    const now = Date.now();
    const ids = idsOf(msg);
    const oi = ownerIndex(ids);
    const reply = (payload) => sock.sendMessage(jid, payload, { quoted: msg });

    /* ----- inbox ----- */
    if (!isGroup) {
      if (!/@(s\.whatsapp\.net|lid)$/.test(jid)) return false;
      const d = dmCfg(sessionId);
      if (!d.on) return false;
      if (!d.text && oi < 0) return false;
      const k = `${sessionId}:${jid}`;
      if (now - (lastInbox.get(k) || 0) < COOLDOWN_MS) return false;
      lastInbox.set(k, now);
      await reply({ text: oi >= 0 ? ownerGreeting(oi) : theme.RAW + d.text });
      return true;
    }

    /* ----- group ----- */
    const g = grpCfg(sessionId, jid);
    if (!g.on) return false;
    const sender = msg.key.participant;
    const gk = `${jid}:${sender}`;
    if (now - (lastGroup.get(gk) || 0) < 600) return false; // tiny anti-flood per person
    const info = ctxInfo(msg);
    const botIds = [sock.user && sock.user.id, sock.user && sock.user.lid].filter(Boolean).map(num);
    const mentionedAll = (info && info.mentionedJid) || [];
    const mentioned = mentionedAll.some((j) => botIds.includes(num(j)));
    const repliedToBot = Boolean(info && info.participant && botIds.includes(num(info.participant)));
    const called = BOT_WORD.test(text) || BOT_CALL.test(text) || mentioned || repliedToBot;

    // a message that is clearly for somebody else (reply to another member / tag of others) is none of the bot's business
    const forSomeoneElse = !called && Boolean(info && ((info.participant && !botIds.includes(num(info.participant))) || (mentionedAll.length && !mentioned)));

    const who = await roleOf(sock, jid, msg);

    // the owners are recognised when they call the bot (max once / 5 min per group)
    if (oi >= 0 && (called || HI_WORD.test(text))) {
      const ok = `${jid}:${oi}`;
      if (now - (lastOwnerHi.get(ok) || 0) > 5 * 60 * 1000) {
        lastOwnerHi.set(ok, now); lastGroup.set(gk, now);
        await reply({ text: ownerGreeting(oi), mentions: [sender] });
        return true;
      }
    }

    if (text.includes('💋')) { lastGroup.set(gk, now); await reply({ text: kissAlert(sender), mentions: [sender] }); return true; }
    if (HI_WORD.test(text)) { lastGroup.set(gk, now); await reply({ text: who.labels.length ? honorific(who) + 'আসসালামু আলাইকুম! 🌸' : HI_TEXT }); return true; }
    if (KISS_WORD.test(text) && (called || /বট|bot/i.test(text))) { lastGroup.set(gk, now); await reply({ text: kissBotReply(sender), mentions: [sender] }); return true; }
    if (/^\s*(bot|বট)\s+(lagbe|লাগবে)/i.test(text)) {
      lastGroup.set(gk, now);
      const o = config.owners[0];
      await reply({ text: botLagbe(), mentions: [`${o.number}@s.whatsapp.net`] });
      return true;
    }
    if (BOT_WORD.test(text)) {
      lastGroup.set(gk, now);
      sock.sendMessage(jid, { react: { text: '💗', key: msg.key } }).catch(() => {});
      await reply({ text: who.labels.length ? honorific(who) + 'বলুন, কীভাবে সাহায্য করতে পারি? 🤖' : botCard(sessionId) });
      return true;
    }

    // who may get an answer: called · or (talk = all) every message meant for the group
    const talkAll = (g.talk || 'all') === 'all';
    if (!called && !talkAll) return false;
    if (forSomeoneElse) return false;
    if (FOREIGN_BOT_ID.test(msg.key.id || '')) return false;
    if (ONLY_URL.test(text) || text.trim().length < 2) return false;
    // busy group: at most one un-called answer every 3s (called / owners / admins are always answered at once)
    if (!called && !who.labels.length && now - (lastAny.get(jid) || 0) < 1200) return false;

    lastGroup.set(gk, now);
    lastAny.set(jid, now);

    // only an emoji -> answer with a reaction, instantly
    if (ONLY_EMOJI.test(text.trim())) {
      const em = (text.match(/\p{Extended_Pictographic}/u) || ['👍'])[0];
      await sock.sendMessage(jid, { react: { text: em, key: msg.key } }).catch(() => {});
      return true;
    }

    // everyday small talk -> instant answer, no API wait
    const quick = instant(jid, text.trim(), who);
    if (quick) { note(jid, quick); await reply({ text: theme.RAW + quick }); return true; }

    // everything else -> the AI API, with the speaker's position and what was said before
    const q = text.replace(/^\s*(bot|বট|বটা|bota|kakashi|কাকাশি)\b[\s,:]*/i, '').replace(/@\d+/g, '').trim().slice(0, 600) || text.slice(0, 600);
    const name = msg.pushName || 'মেম্বার';
    const hist = (memory.get(jid) || []).map((l) => `${l.who}: ${l.text}`).join('\n');
    const avoid = (recent.get(jid) || []).slice(-3).map((x) => `- ${x.slice(0, 80)}`).join('\n');
    const prompt = (hist ? `গ্রুপের আগের কথাবার্তা:\n${hist}\n\n` : '') +
      `এখন ${name} বলছে: "${q}"\n\n` +
      `উত্তরের ধরন এবার: ${pick(STYLES)}।\n` +
      (avoid ? `নিচের উত্তরগুলোর মতো করে আবার বলবে না:\n${avoid}\n\n` : '') +
      'শুধু তুমি যা বলবে সেটুকুই লিখো — নামের লেবেল ছাড়া।';
    remember(jid, name, q);
    sock.sendPresenceUpdate('composing', jid).catch(() => {});
    const r = await askAI(prompt, { system: persona(sessionId, who), timeout: 7000, maxTokens: 220, temperature: 1 });
    let out = r.ok ? r.text.replace(/^\s*(Bot|বট|কাকাশি|Kakashi)\s*[:：]\s*/i, '').trim() : '';
    if (!out) out = honorific(who) + fallbackReply(q);
    note(jid, out);
    remember(jid, botName(sessionId), out);
    sock.sendPresenceUpdate('paused', jid).catch(() => {});
    await reply({ text: theme.RAW + out }); // chat answers stay plain, like a person typing
    return true;
  } catch (error) {
    console.error('[autoreply]', error.message);
    return false;
  }
};

module.exports = { handle, dmCfg, grpCfg, save, chpiaText, botName, roleOf, instant };
