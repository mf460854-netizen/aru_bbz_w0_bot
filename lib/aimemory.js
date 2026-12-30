// AI 2.0 memory + settings: per-user conversation memory and persona, per-group AI
// settings (on/off + group persona), daily usage limits, and a privacy opt-out.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'aimem.json');
const MAX_TURNS = 12;       // 6 questions + 6 answers
const MAX_CHARS = 3500;     // what is sent to the AI as history
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 0; // 0 = unlimited

let db = { users: {}, groups: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
if (!db.groups) db.groups = {};

let timer = null;
const save = () => { clearTimeout(timer); timer = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 1500); };

const user = (k) => (db.users[k] = db.users[k] || { turns: [], persona: '', remember: true, usage: { day: '', count: 0 }, at: 0 });
const group = (jid) => (db.groups[jid] = db.groups[jid] || { aiEnabled: true, persona: '' });

const DEFAULT_SYSTEM = 'You are Kakashi X MD, a friendly, smart WhatsApp assistant created by ARIYAN. Reply in the SAME language the user writes in (Bangla, English or Banglish). Keep answers short and clear. Use light emojis.';

// combines: default persona -> group persona (if asked in a group) -> the user's own persona (always wins)
const system = (k, groupJid) => {
  const u = user(k);
  let s = DEFAULT_SYSTEM;
  if (groupJid) { const g = group(groupJid); if (g.persona) s += `\nThis group's AI style: ${g.persona}`; }
  if (u.persona) s += `\nPersona requested by the user: ${u.persona}`;
  return s;
};

const add = (k, role, text) => {
  const u = user(k);
  if (!u.remember) return; // privacy opt-out: nothing is kept
  u.turns.push({ r: role, t: String(text).slice(0, 1200) });
  while (u.turns.length > MAX_TURNS) u.turns.shift();
  u.at = Date.now();
  save();
};

const prompt = (k, question) => {
  const u = user(k); let hist = '';
  if (u.remember) {
    for (let i = u.turns.length - 1; i >= 0; i--) { const line = `${u.turns[i].r === 'u' ? 'User' : 'Assistant'}: ${u.turns[i].t}\n`; if ((hist + line).length > MAX_CHARS) break; hist = line + hist; }
  }
  return (hist ? `Conversation so far:\n${hist}\n` : '') + `User: ${question}\nAssistant:`;
};

const reset = (k) => { delete db.users[k]; save(); };
const setPersona = (k, text) => { user(k).persona = String(text || '').slice(0, 300); save(); };

// privacy: on = keep remembering turns (default); off = nothing is stored, answers are one-shot
const setRemember = (k, on) => { user(k).remember = Boolean(on); if (!on) user(k).turns = []; save(); };
const remembers = (k) => user(k).remember !== false;

// group-level: AI can be switched off in a group, and given its own persona (owner / group admin)
const setGroupEnabled = (jid, on) => { group(jid).aiEnabled = Boolean(on); save(); };
const groupEnabled = (jid) => (jid ? group(jid).aiEnabled !== false : true);
const setGroupPersona = (jid, text) => { group(jid).persona = String(text || '').slice(0, 300); save(); };

// usage limits: AI_DAILY_LIMIT in .env (0 = unlimited). -> { ok, used, limit }
const today = () => new Date().toISOString().slice(0, 10);
const checkUsage = (k) => {
  if (!DAILY_LIMIT) return { ok: true, used: 0, limit: 0 };
  const u = user(k);
  if (u.usage.day !== today()) { u.usage.day = today(); u.usage.count = 0; }
  return { ok: u.usage.count < DAILY_LIMIT, used: u.usage.count, limit: DAILY_LIMIT };
};
const useOne = (k) => {
  if (!DAILY_LIMIT) return;
  const u = user(k);
  if (u.usage.day !== today()) { u.usage.day = today(); u.usage.count = 0; }
  u.usage.count += 1;
  save();
};

const stats = () => ({ users: Object.keys(db.users).length, groups: Object.keys(db.groups).length });

module.exports = {
  system, add, prompt, reset, setPersona, user, group, stats,
  setRemember, remembers, setGroupEnabled, groupEnabled, setGroupPersona,
  checkUsage, useOne, DAILY_LIMIT
};
