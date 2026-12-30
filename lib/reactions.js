// Every command gets an instant emoji reaction that matches what the command does.
// name rules first (most specific), then the command's category, then a default.
const RULES = [
  [/^(ping|speed|runtime|uptime|latency)$/, '⚡'],
  [/^(alive|online|botinfo|system)$/, '💚'],
  [/^(menu|help|list|commands|allmenu|cmd)$/, '📜'],
  [/^(play|song|songpick|music|ytmp3|ytaudio|audio|spotify|lyrics|shazam)$/, '🎵'],
  [/^(video|ytmp4|ytvideo|tiktok|tt|igdl|ig|fb|fbdl|instagram|facebook|mediafire|twitter|pinterest|apk|download|dl)/, '📥'],
  [/^(vv|vv2|viewonce|rvo)$/, '👀'],
  [/^(sticker|s|toimg|take|brat|emojimix|attp|ttp|gif|toimage|tovideo|photo)/, '🎨'],
  [/^(tomp3|tomp4|bass|volume|speed2|slow|fast|reverse|nightcore|tts|voice)/, '🎧'],
  [/^(ai|gpt|chatgpt|gemini|claude|deepseek|ask|bard|summary|tldr|summarize|imagine|aiimage)/, '🤖'],
  [/^(kick|remove|ban|kickall|removeall|block)/, '🚫'],
  [/^(unban|unblock)/, '✅'],
  [/^(add|invite)/, '➕'],
  [/^(promote)/, '👑'],
  [/^(demote)/, '⬇️'],
  [/^(mute|close|lock|offline|muteall)/, '🔒'],
  [/^(unmute|open|unlock|unmuteall)/, '🔓'],
  [/^(tagall|tag|hidetag|tagadmin|tagadmins|everyone|tagoffline)/, '📢'],
  [/^(delall|deleteall|del|delete|clear|clean|purge|wipeuser|clearuser)/, '🧹'],
  [/^(warn|warning|warnings|unwarn|resetwarn)/, '⚠️'],
  [/^(anti|antilink|antispam|antibot)/, '🛡️'],
  [/^(welcome|goodbye|setwelcome|setgoodbye|intro|setintro)/, '🎉'],
  [/^(weather|rain|temp|climate)/, '🌦️'],
  [/^(translate|tr|lang|language)/, '🌐'],
  [/^(wiki|google|search|define|dict|meaning|news|gimage|image)/, '🔎'],
  [/^(qr|barcode|shorturl|tinyurl|short)/, '🔳'],
  [/^(calc|math|calculator|convert|currency|bmi)/, '🧮'],
  [/^(joke|meme|funny|dadjoke|roast|hug|kiss|slap|pat|punch|ship|couple|boss|jan|gali|boka|8ball|chpia)/, '😂'],
  [/^(truth|dare|riddle|trivia|quiz|game|dice|coin|rps|guess|wyr|would)/, '🎲'],
  [/^(quran|dua|hadith|azaan|azan|prayer|prayertime|namaz|dhikr|islamic|ayat|sholawat|jadwalsholat)/, '🕌'],
  [/^(owner|owners|creator|contact|dev|developer)/, '👑'],
  [/^(top|topmembers|myrank|rank|leaderboard|groupstats|gstats|stats|activity|active)/, '🏆'],
  [/^(remind|reminder|timer|alarm|schedule)/, '⏰'],
  [/^(afk)/, '💤'],
  [/^(broadcast|bc|announce|poll)/, '📣'],
  [/^(mode|public|private|self|setprefix|prefix|setname|setbio|setpp|setbotname|customize|setcard|setmenuimage|replycard|botreply|autoreply|privatenotice)/, '⚙️'],
  [/^(restart|reboot|update|shutdown|off)/, '🔄'],
  [/^(link|gclink|revoke|invitelink|jointojid|jidjoin|groupjid|gjid|jidinfo|join)/, '🔗'],
  [/^(groupinfo|ginfo|admins|members|requests|check|seen)/, 'ℹ️'],
  [/^(love|ship|crush|pickup|romantic|propose|flirt)/, '💖'],
  [/^(quote|motivational|motivation|shayari|poem|status|bio)/, '💬']
];

const BY_CATEGORY = {
  downloader: '📥', media: '🎬', ai: '🤖', group: '👥', admin: '🛡️', fun: '🎮', tools: '🛠️', system: '⚙️',
  member: '👤', tag: '📢', search: '🔎', info: 'ℹ️', islamic: '🕌', owner: '👑', game: '🎲', text: '✍️'
};

const forCommand = (command, typed) => {
  const names = [command && command.name, typed].filter(Boolean).map((x) => String(x).toLowerCase());
  for (const n of names) for (const [re, emoji] of RULES) if (re.test(n)) return emoji;
  return BY_CATEGORY[String(command && command.category).toLowerCase()] || '✨';
};

module.exports = { forCommand };
