# Kakashi X MD — update notes

## Owner
- Only the master owner (+8801886039719, `config/master.js`) is in the code. Add / remove other owners from the Telegram customize panel.
- The master number can not be replaced from .env or from the panel.

## .env (all optional)
| name | what |
|---|---|
| WEB_PORT | port of the web dashboard / pair portal (Pterodactyl port) |
| PANEL_URL | public url, e.g. http://1.2.3.4:2016  (links for .webpanel, .pairc, panel "Links") |
| WA_PAIR | public / owner / off — who may use .pair / .pair2 / the portal (also .pairmode) |
| WA_PAIR_MAX | max sessions (default 50) |
| DL_CONCURRENCY / DL_QUEUE / DL_PER_USER / DL_TIMEOUT | download queue (default 3 / 40 / 2 / 600s) |
| WEB_VIEW=off | switch every web view off (also in the panel) |

## New commands
.menu (info + category list) · .menu3 (normal) · .menu2 (web) · .p (web ping) · .pair / .pair2 · .pairc · .unpair · .mybots · .pairmode
.songmode voice|audio|doc · .hack / .hack2 · .alive2 · .owner2 · .botinfo2 · .pr2 · .wallet2 · .premium2 · .groupinfo2
.genpremium · .redeem · .premiumcmd · .report · .tickets · .anti all · .antimedia · .pr · .protect · .lockdown · .panic · .apistatus · economy commands

## Added later
- **Shop** (bKash/Nagad/Rocket, manual approval): .buy .buy2 .paid .myorders | owner: .orders .approve .reject .setpay .setplan .delplan  (also in the web panel and Telegram hub)
- **Ban protection**: per-number send limiter (RL_RATE=4 per second, RL_BURST=12, RL_OFF=1 to disable) + .health / .health2
- **AI**: .chat (remembers) .chatreset .persona .see (looks at a picture)  — add GEMINI_API_KEY to .env for the best results
- **Group dashboard**: .settings2 · profile card: .profile2
- **Weekly quiz**: .quiz .ans .quizlb .quizlb2 — top 3 of each group win coins every Monday
- **Update**: .update / .update now (master owner). Needs a git clone, or UPDATE_ZIP_URL in .env. A code backup is saved first; .env, sessions/ and data/ are never touched.
- **View-once fix**: .vvfix

## Web views + intro video
- Every web view now uses vector icons (no emoji) and a liquid-glass design (lib/icons.js, lib/webpages.js).
- `.cv`, `.botinfo` and `.botinfo2` show the intro video (68 s, 11 scenes, music + Bangla voice-over).
  The voice-over is made with the bot's own TTS (lib/voice.js) the first time, then cached in data/cache/. No internet / TTS down = the video still plays with music only.
- Change the narration: edit assets/intro-script.json (the cache is rebuilt by itself).
