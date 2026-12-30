// Shared helpers for the Shadow-ported commands (engines + special).
// Keeps every ported command compact + consistent: react, fetch, send media.
const axios = require('axios');
const { sc } = require('./util');

const react = (ctx, e) => { try { return ctx.sock.sendMessage(ctx.jid, { react: { text: e, key: ctx.msg.key } }).catch(() => {}); } catch (_) {} };
const fetchJson = async (url, opts = {}) => { const { data } = await axios.get(url, { timeout: 30000, ...opts }); return data; };
const esc = (v) => String(v == null ? '' : v).replace(/[*_`]/g, (c) => '\\' + c);

const sendImage = async (ctx, url, caption = '') => {
  return ctx.sock.sendMessage(ctx.jid, { image: { url }, caption: caption || undefined, contextInfo: { externalAdReply: { title: config().botName || 'bot', body: 'shadow', thumbnailUrl: url, renderLargerThumbnail: false, mediaType: 1 } } }, { quoted: ctx.msg });
};
const sendAudio = async (ctx, url, title, thumb, source) => {
  return ctx.sock.sendMessage(ctx.jid, {
    audio: { url }, mimetype: 'audio/mpeg', fileName: (title || 'audio') + '.mp3',
    contextInfo: { externalAdReply: { title: title || 'audio', body: 'YouTube', thumbnailUrl: thumb, sourceUrl: source, mediaType: 1, renderLargerThumbnail: true } }
  }, { quoted: ctx.msg });
};
const sendVideo = async (ctx, url, caption = '') => ctx.sock.sendMessage(ctx.jid, { video: { url }, caption: caption || undefined, contextInfo: { externalAdReply: { title: 'video', body: 'shadow', mediaType: 1 } } }, { quoted: ctx.msg });
const sendDoc = async (ctx, url, fileName, mimetype) => ctx.sock.sendMessage(ctx.jid, { document: { url }, fileName, mimetype: mimetype || 'application/octet-stream' }, { quoted: ctx.msg });
const config = () => require('../config');

// Bengali translation table for engine reply strings. When the WA session lang is
// 'bn', tr(ctx, en) returns the Bengali phrase; otherwise small-caps English (sc).
const BN = {
  'a name': 'একটি নাম', 'a url': 'একটি লিংক', 'artist': 'শিল্পী', 'title': 'শিরোনাম',
  'bot': 'বট', 'bot wins': 'বট জিতেছে', 'you win': 'আপনি জিতেছেন', 'draw': 'ড্র',
  'jackpot': 'জ্যাকপট', 'compatibility': 'মিল', 'match': 'ম্যাচ',
  'download failed': 'ডাউনলোড ব্যর্থ', 'download failed, try again': 'ডাউনলোড ব্যর্থ, আবার চেষ্টা করুন',
  'error processing the request': 'অনুরোধ প্রক্রিয়াকরণে ত্রুটি',
  'failed to fetch image': 'ছবি আনতে ব্যর্থ', 'failed to send image': 'ছবি পাঠাতে ব্যর্থ',
  'failed': 'ব্যর্থ', 'image generation failed': 'ছবি তৈরি ব্যর্থ',
  'no results found': 'কোনো ফলাফল নেই',
  'provide': 'দিন', 'provide a query': 'একটি কোয়েরি দিন', 'provide a song name': 'একটি গানের নাম দিন',
  'provide a spotify track url': 'একটি স্পটিফাই ট্র্যাক লিংক দিন', 'provide a target': 'একটি টার্গেট দিন',
  'provide a url': 'একটি লিংক দিন', 'provide a valid url': 'একটি সঠিক লিংক দিন', 'provide text': 'টেক্সট দিন',
  'reply to an audio/video': 'একটি অডিও/ভিডিওতে রিপ্লাই দিন', 'reply to media': 'মিডিয়াতে রিপ্লাই দিন',
  'stalk failed': 'স্টক ব্যর্থ',
  'top news': 'শীর্ষ খবর', 'your ip': 'আপনার আইপি', 'usage': 'ব্যবহার',
  'unknown': 'অজানা', 'unknown style': 'অজানা স্টাইল', 'unknown downloader': 'অজানা ডাউনলোডার',
  'unknown fun': 'অজানা ফান', 'unknown stalker': 'অজানা স্টকার', 'unknown tool': 'অজানা টুল'
};
const tr = (ctx, en) => {
  try { if (ctx && ctx.sessionId && require('./custom').lang(ctx.sessionId) === 'bn') return BN[en] || en; } catch (_) {}
  return sc(en);
};

module.exports = { sc, tr, react, fetchJson, esc, sendImage, sendAudio, sendVideo, sendDoc, config };
