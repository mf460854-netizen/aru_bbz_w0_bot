// Weekly quiz contest: .quiz posts a question, the first right .ans wins points, every Monday the top 3 of each group
// get coins automatically and the group is told who won.
const fs = require('fs');
const path = require('path');
const eco = require('./economy');

const FILE = path.join(__dirname, '..', 'data', 'contest.json');
let db = { week: '', scores: {}, sid: {}, history: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 800); };

const PRIZES = [1000, 500, 250];
const ANSWER_MS = 45000;

// [question, [4 options], index of the right option]
const BANK = [
  ['বাংলাদেশের রাজধানী কোনটি?', ['ঢাকা', 'চট্টগ্রাম', 'খুলনা', 'সিলেট'], 0], ['বাংলাদেশের জাতীয় ফুল কোনটি?', ['গোলাপ', 'শাপলা', 'কদম', 'জবা'], 1],
  ['বাংলাদেশের জাতীয় ফল কোনটি?', ['আম', 'লিচু', 'কাঁঠাল', 'কলা'], 2], ['বাংলাদেশ স্বাধীন হয় কত সালে?', ['১৯৪৭', '১৯৫২', '১৯৭৫', '১৯৭১'], 3],
  ['বাংলাদেশের জাতীয় পাখি কোনটি?', ['দোয়েল', 'ময়না', 'কোকিল', 'টিয়া'], 0], ['বাংলাদেশের মুদ্রার নাম কী?', ['রুপি', 'টাকা', 'রিয়াল', 'দিনার'], 1],
  ['বাংলাদেশের বৃহত্তম সমুদ্র সৈকত কোনটি?', ['কুয়াকাটা', 'পতেঙ্গা', 'কক্সবাজার', 'সেন্টমার্টিন'], 2], ['বাংলাদেশের জাতীয় পশু কোনটি?', ['হাতি', 'রয়েল বেঙ্গল টাইগার', 'হরিণ', 'ভালুক'], 1],
  ['পৃথিবীর সবচেয়ে বড় মহাসাগর কোনটি?', ['আটলান্টিক', 'ভারত', 'প্রশান্ত', 'আর্কটিক'], 2], ['সূর্য কোন দিকে ওঠে?', ['পশ্চিম', 'উত্তর', 'দক্ষিণ', 'পূর্ব'], 3],
  ['পানির রাসায়নিক সংকেত কী?', ['H2O', 'CO2', 'O2', 'NaCl'], 0], ['সৌরজগতের সবচেয়ে বড় গ্রহ কোনটি?', ['শনি', 'বৃহস্পতি', 'পৃথিবী', 'মঙ্গল'], 1],
  ['পৃথিবীর সবচেয়ে উঁচু পর্বতশৃঙ্গ কোনটি?', ['K2', 'কাঞ্চনজঙ্ঘা', 'এভারেস্ট', 'মাউন্ট ফুজি'], 2], ['কম্পিউটারের "মস্তিষ্ক" কোনটি?', ['মনিটর', 'কিবোর্ড', 'মাউস', 'CPU'], 3],
  ['WWW এর পূর্ণরূপ কী?', ['World Wide Web', 'World Web Wide', 'Wide World Web', 'Web World Wide'], 0], ['FIFA বিশ্বকাপ ২০২২ কে জিতেছে?', ['ফ্রান্স', 'আর্জেন্টিনা', 'ব্রাজিল', 'জার্মানি'], 1],
  ['সপ্তাহে কয়টি দিন?', ['৫', '৬', '৭', '৮'], 2], ['আমাদের পৃথিবী সূর্যকে কত দিনে একবার প্রদক্ষিণ করে (প্রায়)?', ['৩০', '৯০', '১৮০', '৩৬৫'], 3],
  ['কোন প্রাণীকে "মরুভূমির জাহাজ" বলা হয়?', ['উট', 'ঘোড়া', 'গাধা', 'হাতি'], 0], ['রক্তের লোহিত কণিকার কাজ কী?', ['রোগ প্রতিরোধ', 'অক্সিজেন বহন', 'রক্ত জমাট', 'হজম'], 1],
  ['ফেসবুকের প্রতিষ্ঠাতা কে?', ['ইলন মাস্ক', 'বিল গেটস', 'মার্ক জাকারবার্গ', 'স্টিভ জবস'], 2], ['১ কিলোমিটারে কত মিটার?', ['১০০', '১০', '১০০০০', '১০০০'], 3],
  ['বিদ্যুৎ আবিষ্কারের সাথে কোন বিজ্ঞানীর নাম বেশি জড়িত (বাতি আবিষ্কারক)?', ['এডিসন', 'নিউটন', 'আইনস্টাইন', 'গ্যালিলিও'], 0], ['চাঁদ পৃথিবীর কী?', ['গ্রহ', 'উপগ্রহ', 'তারা', 'ধূমকেতু'], 1],
  ['বাংলা নববর্ষ কোন মাসে শুরু হয়?', ['পৌষ', 'ফাল্গুন', 'বৈশাখ', 'আষাঢ়'], 2], ['আন্তর্জাতিক মাতৃভাষা দিবস কবে?', ['২৬ মার্চ', '১৬ ডিসেম্বর', '১৭ মার্চ', '২১ ফেব্রুয়ারি'], 3],
  ['বিশ্বের সবচেয়ে বড় স্থলপ্রাণী কোনটি?', ['আফ্রিকান হাতি', 'জিরাফ', 'গণ্ডার', 'জলহস্তী'], 0], ['WhatsApp কোন কোম্পানির মালিকানায় (Meta)?', ['Google', 'Meta', 'Apple', 'Microsoft'], 1],
  ['মানবদেহে হাড়ের সংখ্যা (প্রাপ্তবয়স্ক) প্রায় কত?', ['১০৬', '২০৬', '৩০৬', '৪০৬'], 1], ['সবচেয়ে ছোট মৌলিক সংখ্যা কোনটি?', ['০', '১', '২', '৩'], 2],
  ['ইন্টারনেট ব্রাউজার কোনটি?', ['Excel', 'Word', 'Photoshop', 'Chrome'], 3], ['"ঢাকা" কোন নদীর তীরে অবস্থিত?', ['বুড়িগঙ্গা', 'মেঘনা', 'পদ্মা', 'যমুনা'], 0]
];

