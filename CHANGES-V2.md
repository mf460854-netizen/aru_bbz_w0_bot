# V2.0 — ধাপ ১

## পরিবর্তন
- Secret Telegram monitor bot (lib/monitor.js): /status /server /sessions /health /backup /logs /features /help
- Startup, error, session, ticket, order নোটিফিকেশন এখন শুধু monitor bot-এ যায়
- Connect DM বন্ধ (চালু করতে CONNECT_DM=on)
- gstatus: messageSecret ও isGroupStatus field যোগ
- মেনুর category output small caps
- Download: size limit, HTML error page বাতিল, yt-dlp-কে ffmpeg path দেওয়া
- নিরাপত্তা: Telegram admin শুধু numeric ID দিয়ে; session backup Telegram-এ যাবে না
- .fuckadmin (অন্য সব group admin demote করার কমান্ড) সরানো হয়েছে

## চালানো
.env-এ SECRET_BOT_TOKEN ও SECRET_OWNER_ID দিন, তারপর: npm install && npm start
টেস্ট: node --test tests/*.test.js

## Live যাচাই বাকি
WhatsApp connect/pairing, gstatus (text/photo/video), play/song/video, monitor bot

## এখনো করা হয়নি
Telegram /start ও owner panel redesign, AI 2.0, Security Center, Dashboard, Plugin Marketplace,
Automation Studio, DB migration, encrypted backup, DexBaileys 1.9.0 -> 1.15.1 upgrade, Termux/VPS guide

## Known issues
- Telegram-এর "DM every group member" broadcast ব্যবহার করলে নম্বর ban হতে পারে

## ধাপ ৩ — AI 2.0
- Document understanding: .readdoc (PDF/DOCX/text রিপ্লাই করে প্রশ্ন করুন) — pdf-parse ও mammoth optional dependency হিসেবে package.json-এ যোগ (npm install প্রয়োজন)
- Group-specific AI: .aigroup on|off|<persona>|reset (owner/group admin)
- Privacy control: .airemember on|off — মেমোরি বন্ধ করলে কিছুই save হয় না
- Usage limit: AI_DAILY_LIMIT (.env) — 0 মানে unlimited
- lib/aimemory.js, lib/docai.js, command/{chat,aigroup,airemember,readdoc}.js
- পরীক্ষা: node --test tests/ai.test.js (৪টা নতুন test সহ মোট ৮টা পাস)

## ধাপ ৪ — Security Center + Owner Panel (Part 9)
- lib/security.js: audit log (data/security.log, numbers mask করা), per-IP web rate limit, emergency maintenance mode
- .maintenance on|off — শুধু owner reply পাবে
- .seclog — সাম্প্রতিক security event দেখুন
- webpanel: login fail/success log, /panel ও /panel/api/* rate-limited, order approve/reject/gen log হয়, HTTPS support (SSL_CERT_PATH/SSL_KEY_PATH দিলে)
- Telegram hub-এ unauthorized button-press এখন seclog-এ যায় + critical event secret monitor bot-এও যায়
- Owner hub (Part 8/9 একসাথে) সম্পূর্ণ করা হলো: Dashboard ও Logs section যোগ — এখন ১১টা অংশই আসল ডেটা দেখায়, কোনো fake বাটন নেই
- পরীক্ষা: node --test tests/*.test.js (৩টা নতুন security test সহ মোট ১১টা পাস)

## এখনো বাকি
- Plugin Marketplace, Automation Studio-এর real backend (এখন info page)
- Database migration, encrypted backup, DexBaileys version upgrade, Termux/VPS guide

## ধাপ ৫ — Plugin Marketplace
- lib/plugins.js: plugins/available/*.js ফাইল থেকে plugin scan, install/activate/deactivate, health check, version/update detection
- Active plugin-এর command সরাসরি আসল command registry-তে যোগ হয় — built-in command-এর মতোই কাজ করে
- .plugin list|activate <file>|deactivate <name>|health <file> (owner)
- permissions: ['owner'] / ['group'] প্রতিটা plugin command-এ দেওয়া যায়, wrap করে enforce হয়
- Reboot/.reload-এ active plugin command হারায় না (index.js এখন loadAll() কল করে)
- Sample: plugins/available/hello-sample.plugin.js (.plugin activate hello-sample.plugin.js দিয়ে টেস্ট করুন, এরপর .hellosample)
- Telegram hub-এর Plugin Management page এখন আসল list/status দেখায়
- পরীক্ষা: tests/plugins.test.js (৪টা নতুন সহ মোট ১৫টা পাস) — চালানোর আগে npm install করতে হবে, dotenv ইত্যাদি vendored নেই

## ধাপ ৬ — ping video, gif fix, reply card সব জায়গায়, dead code audit
- .ping: এখন আর কখনো স্থির ছবি পাঠাবে না। animated video fail করলে একটা ছোট mini video (assets/ping-mini.mp4) যাবে, তাও fail করলে শুধু text card। পুরনো still-card জেনারেটর কোড ও assets/ping-card.jpg সরানো হয়েছে (সত্যিকারের dead code ছিল)।
- lib/reactgif.js (.hug .kiss .slap .pat .punch ইত্যাদি সব fun reaction command): আগে ffmpeg conversion fail করলে কখনো কখনো আসল animated gif-টা static `image` হিসেবে পাঠানো হতো, WhatsApp-এ freeze হয়ে যেত। এখন সবসময় আসল video (gifPlayback: true) পাঠানো হয়, কনভার্সন fail করলে ছবি না পাঠিয়ে শুধু caption card পাঠানো হয়।
- lib/whatsapp.js: বটের reply card (╭─❀ … ❒) আগে শুধু plain text-এ কাজ করতো। এখন মিডিয়া caption-এও (ছবি/ভিডিও/ডকুমেন্টের ক্যাপশন) একই design apply হয় — "card অনেক জায়গায় থাকে না" সমস্যাটা এখান থেকেই হচ্ছিল। যেসব caption আগে থেকেই card আকারে বানানো (যেমন reactgif, ping), সেগুলো ডাবল-wrap হবে না।
- Dead-code audit: পুরো command/ (৮৫৫ ফাইল) ও lib/ ঘেঁটে দেখেছি — ছোট ছোট `tool`/utility কমান্ড (bmi, today, dice ইত্যাদি) আসলে lib/cmd-factory.js দিয়ে বানানো, কাজ করে, বাদ দেওয়া ঠিক হবে না। কোনো সত্যিকারের অব্যবহৃত lib ফাইল পাইনি। ping-এর পুরনো still-card অংশটাই একমাত্র আসল dead code ছিল, সেটা সরানো হয়েছে।
- পরীক্ষা: tests/theme.test.js যোগ (মোট ১৯টা test পাস)

## এখনো প্রশ্ন / clarification দরকার
- "বিরিজ ব্যবহার করে গান ঠিক করো" — ঠিক কোন "bridge" বোঝাতে চেয়েছেন বুঝতে পারিনি (play/song-এর জন্য এখনই ২৪+ API + SaveTube + yt-dlp রেসিং আছে)। কোনো নির্দিষ্ট service/package-এর নাম বললে সেটা যোগ করে দেব।
- "পালতো জিনিস সরানো" — কোন নির্দিষ্ট ফিচার/কমান্ডকে অকাজের মনে করছেন বললে নির্দিষ্টভাবে দেখে সরাবো; না বললে ভুল করে দরকারি জিনিস মুছে ফেলার ঝুঁকি আছে।

## এখনো বাকি (আগের মতোই)
- Automation Studio visual workflow builder, Database migration, encrypted backup, DexBaileys version upgrade, Termux/VPS guide

## ধাপ ৭ — Automation Studio
- lib/automation.js: event-based rule engine, one-time announcement scheduler, daily scheduled report (monitor bot-কে), activity history
- .automation add contains|exact|starts "<trigger>" -> <reply|react:emoji> — group-এ "এই কথা বললে এটা করো" টাইপ rule (owner/admin), প্রতি group-এ সর্বোচ্চ ২৫টা
- .announce <YYYY-MM-DD> <HH:MM> <text> — একবারের জন্য নির্দিষ্ট সময়ে group announcement (owner/admin)
- .scheduledreport <HH:MM>|off — প্রতিদিন server report secret monitor bot-এ পাঠানো (owner)
- .automationlog — সাম্প্রতিক automation activity (owner)
- পুরনো .schedule (daily recurring) আর .remind (one-time delay) অপরিবর্তিত, automation এগুলোর পাশে নতুন ক্ষমতা যোগ করেছে, প্রতিস্থাপন করেনি
- Telegram hub-এর Automation page এখন আসল rule/report status আর activity log দেখায়
- পরীক্ষা: tests/automation.test.js (৪টা নতুন সহ মোট ২৩টা পাস)
