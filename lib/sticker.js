const sharp = require('sharp');
const media = require('./media');
const custom = require('./custom');

const packName = () => String(custom.botName() || 'KAKASHI X MD').slice(0, 50);
const author = () => String(custom.poweredBy() || 'RAD SKY').slice(0, 50);
const make = async (ctx, dl) => {
  if (!dl) return null;
  if (dl.type === 'sticker') return dl.buffer;
  if (dl.type === 'image') return sharp(dl.buffer).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer();
  if (dl.type === 'video') return sharp(dl.buffer, { animated: true }).resize(512, 512, { fit: 'contain' }).webp().toBuffer();
  return null;
};
const send = async (ctx, dl) => {
  const webp = await make(ctx, dl);
  if (!webp) return false;
  await ctx.send({ sticker: webp, packname: packName(), author: author() });
  return true;
};
module.exports = { packName, author, make, send };
