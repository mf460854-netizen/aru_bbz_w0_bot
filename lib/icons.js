// Vector icons for the web views (no emoji). Every icon is a 24x24 outline drawn with currentColor.
// iconize(html) swaps every emoji in the visible text of a page for the matching icon, and {{ic:name}} tokens too.
const S = {
  shuriken: '<path d="M12 2l2.2 6.3L21 7l-4.5 5L21 17l-6.8-1.3L12 22l-2.2-6.3L3 17l4.5-5L3 7l6.8 1.3z"/><circle cx="12" cy="12" r="1.8"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  shieldcheck: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checkcircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  xcircle: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.5-5 7-5s7 1.5 7 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c3 0 5 1.5 5 4.5"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  ram: '<rect x="2.5" y="7" width="19" height="10" rx="1.5"/><path d="M7 7v10M12 7v10M17 7v10M5 20v-3M19 20v-3"/>',
  disk: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M5 13l2-8h10l2 8M7 16.5h.01"/>',
  server: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".8"/>',
  activity: '<path d="M2 12h4l3-8 4 16 3-8h6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 10l6-3v10l-6-3"/>',
  play: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M3 17l5-5 4 4 3-3 6 5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21a2 2 0 0 0 4 0"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9c-3 0-5-1-5-3s3-3 5 0c2-3 5-2 5 0s-2 3-5 3"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M10 18h4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9a3 3 0 0 0-5 1.5c0 3 5 1.5 5 4.5a3 3 0 0 1-5 1.5M12 6.5v1.5M12 16v1.5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M16 15h2M6 6V4.5A1.5 1.5 0 0 1 7.5 3H17"/>',
  bank: '<path d="M3 10l9-6 9 6zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8.5 8h7M8.5 12h7"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5A8 8 0 1 1 21 12z"/>',
  robot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M2 13v3M22 13v3"/><circle cx="12" cy="3.5" r=".8"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  skull: '<path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V20h10v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/><path d="M10 20v-2M14 20v-2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  pin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  wrench: '<path d="M14 7a4 4 0 0 1 5-3l-3 3 1 3 3 1 3-3a4 4 0 0 1-4 5L8 21l-4-4z"/>',
  gamepad: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5M15.5 11h.01M18 14h.01"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/><path d="M12 5v15"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.7-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18zM12 17v-6M9.5 13.5L12 11l2.5 2.5"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-2 2-2h1.8V2.3A22 22 0 0 0 15 2c-3 0-5 1.8-5 5v2.5H7V13h3v8z"/>',
  telegram: '<path d="M21 4L3 11l6 2.5L11 20l3.5-4.5L19 19zM9 13.5L21 4"/>',
  power: '<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  fire: '<path d="M12 22c4 0 7-2.5 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-3-1-6-4-8 0 4-4 6-4 12 0 4 3 7 7 7z"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  chart: '<path d="M3 20h18M5 16l4-5 4 3 6-8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  mask: '<path d="M4 8c3-2 5-2.5 8-2.5S17 6 20 8v4c0 4-3.5 7-8 7s-8-3-8-7z"/><path d="M8 12h2M14 12h2"/>',
  medalg: '<circle cx="12" cy="14" r="6" stroke="#fcd34d"/><path d="M8 3h3l1 4M16 3h-3l-1 4" stroke="#fcd34d"/>',
  medals: '<circle cx="12" cy="14" r="6" stroke="#e2e8f0"/><path d="M8 3h3l1 4M16 3h-3l-1 4" stroke="#e2e8f0"/>',
  medalb: '<circle cx="12" cy="14" r="6" stroke="#fb923c"/><path d="M8 3h3l1 4M16 3h-3l-1 4" stroke="#fb923c"/>',
  dotg: '<circle cx="12" cy="12" r="6" fill="#4ade80" stroke="none"/>',
  dotr: '<circle cx="12" cy="12" r="6" fill="#fb7185" stroke="none"/>',
  doty: '<circle cx="12" cy="12" r="6" fill="#fbbf24" stroke="none"/>',
  dotw: '<circle cx="12" cy="12" r="6" fill="#e2e8f0" stroke="none"/>'
};
// emoji (variation selectors removed) -> icon
const E = {
  '🦊': 'shuriken', '⚡': 'bolt', '🛡': 'shield', '✅': 'checkcircle', '✔': 'check', '❌': 'xcircle', '✖': 'x', '⏱': 'clock', '⏳': 'hourglass', '⌛': 'hourglass', '🕒': 'clock', '🕐': 'clock',
  '👤': 'user', '🙋': 'user', '👥': 'users', '👑': 'crown', '⚙': 'gear', '🌐': 'globe', '🌍': 'globe', '🌏': 'globe', '🧠': 'cpu', '💾': 'ram', '🖥': 'server', '🧩': 'grid', '🏷': 'tag', '📈': 'chart',
  '🟩': 'code', '🏓': 'activity', '📶': 'wifi', '📡': 'wifi', '⬇': 'download', '📥': 'download', '📤': 'upload', '🎵': 'music', '🎶': 'music', '🎧': 'music', '🎬': 'video', '🎥': 'video', '📺': 'video',
  '🖼': 'image', '📷': 'image', '🔎': 'search', '🔍': 'search', '🔗': 'link', '🔒': 'lock', '🔓': 'unlock', '🔐': 'lock', '🔑': 'key', '🔔': 'bell', '⭐': 'star', '❤': 'heart', '♥': 'heart',
  '🎁': 'gift', '🏆': 'trophy', '🪙': 'coin', '💰': 'coin', '💵': 'coin', '💳': 'wallet', '👛': 'wallet', '🏦': 'bank', '🛒': 'cart', '🧾': 'receipt', '🪪': 'user', '💬': 'chat', '🤖': 'robot', '💀': 'skull', '🏁': 'flag',
  '📍': 'pin', '📅': 'calendar', '📋': 'copy', '🗒': 'copy', '🔄': 'refresh', '🔁': 'refresh', '📜': 'list', '🎀': 'sparkle', '💎': 'star', '🛠': 'wrench', '🔧': 'wrench', '🎮': 'gamepad', '📚': 'book', '🎤': 'mic', '🗣': 'mic',
  '📱': 'phone', '☎': 'phone', '✉': 'mail', '📩': 'mail', 'ℹ': 'info', '⚠': 'alert', '✨': 'sparkle', '🎨': 'palette', '☁': 'cloud', '📸': 'instagram', '📘': 'facebook', '✈': 'telegram', '🔌': 'power', '👁': 'eye', '🎲': 'dice',
  '🔥': 'fire', '📂': 'folder', '📁': 'folder', '📦': 'box', '💚': 'heart', '🥇': 'medalg', '🥈': 'medals', '🥉': 'medalb', '🟢': 'dotg', '🔴': 'dotr', '🟡': 'doty', '⚪': 'dotw', '🎭': 'mask', '☀': 'sun',
  '👋': 'sparkle', '🌸': 'sparkle', '🕌': 'star', '📢': 'bell', '📰': 'list', '✍': 'code', '🕵': 'eye', '⛔': 'xcircle', '🛂': 'shieldcheck', '🙏': 'heart', '🎯': 'flag', '🔊': 'music', '🌀': 'refresh', '⏬': 'download',
  '➕': 'check', '💡': 'sun', '🔁️': 'refresh', '🥀': 'heart', '🆔': 'tag', '📌': 'pin', '📝': 'list', '🔹': 'dotw', '🚨': 'alert', '🆘': 'alert', '🤫': 'lock', '😆': 'sparkle', '🎉': 'gift', '🏠': 'globe', '📊': 'chart', '🎫': 'tag', '🧪': 'sparkle', '🧬': 'sparkle', '🛰': 'wifi', '🔓️': 'unlock', '🚀': 'bolt', '🌟': 'star', '💫': 'sparkle', '🦋': 'sparkle', '⚔': 'shield', '🛑': 'xcircle', '🎖': 'trophy', '🪄': 'sparkle'
};

