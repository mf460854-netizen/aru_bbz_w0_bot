// lib/waIdentity.js — which identity the bot shows WhatsApp when it logs in.
//
// WhatsApp does not deliver view-once media to a "browser" linked device, so
// .vv could never work with Browsers.macOS("Chrome"). Bots whose .vv works log
// in as an Android companion. DexBaileys maps browser[1] === "Android" to the
// ANDROID login platform.
//
// config.env  VV_ANDROID:
//   on  (default) → pairing (code / QR) stays on the browser identity exactly as
//                   before; after the number is paired every login uses Android.
//                   An already-paired session switches on the next restart —
//                   no re-pairing needed.
//   off           → always the old browser identity (Chrome on Mac).
//   pair          → pair with the Android identity too.
//
// Safety net: if WhatsApp refuses the Android login (401/403) or it fails to
// open 3 times in a row, the session is NOT deleted — the bot writes
// sessions/<id>/.wa-identity = web-fallback and goes back to the browser
// identity. Delete that file to let it try Android again.
const fs = require("fs");
const path = require("path");

const MARK = ".wa-identity";
const MAX_FAILS = 3;
const fails = new Map(); // dir -> consecutive android failures

function wanted() {
  const v = String(process.env.VV_ANDROID || "on").trim().toLowerCase();
  if (["pair", "force", "always"].includes(v)) return "pair";
  return ["off", "false", "0", "no", "web"].includes(v) ? "off" : "on";
}

const MARK_TTL_MS = 6 * 60 * 60 * 1000; // a "web-fallback" mark is forgotten after 6h, so Android (needed by .vv) is tried again
function readMark(dir) {
  try {
    const raw = fs.readFileSync(path.join(dir, MARK), "utf8").trim();
    const m = raw.match(/^web-fallback(?::(\d+))?$/);
    if (m && m[1] && Date.now() - Number(m[1]) > MARK_TTL_MS) { try { fs.unlinkSync(path.join(dir, MARK)); } catch {} return ""; }
    return raw.startsWith("web-fallback") ? "web-fallback" : raw;
  } catch { return ""; }
}
function writeMark(dir, value) {
  try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MARK), value === "web-fallback" ? `web-fallback:${Date.now()}` : value); } catch {}
}
function clearMark(dir) { try { fs.unlinkSync(path.join(dir, MARK)); } catch {} }

function androidVersion() {
  const v = String(process.env.VV_ANDROID_VERSION || "15").trim();
  return /^\d{1,2}(\.\d{1,2})?$/.test(v) ? v : "15";
}

function isPaired(creds) {
  return !!(creds && (creds.registered || creds.me?.id));
}

function pickIdentity(dir, paired) {
  const want = wanted();
  if (want === "off") return "web";
  if (readMark(dir) === "web-fallback") return "web";
  if (want === "pair") return "android";
  return paired ? "android" : "web";
}

function browserFor(identity, Browsers) {
  if (identity === "android") return [androidVersion(), "Android", ""];
  return typeof Browsers?.macOS === "function" ? Browsers.macOS("Chrome") : ["Mac OS", "Chrome", "14.4.1"];
}

/** → { dir, identity, browser, opened:false } */
function resolveIdentity(dir, creds, Browsers) {
  const identity = pickIdentity(dir, isPaired(creds));
  return { dir, identity, browser: browserFor(identity, Browsers), opened: false };
}

function noteOpen(waId) {
  if (!waId) return;
  waId.opened = true;
  if (waId.dir) fails.set(waId.dir, 0);
}

/**
 * Call on connection close. Returns true when the close was caused by an Android
 * login that never opened and the bot has now switched back to the browser
 * identity → the caller must KEEP the session and simply reconnect.
 */
function onAndroidClose(waId, statusCode, permanent = false, log = console.warn) {
  if (!waId || waId.identity !== "android" || waId.opened) return false;
  const code = Number(statusCode);
  if (code === 515) return false; // normal restart right after pairing
  // network hiccups / server restarts / "replaced by another login" say nothing about the Android identity -> never count them
  if ([408, 428, 440, 500, 503, 504].includes(code) || !statusCode) return false;
  if (permanent || code === 401 || code === 403) {
    writeMark(waId.dir, "web-fallback");
    log(`[waIdentity] WhatsApp refused the Android login (${code}) — session kept, going back to the browser identity.`);
    return true;
  }
  const n = (fails.get(waId.dir) || 0) + 1;
  fails.set(waId.dir, n);
  if (n < MAX_FAILS) return false;
  fails.set(waId.dir, 0);
  writeMark(waId.dir, "web-fallback");
  log(`[waIdentity] Android login failed ${MAX_FAILS} times — going back to the browser identity.`);
  return true;
}

module.exports = { clearMark, MARK, MAX_FAILS, wanted, readMark, androidVersion, isPaired, pickIdentity, browserFor, resolveIdentity, noteOpen, onAndroidClose };
