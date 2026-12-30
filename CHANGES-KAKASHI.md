# 𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳 — what changed

## 1. Design (everything)
- `lib/theme.js` (new): `╭─❀ title メ ❒` / `❏◦ ➫ line` / `╰─✆ _ᴘᴏᴡᴇʀᴇᴅ ʙʏ : …_ メ ❒`
- EVERY plain text the bot sends is wrapped automatically (hook in `lib/whatsapp.js` → `sock.sendMessage`).
  Start a text with an invisible zero-width space (`theme.RAW`) to send it unwrapped.
- New menu design **"Kakashi Box"** (design #13) from your sample — it is the DEFAULT menu now.
- Funny replies: command-not-found card, `.ping` ("ᴘɪɴɢɪɴɢ..... 🐱" → edited into the result card),
  owner/admin/group denials, error card, `.alive`, connect message.
- Bot name: `BOT_NAME=𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳` (.env + config default). Change the "powered by" text with `POWERED_BY=` in .env.

## 2. Customize = master owner only + global
- Telegram customize bot: only `OWNER_ID` can open it. No OTP / password. 
- One shared design (`data/_global.json`): a change applies to ALL connected bots instantly.
- WhatsApp `.customize .setbotname .setmenuimage .setcard .replycard .lang` work only for `OWNER_NUMBER`.

## 3. `.vv` / `.vv2` (ported from VELOX-MD)
- `lib/vvstore.js` remembers every incoming view-once (7 days), `lib/waIdentity.js` logs paired numbers in as
  Android (needed for WhatsApp to deliver view-once media). Falls back to the browser identity automatically.
- Uses DexBaileys: `"@whiskeysockets/baileys": "npm:dexbaileys@1.9.0"` → delete `node_modules` and run `npm install`.
- `.vv` opens in the chat · `.vv2` or reply 👍 😀 🙂 😂 sends it silently to the bot's own chat.
- Test with a view-once sent from ANOTHER number, not opened first, while the bot is running.

## 4. YouTube
- `lib/youtube.js`: 18 APIs are asked at the same time, first REAL file wins; dead APIs are skipped (1→30 min) and return by themselves;
  fallback to `@distube/ytdl-core` / `youtubei.js`. Add your own APIs in `.env` (`YT_AUDIO_APIS`, `YT_VIDEO_APIS`) or `data/yt_apis.txt`.
- `.play .song .ytmp3 .audio .ytaudio` (mp3) · `.ytmp4 .video .ytvideo` (mp4). Works with a name OR a link.

## 5. Fixed commands
- `.tomp3 .tomp4 .bass .volume` were "coming soon" → real ffmpeg versions (`ffmpeg-static` added).
- `.epoch2date` crashed on bad input. A command that throws now answers with the error card instead of staying silent.
- `axios` 0.24 → 1.x.

## Setup
1. Set `OWNER_ID` (your Telegram numeric id) in `.env` — without it nobody can open the customize panel.
2. `rm -rf node_modules && npm install && npm start`

## 6. Welcome picture
- `.welcome on` → every new member gets the blue "WELCOME TO OUR GROUP" card: their own WhatsApp DP in the circle,
  their id, the bot name and the total member count — plus a themed note (group, user, member #, funny line).
  A custom `.setwelcome` text is used as the note instead of the funny one.
- No DP / hidden by privacy → the template's silhouette stays. Picture fails → same note is sent as text.
- Files: `lib/welcomecard.js`, `assets/welcome-base.jpg` (clean template), `assets/welcome-font.ttf`. Needs `sharp` (already in package.json).

## 7. Telegram owner panel (/panel, /users)
- `/panel` now shows: total connected numbers, 🟢 online / 🔴 offline, and the full list of every number.
- Tap a number → groups, admin count, broadcast, and **🗑 Unlink** (asks "Yes, unlink?" first, then logs that number out of WhatsApp and deletes its session).
- Sessions that never got a number show as "not linked — remove".
- `/users` = the same list as plain text. Only OWNER_ID / OWNER_USERNAME can use it. (`/logout 8801… | all` still works.)

## 8. Speed
- Admin checks use the 60s group cache (dropped on promote/demote/add/remove events) → no WhatsApp round-trip per command.
- WhatsApp version lookup cached 6h (4s max wait) → reconnects are instant. History sync / link previews off, faster keep-alive.
- Messages that piled up while the bot was offline (>2 min) are skipped → no late replies, instant catch-up.
- YouTube: 18 APIs raced at once. AI: free providers raced at once. Typing pause ≤ 0.9s.

## 9. `.delall`
- Reply to a member's message with `.delall` → every message of that member the bot has seen (last 24h, up to 500) is deleted, 3 at a time.
- Admin only, bot must be admin, an owner can only be wiped by an owner. (The log is memory-only: messages from before the bot started can't be found, the replied one always is.)

## 10. Auto reply (from VELOX-MD)
- `.autoreply on|off` (group admin) · `.autoreply all on|off` (answer every message) · inbox: `.autoreply on|off|set <text>` (owner) · `.chpia`
- "bot" → bot card, "hi" → greeting, 💋 → kiss alert, "kiss dao bota", "bot lagbe" → owner 1 contact,
  the 3 owners are recognised, everything else → AI chat (only when called / replied to / tagged, unless `all` is on).
- AI: set `GEMINI_API_KEY` (free) in .env for the best answers; without a key the free endpoints are raced, and if all fail a funny canned line is sent.

## 11. Owner panel (Telegram customize bot) — new items
- 👑 Owner 1 / 2 / 3 (name | number) → live: `.owner`, menu, greetings, owner-only checks. Owner 1 = master.
- 🔖 Powered By text (every card + menu footer) · 📝 Welcome note · 🖼️ Welcome card ON/OFF · 😂 Funny replies ON/OFF
- 👁️ Preview Menu (exactly what the menu looks like now) · 📊 Bot Stats (numbers, commands, uptime, RAM)

## 12. Song fix
- Whatever comes back (webm / opus / m4a) is converted to a real mp3 with ffmpeg before sending, so WhatsApp can play it.
- `yt-dlp` joins the race after 2.5s (installed by `npm install` through `yt-dlp-exec`) — works even when every free API is dead.
- If WhatsApp refuses the audio, the song is sent as a file. The error card now tells the real reason.
- Needs ffmpeg: `ffmpeg-static` is in package.json (or install ffmpeg on the server).

## 13. New features
- `.top [today|week|all] [n]` leaderboard with bars (counts EVERY message) · `.myrank` · `.groupstats`
- `.ai / .gpt / .gemini / .claude / .deepseek` (also reply to a message) · `.summary` (TL;DR) · `.remind 10m text` (survives restarts) · `.afk reason`

## 14. Auto reply v2 (smart)
- Knows WHO is talking: bot owner 1/2/3, group owner, group admin → answers start with their position ("জি Admin ভাই …"); members get no title.
- Answers what was really said: everyday small talk (salam, how are you, thanks, goodnight …) is answered INSTANTLY (0 ms, big random pools, never the same line twice in a row);
  everything else goes to the AI API (Gemini/Claude/OpenAI key, or ~11 free endpoints raced) with the chat history, the speaker's position, a random tone and "don't repeat these" hints.
- Default = answers every message meant for the group (`.autoreply all off` = only when called / replied to / tagged). Messages aimed at another member are ignored; a lone emoji gets an emoji reaction.
- Free endpoints are best-effort. For rock-solid replies put `GEMINI_API_KEY` in .env.

## 15. Command reactions
- Every command instantly gets an emoji that matches it (🎵 play · 🧹 delall · 🚫 kick · 🤖 ai · 📜 menu · 👑 owner · ⚡ ping …) — `lib/reactions.js`.

## 16. `.intro` / `.setintro`
- `.intro` = picture + the intro text (default = Ariyan's intro with the Kakashi picture). Voice note / video are sent too when set.
- `.setintro <text>` · reply to a text · reply to a photo / video / voice note · `delpic delvideo delaudio` · `reset`. Owners only. One intro for all bots.

## 17. Private mode
- Owners (all 3) can always use commands. Everybody else gets the funny "ʙᴏᴛ ᴘʀɪᴠᴀᴛᴇ" card (once per 25s per person).
- Switch: `.privatenotice on|off` or the "🖕 Private Notice" button in the Telegram customize panel.

## 18. Anti fixes
- A "1 view" photo / video / voice is no longer removed by antiimage / antivideo / antivoice / antiaudio / antisticker … — only `.antionceview` removes it.
- Before anybody is punished the group list is re-read from WhatsApp (cache bypassed): admins, the group owner and bot owners are never touched, even right after being promoted.

## 19. Big update
- **AI keys** (in `.env`): `GROQ_API_KEY` (fastest, tried first), `GEMINI_API_KEYS` (the `AQ.` key = Vertex AI express — auto-detected; `AIza…` = AI Studio), `ELEVENLABS_API_KEY` (voice for `.tts`/`.voice`). `.aitest` (owner) shows which provider works, speed and the error.
- `.getpp [@tag|reply|number]` · `.tts` / `.voice` · `.autoreact on|off|set 😂 ❤️` · `.autotyping`/`.autot` (15s typing, sends nothing) · `.autorecord` · `.autoread` · `.adminevent on|off`
- **Admin events**: every promote / demote posts who did it and to whom (owners marked 👑, bot 🤖).
- **.tagall / .tagadmin**: 👑 group owner · 🤖 bot owners ⭐ · 🛡️ admins · 👥 numbered members.
- **Telegram**: commands now work in ANY group the bot is added to (before: only TELEGRAM_GROUP_ID); `/commands`, `/menu` (browse every WhatsApp command by category), `/id`, and the "/" command list is registered.
- **Owner panel → 📣 DM All Members / 📢 Post In All Groups** (all numbers, or one number): preview → confirm → live progress → ⛔ stop. Unique members are found from every group of the connected id(s). Paced on purpose (1.5–3.5s, rest every 40, max 400/number via `BROADCAST_MAX_PER_NUMBER`).
- **Connect message**: new tidy layout + an animated GIF (`assets/connect.mp4`, or `CONNECT_GIF_URL`) with the Menu / Ping buttons.
- **Links in .env** (`MENU_GIF_URL`, `CONNECT_IMAGE_URL`, `BOT_DM_VIDEO_URL`, …): a WEB PAGE link (videotourl etc.) is now opened and the real video / image inside is used; local paths work too. The Telegram customize panel has buttons to set each link (no restart).
- **TikTok / Instagram / Facebook / Twitter downloaders**: 4–7 public APIs raced each (`.tt .ig .fb .x`). Add your own with `SOCIAL_APIS`.

## 20. Update (4 owners, reaction clips, Telegram, more)
- **4 owners with roles** (edit in the Telegram panel): Developer & ক্রিয়েটর · পরিকল্পনাকারী · ডিজাইনিং · Sponsor (+8801645377098, "NX"). Shown in `.owner` (+ contact cards), autoreply positions, tagall blocks.
- **Owners** can run every command, also in private mode and without being group admin. welcome / goodbye / tagall / settings no longer need the BOT to be admin (kick / add / promote / lock / link … still do — WhatsApp's rule).
- **Menu buttons** are now 👑 Owner and 🏓 Ping. **.ping** comes with the video (`PING_VIDEO_URL`, default catbox clip). **.tagall / .tagadmin** come with the group's picture.
- **Group-only command in a private chat** (WhatsApp + Telegram): "add me to your group as admin first, then use the command".
- **Reaction clips**: `.kiss .slap .hug .pat .punch …` send a matching anime video ("A kissed B").
- **.jointojid** `<jid | link>`: jid → group info + invite link from a bot that is admin there · link → join / send request.
- **autotyping** is 6 seconds now (commands work while it is on).
- **Telegram**: `/ai /song /video /tts /ping /top /groupinfo /backup`; **Broadcast to bot users** goes to the chat where the "connected" message arrives; DM-members and post-in-groups are kept as ⚠️ options.
- **Customize panel**: JID explorer (number / name / jid → every group + jid, long lists as .txt), 4 owners, ping video link, broadcast, bot mode public/private (saved), connected numbers, restart.
- **New**: alerts (🟢 connected / 🔴 logged out / possibly banned) · daily settings backup · `.autoviewstatus` `.autolikestatus` · `.imagine` · `.disable` / `.enable` / `.disabled` (per group, or everywhere in private).
- `README-KAKASHI.md` = the organised guide.

## 21. Bug fixes (this update)
- **Big one**: owner checks only matched a plain phone number — WhatsApp's newer `@lid` identities made owners (and private-mode bypass) fail sometimes. Now every check (handler.js) also looks at `participantAlt` / `remoteJidAlt`, so owners always work, private mode or not, LID or real number.
- `.tts` sent mp3 as a WhatsApp voice note (ptt) — WhatsApp only plays ogg/opus voice notes, so it silently failed. Now converted to real ogg/opus with ffmpeg before sending; falls back to a normal audio file if ffmpeg is missing.
- `.antipromote` / `.antidemote` rewritten: reverts the role change, demotes (not kicks) whoever tried it, and only the group's own creator + the bot are exempt — with a clear "not allowed" message (bn/en).
- Added a 45s watchdog that restarts any connected number that silently stopped being connected for 90s (this is what could look like the bot "going solo" — one number alive, the others quietly dead with no crash).
- `.autoreact` now reacts instantly (no artificial delay) and `.autoreply` 's internal debounce timers are tighter.

## 22. Owners 1-10, roles, Telegram design
- The 4 default owners now have English small-caps roles (ᴅᴇᴠᴇʟᴏᴘᴇʀ & ᴄʀᴇᴀᴛᴏʀ, ᴘʟᴀɴɴᴇʀ, ᴅᴇsɪɢɴᴇʀ, sᴘᴏɴsᴏʀ) shown in `.owner`, autoreply and tagall.
- Telegram panel: **➕ Add Owner / ➖ Remove Owner** — up to 10 total (the first 4 are permanent, editable only).
- Telegram's own messages (ping, ai, top, broadcast, group-only notice) now use the same `╭─❀ … ❒` card look (`lib/tgtheme.js`).

## 23. New: .fuckadmin, .autojoin, antidemote/antipromote
- `.fuckadmin` (RAD SKY TEAM only — `RADSKY_TEAM` in .env, defaults to owner 1): needs the bot to already be admin; promotes the sender, demotes every other admin (group creator untouched).
- `.autojoin add/list/del <link>`: every link here is auto-joined (or a join-request is sent) the moment a new WhatsApp number connects. A bare JID can't be joined without an invite link — use `.jointojid <jid>` first to get one from a bot that's already in that group.
- Newsletter auto-follow on connect already existed (`NEWSJID_1/2/3` in .env) — confirmed working.

## 24. Big features (this update)
- **Level / XP system**: every plain group message earns XP (anti-farm: max once / 8s per person). `.level` (progress bar), `.daily` (bonus XP, once / 20h). Levels: `floor(sqrt(xp/10))`.
- **Scheduled daily messages**: `.schedule add 09:00 <text>` · `.schedule list` · `.schedule del <n>` — repeats every day, survives restarts.
- **Join/leave audit log**: `.joinleavelog on` sends a short note to the owner's Telegram whenever someone joins/leaves that group.
- **Per-command cooldown / anti-spam**: `.cooldown <command> <seconds>` (e.g. `.cooldown play 20`) — a spammer gets one "slow down" card, then silence until the timer is up; owners bypass it.
- **Auto-translate a whole group**: `.autotranslate en on` — every plain message gets translated into that language (skipped if it's already in it); `.autotranslate off`.

## 25. .goodnight / .goodmorning / .namaz
- `.goodnight` (group admin/owner): mutes the group (admins-only chat) + a random good-night note.
- `.goodmorning`: unmutes the group + a random good-morning note.
- `.namaz`: toggle — group open → mutes it, sends a mosque picture (`assets/namaz-mosque.jpg`) + prayer-time call; group muted → unmutes it + "prayer time is over" note.

## 26. This update
- **`.gbot off/on`** (per group, group admin/owner): the bot does ZERO activity in that one group on that one number — no commands, no anti, no welcome, nothing — until an owner sends `.gbot on`. Can also be set by jid.
- **Ban a group from the Telegram panel** ("🚫 Ban A Group (JID)"): that group is ignored on EVERY connected number and the bot leaves it on sight. "✅ Unban A Group" reverses it.
- **New welcome card "Royal"** (silver/crown design) — switchable from the panel ("🎴 Welcome Style: Classic/Royal"), alongside the existing blue "Classic" one.
- **Bot name sync fixed**: `.env` / panel name changes now also show correctly in `.owner`'s contact card, `.botinfo`, and the Telegram bot's own replies (previously a few spots still read the raw `.env` value and ignored a panel rename).
- **`.fuckadmin` fixed** — the real bug: it checked only the sender's plain phone number, which WhatsApp doesn't always provide (modern `@lid` addressing) — so RAD SKY TEAM members were sometimes invisible to the check. Now checks every id the sender could be known by, same as the rest of the bot.
- **`.ping` is now a picture card** (no more video): the Kakashi "server status" design with the real response time written into it, built from the image you sent. Falls back to the old text card if image generation ever fails.
- **`.song` / `.play` got a new fast source**: SaveTube (no API key, direct link) now races alongside the other 18+ APIs and yt-dlp — usually the quickest.
- **Universal link detection**: `.antilink` now catches plain domains too (`example.com`, `bit.ly/x`), not just `http(s)://` and WhatsApp/Telegram links — and app deep-links (`whatsapp://`, `tg://` …).