const attr = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const svg = (name) => `<svg class="ic" ${attr} aria-hidden="true">${S[name] || S.sparkle}</svg>`;
const names = () => Object.keys(S);
// icon for a command category
const FOR = { ai: 'robot', downloader: 'download', download: 'download', search: 'search', tools: 'wrench', tool: 'wrench', fun: 'mask', game: 'gamepad', games: 'gamepad', group: 'users', owner: 'crown', system: 'gear', image: 'image', sticker: 'grid', islamic: 'star', economy: 'coin', protection: 'shield', lock: 'lock', status: 'bell', info: 'info', music: 'music', anime: 'sparkle', member: 'user', education: 'book', text: 'code', ephoto: 'sparkle', photo: 'image', audio: 'music', video: 'video', social: 'chat', stalk: 'eye', ban: 'xcircle', admin: 'shieldcheck', news: 'list', religion: 'heart', random: 'dice', convert: 'refresh', premium: 'star', other: 'box' };
const forCategory = (k) => FOR[String(k).toLowerCase()] || 'folder';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMOJI_RE = new RegExp(`(${Object.keys(E).sort((a, b) => b.length - a.length).map(esc).join('|')})\\uFE0F?`, 'gu');
const PICTO = /\p{Extended_Pictographic}\uFE0F?(\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const TOKEN = /\{\{ic:([a-z0-9-]+)\}\}/g;

const EMOJI_Y = new RegExp(EMOJI_RE.source, 'uy');
const PICTO_Y = new RegExp(PICTO.source, 'uy');
const TOKEN_Y = /\{\{ic:([a-z0-9-]+)\}\}/y;
const svgQ = (n, q) => svg(n).replace(/"/g, q);
// inside <script>: an emoji in a quoted string becomes an <svg> written with the other quote type; elsewhere it is dropped
const inScript = (code) => {
  let out = '', q = null, i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (q) {
      if (ch === '\\') { out += ch + (code[i + 1] || ''); i += 2; continue; }
      if (ch === q) { q = null; out += ch; i++; continue; }
      const attrQ = q === '"' ? "'" : '"';
      TOKEN_Y.lastIndex = i; let m = TOKEN_Y.exec(code);
      if (m) { out += svgQ(m[1], attrQ); i += m[0].length; continue; }
      EMOJI_Y.lastIndex = i; m = EMOJI_Y.exec(code);
      if (m) { out += svgQ(E[m[1]], attrQ); i += m[0].length; continue; }
      PICTO_Y.lastIndex = i; m = PICTO_Y.exec(code);
      if (m) { i += m[0].length; continue; }
      out += ch; i++; continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; out += ch; i++; continue; }
    PICTO_Y.lastIndex = i; const m = PICTO_Y.exec(code);
    if (m) { i += m[0].length; continue; }
    out += ch; i++;
  }
  return out;
};
// text nodes: emoji -> icon.  tags: emoji removed.  scripts: see inScript.
const iconize = (html) => String(html).split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>)/g).map((seg) => {
  if (seg.startsWith('<script')) return inScript(seg);
  if (seg.startsWith('<style')) return seg;
  if (seg.startsWith('<')) return seg.replace(PICTO, '');
  return seg.replace(TOKEN, (_, n) => svg(n)).replace(EMOJI_RE, (m, e) => svg(E[e]));
}).join('');

// the same icons for page scripts:  var IC = ...; I('copy')
const jsIcons = (list) => `var IC=${JSON.stringify(Object.fromEntries([...new Set(list)].filter((n) => S[n]).map((n) => [n, S[n]])))};function I(n){return '<svg class="ic" ${attr.replace(/"/g, '\\"')} aria-hidden="true">'+(IC[n]||'')+'</svg>'}`;
module.exports = { S, E, svg, iconize, forCategory, jsIcons, names };
