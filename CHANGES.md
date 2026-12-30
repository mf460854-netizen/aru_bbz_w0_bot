# Update — .botreply (নতুন) + .antistatusmention (ঠিক করা)

## 1) `.botreply on / off` (owner only, প্রতি session আলাদা)
- ON থাকলে যে কেউ `bot` / `.bot` / `Bot` / `BOT` / `.boT` / `বট` — যেভাবেই ডাকুক, বট তাকে **mention দিয়ে** রিপ্লাই দেবে।
- ৫৭টা রোমান্টিক বাংলা রিপ্লাই, প্রতিবার একেকটা (shuffle — সব ব্যবহার না হওয়া পর্যন্ত repeat হয় না)।
- মেসেজের আগে-পরে `*` (bold): `*@user বাবু বলো, ডাকলে কেন? 🥺💋*`
- শুধু পুরো মেসেজটাই "bot" হলে কাজ করবে (`hello bot` / `robot` এ না)।
- আগের `.botreply` (reply-card toggle) এর নাম বদলে `.replycard` করা হয়েছে — কিছু হারায়নি।
- Changed: lib/botreply.js (new), command/botreply.js, command/replycard.js (new), lib/handler.js, lib/menu-layout.js

## 2) `.antistatusmention on / off / warn / kick / set / setwarn / setkick`
- কেউ status-এ গ্রুপ mention দিলে গ্রুপে যে "status mention" মেসেজটা আসে সেটা **ডিলিট** হবে।
- তারপর ইউজারের উপর setting অনুযায়ী action: `on` = শুধু ডিলিট, `warn` = সতর্কতা (৩ বারে kick), `kick` = সরাসরি kick।
- Admin ও owner exempt (বাকি anti-র মতোই), বট admin হতে হবে।
- আগের ভুল (status@broadcast স্ক্যান) সিস্টেম সরানো হয়েছে।
- Changed: lib/anti.js, command/antistatusmention.js, lib/whatsapp.js (lib/antistatusmention.js removed)

আর কিছু বদলানো হয়নি।

# wa-bot PRIME v7 — Shadow MD কমান্ড merge + play/song better + সব engine reply বাংলা + bug fix

## তোমার ফাইল (v6) সম্পূর্ণ রাখা হয়েছে ✅
তোমার archive-এর সব ৭০৭ command file + সব feature (anti ৪৮, group, info, বাংলা মোড, /panel, /ping, কালার বাটন) অপরিবর্তিত। শুধু:
- `pin.js` (junk — random number) remove → Shadow-র pinterest downloader `.pin`/`.pinterest` দিয়ে replace।
- `song.js` → `.play`-এর alias (duplicate এড়াতে)।

## Shadow MD কমান্ড + সিস্টেম merge ✅
Shadow MD-র ১৩k লাইনের `drenox.js` analyze করে **keyless self-contained** কমান্ড port — শুধু কমান্ড নয়, **কাজ করার সিস্টেম সহ** (API call, media download, react emoji, error handling, fallback)। ৮টা generic engine + special:

| Engine | Coverage |
| --- | --- |
| `imgpollinations.js` | ~৭০ text-to-image + wallpaper/kpop/girl theme: flux, sdxl, neon, 3dtext, chrome, metal, rainbow, fire, galaxy, graffiti, brat, gfx1-12, blackpink, bts, exo, jennie, cecan, china, hijab, korean, cyber, hacker, mountain, space, islamic, freefire, pubg, city, night, sunset, rain, logo, gaming, toanime, book... |
| `imgwaifu.js` | ২৮ waifu.pics image/reaction: waifu, neko, megumin, shinobu, cry, hug, pat, kiss, lick, bite, bonk, slap, kill, bully, cuddle, blush, wave, smile, highfive, handhold, nom, glomp, yeet, smug, happy, dance, cringe, poke, awoo |
| `imgnekos.js` | ৪৩ anime character: naruto, sasuke, itachi, kakashi, madara, sakura, nezuko, miku, mikasa, elaina, akiyama, asuna, boruto, erza, hestia, husbu, kurumi, loli, minato, tsunade, yotsuba, yuki, yumeko, art... |
| `dlnex.js` | ৯ nexoracle downloader: tt/tiktokdl, instagram/ig/igdl, ytmp3/ytaudio, ytmp4/ytvideo, capcut, threads, mediafire, apk/apkdl, pinterest/pin |
| `stalknex.js` | ১৭ stalker: githubstalk, ipstalk, tiktokstalk/ttstalk, tgstalk, tgchannelstalk, tggroupstalk, twitterstalk/xstalk, igstalk/instastalk, wastalk |
| `apiinfo.js` | ১৬ info/search/utility: lyrics, imdb, wiki, recipe, define, weather, translate, currency, news, ytsearch, myip, tinyurl, bitly, ssweb, qr |
| `apifun.js` | ৯ fun API + ১৫ react-emoji: joke, quote, fact, trivia, riddle, advice, catfact, dogfact, pickupline, dadjoke + laugh/shy/sad/anger/cool/heart/star/thumbsup/love/clap/poop/skull... |
| `textfun.js` | ১৮ text-fun: truth, dare, roast, insult, flirt, compliment, tareef, respect, ship, couple, hack, rps, slot + stupidcheck/hotcheck/smartcheck/gaycheck/coolcheck/waifucheck/evilcheck/dogcheck... |
| `shadowspecial.js` | ৬ special: spotify (fabdl 2-step), tovn (audio→voice), qc (quote card), tourl (telegra.ph), jail, gun (avatar effect) |

## play / song — better version ✅
ootaizumi API → ব্যর্থ হলে skyzopedia fallback (resilient)। React (🎶→✅/❌) + thumbnail card + duration + channel।

## lang বাংলা → সব বাংলা (menu除外) ✅
`lib/shadow-util.js`-এ `tr(ctx, en)` + ৩৮ phrase-এর Bengali dict। lang=bn হলে সব engine reply বাংলায়:
- `🎵 একটি গানের নাম দিন` / `🎨 টেক্সট দিন` / `🔍 একটি টার্গেট দিন` / `🎵 একটি স্পটিফাই ট্র্যাক লিংক দিন` / `⚠️ ডাউনলোড ব্যর্থ`...
- menu-র i18n (bn/en/hn) অপরিবর্তিত।

## bug fix
- `handler.js`-এ `matched` ctx-এ যোগ (engine dispatch কাজ করার জন্য)।
- `pin.js` junk remove → pinterest downloader।
- cross-engine alias clash (fire/cry/wave/happy) cleanup।

## যাচাই
- **৭৫৪ module require OK, 0 error**
- **৭০১ unique command + ৯৯৫ alias** (v6-এ ২৮৮ ছিল → +৪১৩ নতুন)
- ৪৪/৪৪ probe command (play/flux/neon/waifu/naruto/ttdl/instagram/ytmp3/mediafire/pinterest/githubstalk/lyrics/imdb/wiki/weather/translate/currency/qr/joke/quote/truth/dare/roast/ship/rps/spotify/tovn/qc/tourl/jail/gun...) পাওয়া গেছে
- dispatch smoke-test পাস + Bengali path পাস

## চালু
```
npm install
node index.js
```

## যা skip (Shadow-র নিজস্ব infra লাগে)
Shadow-র ~৩৪০ কমান্ড (menu text, group admin, bot config, anti-spam, tictactoe game state, Groq/OpenRouter LLM, RAPIDAPI facebook/twitter/runway, remove.bg, asitha JWT reaction) — এগুলো Shadow-র নিজস্ব DB/key/multi-file infra লাগে, আর তোমার ফাইলে already equivalent আছে। নির্দিষ্ট কোনো Shadow কমান্ড লাগলে বলো — port করে দিব।