const mathQ = () => {
  const a = 6 + Math.floor(Math.random() * 40), b = 3 + Math.floor(Math.random() * 15), op = ['+', '-', '×'][Math.floor(Math.random() * 3)];
  const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const set = new Set([ans]); while (set.size < 4) set.add(ans + (Math.floor(Math.random() * 11) - 5 || 7));
  const opts = [...set].sort(() => Math.random() - 0.5);
  return { q: `${a} ${op} ${b} = ?`, options: opts.map(String), answer: opts.indexOf(ans) };
};
const pickQuestion = () => {
  if (Math.random() < 0.2) return mathQ();
  const [q, options, answer] = BANK[Math.floor(Math.random() * BANK.length)];
  const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  return { q, options: order.map((i) => options[i]), answer: order.indexOf(answer) };
};

// ISO-like week key, weeks start on Monday
const weekKey = (d = new Date()) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(x.getUTCFullYear(), 0, 4));
  const wk = 1 + Math.round(((x - first) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  return `${x.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`;
};
const ensureWeek = () => { const k = weekKey(); if (!db.week) { db.week = k; save(); } return k; };

const active = new Map(); // chat -> { q, options, answer, at, tried:Set, timer }
const num = (j) => String(j || '').split('@')[0].split(':')[0];

const ask = (jid, sid, onTimeout) => {
  ensureWeek();
  const cur = active.get(jid); if (cur && Date.now() - cur.at < ANSWER_MS) return { busy: true, left: Math.ceil((ANSWER_MS - (Date.now() - cur.at)) / 1000) };
  if (cur) clearTimeout(cur.timer);
  const q = pickQuestion(); const item = { ...q, at: Date.now(), tried: new Set(), sid };
  item.timer = setTimeout(() => { if (active.get(jid) === item) { active.delete(jid); onTimeout && onTimeout(item); } }, ANSWER_MS);
  active.set(jid, item); db.sid[jid] = sid; save();
  return { q: item };
};
const answer = (jid, who, letter) => {
  const item = active.get(jid); if (!item) return { none: true };
  const idx = 'abcd'.indexOf(String(letter || '').toLowerCase()[0]); if (idx < 0) return { bad: true };
  const w = num(who);
  if (item.tried.has(w)) return { already: true };
  item.tried.add(w);
  if (idx !== item.answer) return { wrong: true };
  clearTimeout(item.timer); active.delete(jid);
  const secs = (Date.now() - item.at) / 1000, pts = 10 + Math.max(0, Math.round(5 - secs / 9));
  ensureWeek(); const g = (db.scores[jid] = db.scores[jid] || {}); g[w] = (g[w] || 0) + pts; save();
  return { right: true, pts, secs: Math.round(secs), total: g[w], item };
};
const board = (jid, n = 10) => Object.entries(db.scores[jid] || {}).map(([id, pts]) => ({ id, pts })).sort((a, b) => b.pts - a.pts).slice(0, n);
const daysLeft = () => { const d = new Date(); const toMon = (8 - (d.getDay() || 7)) % 7 || 7; return toMon; };

// called by a timer: when the week changed, pay the winners and announce
const rollover = async (findSock, now = weekKey()) => {
  if (!db.week) { db.week = now; save(); return []; }
  if (db.week === now) return [];
  const done = [];
  for (const [jid, scores] of Object.entries(db.scores)) {
    const top = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (!top.length) continue;
    top.forEach(([id], i) => eco.add(id, PRIZES[i]));
    done.push({ jid, top });
    const sock = findSock && findSock(db.sid[jid]);
    if (sock) {
      const medals = ['🥇', '🥈', '🥉'];
      sock.sendMessage(jid, { text: `🏆 *Weekly quiz winners (${db.week})*\n\n${top.map(([id, p], i) => `${medals[i]} @${id} — ${p} pts  (+${PRIZES[i]} 🪙)`).join('\n')}\n\nA new week starts now — send .quiz!`, mentions: top.map(([id]) => id + '@s.whatsapp.net') }).catch(() => {});
    }
  }
  db.history.push({ week: db.week, winners: done.map((d) => ({ jid: d.jid, top: d.top })) }); db.history = db.history.slice(-8);
  db.week = now; db.scores = {}; save();
  return done;
};
let timer = null;
const start = (findSock) => { if (timer) return; timer = setInterval(() => rollover(findSock).catch(() => {}), 10 * 60 * 1000); timer.unref(); };
module.exports = { ask, answer, board, rollover, start, weekKey, daysLeft, PRIZES, ANSWER_MS, _db: () => db };
