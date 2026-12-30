// Welcome picture: a template (assets/welcome-*.jpg) + the new member's own WhatsApp DP in the circle,
// plus the bot name / member id / total member count written into the plates. Two built-in styles —
// 'classic' (blue, has an id plate) and 'royal' (silver/black, bot name + member count only) — switchable
// from the Telegram customize panel (lib/custom.js: welcomeStyle). Uses `sharp` only; the caller falls
// back to a plain text welcome if anything here fails.
const path = require('path');
const sharp = require('sharp');

const FONT = path.join(__dirname, '..', 'assets', 'welcome-font.ttf');

// one entry per style: its background file, where each field goes, and the glow colour behind the text
const TEMPLATES = {
  classic: {
    file: path.join(__dirname, '..', 'assets', 'welcome-base.jpg'),
    glow: '#2a8bff',
    slots: {
      bot: { x: 292, y: 618, w: 300, h: 70 },
      id: { x: 300, y: 760, w: 285, h: 98 },
      count: { x: 322, y: 964, w: 288, h: 66 },
      avatar: { cx: 962, cy: 838, r: 180 }
    }
  },
  royal: {
    file: path.join(__dirname, '..', 'assets', 'welcome-royal.jpg'),
    glow: '#9aa0a8',
    slots: {
      bot: { x: 1040, y: 272, w: 500, h: 112 },
      count: { x: 1040, y: 602, w: 500, h: 56 }, // no 'id' slot in this template — this plate is shorter than the bot-name one
      avatar: { cx: 400, cy: 450, r: 205 }
    }
  }
,
  gold: {
    file: path.join(__dirname, '..', 'assets', 'welcome-gold.jpg'),
    glow: '#ffbf2e',
    patch: '#060503',
    slots: {
      bot: { x: 1085, y: 423, w: 220, h: 90, patch: { x: 1075, y: 416, w: 260, h: 102 } },
      count: { x: 1165, y: 526, w: 140, h: 76, patch: { x: 1155, y: 518, w: 175, h: 90 } },
      avatar: { cx: 332, cy: 330, r: 215 }
    }
  },
  nx: {
    file: path.join(__dirname, '..', 'assets', 'welcome-nx.jpg'),
    glow: '#38bdf8',
    patch: '#020203',
    slots: {
      bot: { x: 1150, y: 405, w: 275, h: 90, patch: { x: 1135, y: 396, w: 320, h: 105 } },
      count: { x: 1225, y: 535, w: 210, h: 85, patch: { x: 1210, y: 526, w: 250, h: 100 } },
      avatar: { cx: 400, cy: 365, r: 215 }
    }
  },
  kakashi2: {
    file: path.join(__dirname, '..', 'assets', 'welcome-kakashi2.jpg'),
    glow: '#38bdf8',
    patch: '#010102',
    slots: {
      bot: { x: 1150, y: 408, w: 310, h: 92, patch: { x: 1135, y: 399, w: 345, h: 107 } },
      count: { x: 1275, y: 522, w: 190, h: 90, patch: { x: 1260, y: 513, w: 220, h: 105 } },
      avatar: { cx: 330, cy: 330, r: 215 }
    }
  }
};

// "𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳" -> "KAKASHI X MD" (math / small-cap letters are not in normal fonts)
const SMALLCAPS = 'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ';
const plain = (s) => String(s || '')
  .normalize('NFKC')
  .replace(/[ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ]/g, (c) => 'abcdefghijklmnopqrstuvwxyz'[SMALLCAPS.indexOf(c)])
  .replace(/[メ❒❀◈]/g, '')
  .replace(/[^\x20-\x7E]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .toUpperCase();

// white text with a soft glow behind it, shrunk to fit the plate, centred inside the slot
const textLayer = async (text, slot, glowColor, color = '#ffffff') => {
  const make = (rgba) => sharp({ text: { text: `<span foreground="${rgba}">${String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`, font: 'DejaVu Sans Bold 80', fontfile: FONT, rgba: true, dpi: 144 } }).png().toBuffer();
  let main = await make(color);
  const meta = await sharp(main).metadata();
  const scale = Math.min(slot.w / meta.width, slot.h / meta.height, 1.4);
  const w = Math.max(1, Math.round(meta.width * scale)), h = Math.max(1, Math.round(meta.height * scale));
  main = await sharp(main).resize(w, h).png().toBuffer();
  const glow = await sharp(await make(glowColor)).resize(w, h).blur(7).png().toBuffer();
  const left = Math.round(slot.x + (slot.w - w) / 2), top = Math.round(slot.y + (slot.h - h) / 2);
  return [{ input: glow, left, top }, { input: main, left, top }];
};

const patchLayer = (rect, color) => ({ input: Buffer.from(`<svg width="${rect.w}" height="${rect.h}"><rect x="0" y="0" width="${rect.w}" height="${rect.h}" rx="${Math.round(rect.h / 2)}" fill="${color}"/></svg>`), left: rect.x, top: rect.y });

const round = async (buffer, r) => {
  const d = r * 2;
  const mask = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`);
  return sharp(buffer).resize(d, d, { fit: 'cover', position: 'attention' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
};

// opts: { id, botName, count, avatar: Buffer | null, style: 'classic' | 'royal' }  ->  JPEG Buffer
const makeCard = async ({ id, botName, count, avatar, style }) => {
  const t = TEMPLATES[style] || TEMPLATES.classic;
  const layers = [];
  if (avatar && avatar.length) {
    try {
      const a = t.slots.avatar;
      layers.push({ input: await round(avatar, a.r), left: a.cx - a.r, top: a.cy - a.r });
    } catch (_) { /* unreadable picture -> keep the template silhouette */ }
  }
  // the 3 photo-template backgrounds (gold / nx / kakashi2) carry sample text baked into the picture itself —
  // it has to be covered with a solid patch first, or the real value prints on top of it instead of replacing it.
  if (t.patch && t.slots.bot.patch) layers.push(patchLayer(t.slots.bot.patch, t.patch));
  layers.push(...await textLayer(plain(botName) || 'BOT', t.slots.bot, t.glow));
  if (t.slots.id) layers.push(...await textLayer(String(id || '').replace(/\D/g, '') || '—', t.slots.id, t.glow));
  if (t.patch && t.slots.count.patch) layers.push(patchLayer(t.slots.count.patch, t.patch));
  layers.push(...await textLayer(String(count || 0), t.slots.count, t.glow));
  return sharp(t.file).composite(layers).jpeg({ quality: 88 }).toBuffer();
};

module.exports = { makeCard, plain, TEMPLATES, STYLES: Object.keys(TEMPLATES) };
