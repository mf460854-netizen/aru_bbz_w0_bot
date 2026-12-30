# 𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳 — quick guide

## 1. Start
1. `.env`: set `BOT_TOKEN`, `CUSTOMIZE_BOT_TOKEN`, **`OWNER_ID`** (send `/id` to the bot to get yours), `OWNER_USERNAME`.
2. AI (already filled): `GROQ_API_KEY`, `GEMINI_API_KEYS` (`AQ.` = Vertex, `AIza` = AI Studio), `ELEVENLABS_API_KEY` → test with `.aitest`.
3. `rm -rf node_modules && npm install && npm start`   (needs ffmpeg → `ffmpeg-static` is installed by npm)

## 2. The 4 owners (edit names / numbers / roles in the Telegram customize panel)
| # | name | role |
|---|---|---|
| 1 | ᴀʀɪʏᴀɴ ʙʙᴢ (MASTER) | Developer & ক্রিয়েটর |
| 2 | ᴢᴀʏᴀɴ ʙʙᴢ | পরিকল্পনাকারী |
| 3 | ᴏʀᴏɴɴᴏ ʙʙᴢ | ডিজাইনিং |
| 4 | ɴx | Sponsor |
All 4 can use every command (even when the bot is private, even when they are not group admin).
Only owner 1 changes the design (`.customize`, `.setbotname`, `.lang`, Telegram panel).
The number the bot is connected on (and the bot's own chat) also counts as owner for welcome / goodbye / tagall / settings.
Actions that really change a group (kick, add, promote, lock, link …) still need the BOT to be admin — WhatsApp's rule.

## 3. Commands by section (the full list: `.menu` or Telegram `/menu`)
- 🚀 Modern tools: `.ai .gpt .gemini .claude .deepseek .imagine .tts .summary .remind .afk .getpp .top .myrank .groupstats .chpia .delall`
- 🎭 Reaction clips (anime video): `.kiss .slap .hug .pat .punch .kill .bite .lick .cuddle .poke .bonk …` — reply or tag someone
- 🤖 Automation: `.autoreply .autoreact .autotyping(6s) .autorecord .autoread .autoviewstatus .autolikestatus .adminevent .privatenotice`
- 👑 Owner tools: `.owner .intro .setintro .jointojid .aitest .disable .enable .disabled .mode`
- 📥 Downloaders: `.play .song .ytmp3 .ytmp4 .video .tiktok .ig .fb .twitter` (many APIs raced, `yt-dlp` as a last resort)
- 🔒 Group guard: `.anti*` (admins / owners are never touched; 1-view media only by `.antionceview`)

## 4. Telegram
- Everyone: `/pair /menu /commands /ai /song /video /tts /ping /id`   (work in private AND in any group)
- Group only: `/top /groupinfo`  (private chat → "add me to your group as admin first")
- Owner: `/panel /users /status /logout /restart /backup` — panel: numbers, groups, unlink, **📣 Broadcast to bot users** (the chat where the "connected" message arrives), DM group members ⚠️, post in groups.
- Customize bot (owner only): design, 4 owners, links (menu / connect / DM / ping video), JID explorer, bot mode, restart, broadcast.

## 5. Links in `.env` (`MENU_GIF_URL`, `CONNECT_GIF_URL`, `PING_VIDEO_URL`, `BOT_DM_VIDEO_URL` …)
A direct file link OR a web-page link both work (the video / image inside the page is found). Local paths too (`assets/connect.mp4`).

## 6. Alerts & backup (Telegram, to OWNER_ID)
🟢 connected · 🔴 logged out / possibly banned / replaced — and a settings backup every day at 03:00 (`/backup full` adds sessions).
