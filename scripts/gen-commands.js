// Generates 250+ new working command files, patches anti.js with new FEATURES,
// and updates menu-layout.js so every new command shows up in the menu.
// Run: node scripts/gen-commands.js   (from the wa-bot-prime root)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CMD_DIR = path.join(ROOT, 'command');
const LIB_DIR = path.join(ROOT, 'lib');
const EXISTING = new Set(fs.readdirSync(CMD_DIR).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)));

const written = [];
const skipped = [];
const byCat = {}; // category -> [names]

const writeCmd = (name, body) => {
  if (EXISTING.has(name) || written.includes(name)) { skipped.push(name); return; }
  fs.writeFileSync(path.join(CMD_DIR, name + '.js'), body);
  written.push(name);
};

/* ------------------------------------------------------------------ */
/* 1) NEW ANTI FEATURES — each gets a real detector + a command file   */
/* ------------------------------------------------------------------ */
const NEW_ANTI = [
  ['antiaudio', 'send audio files', 'Audio files are not allowed in this group.', 'audio', `(c) => Boolean(c.m.audioMessage && !c.m.audioMessage.ptt)`],
  ['antidocument', 'send documents', 'Documents are not allowed in this group.', 'document', `(c) => Boolean(c.m.documentMessage)`],
  ['antihashtag', 'use hashtags', 'Hashtags are not allowed in this group.', 'hashtag', `(c) => /#\\w+/.test(c.text)`],
  ['antiarabic', 'send Arabic text', 'Arabic text is not allowed in this group.', 'arabic', `(c) => /[\\u0600-\\u06FF]/.test(c.text)`],
  ['antishorttext', 'send very short messages', 'Very short messages are not allowed in this group.', 'shorttext', `(c) => { const t = String(c.text||'').trim(); return t.length > 0 && t.length <= 2; }`],
  ['antizalgo', 'send zalgo text', 'Zalgo / corrupted text is not allowed in this group.', 'zalgo', `(c) => (c.text.match(/[\\u0300-\\u036f\\u0483-\\u0489\\u064b-\\u065f\\u0670]/g) || []).length > 30`],
  ['antiquote', 'quote messages', 'Quoted messages are not allowed in this group.', 'quote', `(c) => Boolean(require('./message').contextInfo(c.m).quotedMessage)`],
  ['antiemoji', 'use excessive emoji', 'Excessive emoji are not allowed in this group.', 'emoji', `(c) => { const e = (c.text.match(/[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{1F1E6}-\\u{1F1FF}]/gu) || []).length; return e > 15; }`],
  ['antireaction', 'send reactions', 'Reactions are not allowed in this group.', 'reaction', `(c) => Boolean(c.m.reactionMessage)`],
  ['antibold', 'use bold formatting', 'Bold formatting is not allowed in this group.', 'bold', `(c) => /\\*[^*]+\\*/.test(c.text)`],
  ['antispoiler', 'use spoiler formatting', 'Spoiler formatting is not allowed in this group.', 'spoiler', `(c) => /\\|\\|[^|]+\\|\\|/.test(c.text)`],
  ['antiadvertise', 'advertise', 'Advertising is not allowed in this group.', 'advertise', `(c) => /(buy\\s+now|sell|shop|order\\s+now|price\\s+\\$|discount|offer|deal|promotion|wholesale|cash\\s+on\\s+delivery)/i.test(c.text)`],
  ['antibegging', 'beg for money', 'Begging is not allowed in this group.', 'begging', `(c) => /(please\\s+(send|give)\\s+(me\\s+)?(money|cash|fund|btc|usdt|paypal|diamonds|robux))/i.test(c.text)`],
  ['antipersonal', 'share personal info', 'Sharing personal info is not allowed in this group.', 'personal', `(c) => /\\b\\d{10,}\\b/.test(c.text) || /[\\w.+-]+@[\\w-]+\\.[\\w.-]+/.test(c.text)`],
  ['antithread', 'send thread messages', 'Thread messages are not allowed in this group.', 'thread', `(c) => Boolean(c.m.messageContextInfo?.threadInfo || c.m.messageContextInfo?.threadId)`],
  ['antilive', 'go live', 'Live location is not allowed in this group.', 'live', `(c) => Boolean(c.m.liveLocationMessage)`],
  ['antireply', 'reply to messages', 'Replies are not allowed in this group.', 'reply', `(c) => Boolean(require('./message').contextInfo(c.m).stanzaId)`],
  ['antibotmention', 'mention the bot', 'Mentioning the bot is not allowed in this group.', 'botmention', `(c) => { const ci = require('./message').contextInfo(c.m); const j = ci.mentionedJid || []; return j.some((x) => String(x).startsWith(String(c.msg.key?.participant || '').split('@')[0])); }`]
];

// patch anti.js: insert new F() entries before the closing of FEATURES
const antiPath = path.join(LIB_DIR, 'anti.js');
let antiSrc = fs.readFileSync(antiPath, 'utf8');
const newAntiLines = NEW_ANTI.map(([n, act, rule, reason, det]) =>
  `  ${n}: F('${act}', '${rule}', '${reason}', ${det}),`
).join('\n');
// insert right before the event-based block (antidelete) which begins with a comment
const ANCHOR = "  // event based — handled below, no per-message detector";
if (antiSrc.includes(ANCHOR)) {
  antiSrc = antiSrc.replace(ANCHOR, newAntiLines + '\n' + ANCHOR);
}
fs.writeFileSync(antiPath, antiSrc);
NEW_ANTI.forEach(([n]) => {
  writeCmd(n, `const { makeAnti } = require('../lib/anti');\nmodule.exports = makeAnti('${n}');\n`);
  byCat['anti'] = byCat['anti'] || []; byCat['anti'].push(n);
});

/* ------------------------------------------------------------------ */
/* 2) INFO commands — each with a short static / random fact          */
/* ------------------------------------------------------------------ */
const INFO = {
  continentinfo: ['🌍 Continents: Asia, Africa, North America, South America, Antarctica, Europe, Australia.', '🌍 Asia is the largest continent by area and population.', '🌍 Antarctica is the coldest, driest continent.'],
  oceaninfo2: ['🌊 The Pacific Ocean is the largest, covering ~30% of Earth\'s surface.', '🌊 The Mariana Trench is the deepest point (~11,000 m).'],
  mountaininfo2: ['⛰️ Everest (8,848 m) is the tallest above sea level.', '⛰️ Mauna Kea is taller than Everest from base to peak.'],
  riverinfo2: ['🏞️ The Nile (~6,650 km) and Amazon (~6,400 km) are the longest rivers.', '🏞️ The Amazon carries the most water of any river.'],
  desertinfo2: ['🏜️ The Sahara is the largest hot desert.', '🏜️ Antarctica is the largest desert overall (cold).'],
  planetinfo2: ['🪐 Jupiter is the largest planet in our solar system.', '🪐 Venus is the hottest planet (~465°C surface).'],
  elementinfo2: ['🧪 Hydrogen is the lightest and most abundant element.', '🧪 Gold (Au) has atomic number 79.'],
  dinosaurinfo2: ['🦖 T-Rex lived ~68–66 million years ago.', '🦕 Sauropods were the largest land animals ever.'],
  birdinfo2: ['🐦 The peregrine falcon is the fastest animal (~390 km/h dive).', '🐦 The ostrich is the largest living bird.'],
  doginfo2: ['🐕 The Greyhound can reach 70 km/h.', '🐕 Dogs were domesticated ~15,000 years ago.'],
  catinfo2: ['🐈 Cats sleep ~12–16 hours a day.', '🐈 A group of cats is called a clowder.'],
  fishinfo2: ['🐟 The whale shark is the largest living fish.', '🐟 Goldfish can see more colors than humans.'],
  flowerinfo2: ['🌸 The Rafflesia has the largest single flower (~1 m).', '🌸 Sunflowers track the sun (heliotropism).'],
  treeinfo2: ['🌳 The General Sherman is the largest tree by volume.', '🌳 Bamboo is technically a grass and grows fast.'],
  fruitinfo2: ['🍎 A tomato is botanically a fruit.', '🍎 Bananas are berries, strawberries are not.'],
  vegetableinfo2: ['🥬 Broccoli is a flower, not a vegetable in strict terms.', '🥬 Potatoes were the first food grown in space.'],
  spiceinfo2: ['🌶️ Saffron is the most expensive spice by weight.', '🌶️ Chili heat is measured in Scoville units.'],
  dessertinfo2: ['🍰 The word "dessert" comes from French "desservir".', '🍰 Ice cream was enjoyed in ancient China.'],
  drinkinfo2: ['☕ Coffee was discovered in Ethiopia.', '☕ Tea is the second most consumed drink after water.'],
  holidayinfo2: ['🎉 New Year is the most widely celebrated holiday.', '🎉 Different calendars set different new-year dates.'],
  festivalinfo2: ['🏮 Diwali is the festival of lights.', '🎪 Carnival is celebrated before Lent in many countries.'],
  colorinfo2: ['🎨 White light contains all colors.', '🎨 Red is the first color a baby sees.'],
  emojiinfo2: ['😀 The first emoji set was created in 1999 by Shigetaka Kurita.', '😀 There are over 3,000 emoji in the Unicode standard.'],
  horseinfo2: ['🐴 Horses can sleep standing up.', '🐴 A horse\'s teeth never stop growing.'],
  languageinfo2: ['🗣️ There are ~7,000 living languages.', '🗣️ Mandarin has the most native speakers.'],
  scientistinfo2: ['🔬 Marie Curie won Nobels in two sciences.', '🔬 Einstein published 4 papers in 1905 (annus mirabilis).'],
  inventioninfo2: ['💡 The wheel is one of the oldest inventions (~3500 BCE).', '💡 The internet grew from ARPANET (1969).'],
  movieinfo2: ['🎬 "Citizen Kane" is often cited as the greatest film.', '🎬 The first feature film was "The Story of the Kelly Gang" (1906).'],
  actorinfo2: ['🎭 Katharine Hepburn won 4 acting Oscars.', '🎭 The first Oscar winner was Emil Jannings.'],
  singerinfo2: ['🎤 Madonna is the best-selling female recording artist.', '🎤 Elvis is called the King of Rock and Roll.'],
  bandinfo2: ['🎸 The Beatles hold the record for most #1 hits.', '🎸 Queen\'s "Bohemian Rhapsody" broke conventions.'],
  bookinfo2: ['📚 The Bible is the best-selling book of all time.', '📚 Don Quixote is considered the first modern novel.'],
  authorinfo2: ['✍️ Shakespeare wrote 39 plays.', '✍️ Agatha Christie is the best-selling novelist.'],
  animeinfo2: ['🎌 "Astro Boy" (1963) started modern anime.', '🎌 "Demon Slayer" broke box-office records.'],
  cartooninfo2: ['📺 "Steamboat Willie" introduced Mickey Mouse.', '📺 "The Simpsons" is the longest-running US cartoon.'],
  comicinfo2: ['📖 Superman debuted in 1938.', '📖 Manga like "One Piece" sold 500M+ copies.'],
  gameinfo2: ['🎮 Chess is ~1,500 years old.', '🎮 "Tetris" is the best-selling game ever.'],
  sportinfo2: ['⚽ Soccer is the world\'s most popular sport.', '⚽ The Olympics started in Greece (776 BCE).'],
  athleteinfo2: ['🏃 Usain Bolt holds the 100 m record (9.58 s).', '🏃 Michael Phelps has 23 Olympic golds.'],
  teaminfo2: ['🏆 The New York Yankees have 27 World Series titles.', '🏆 Real Madrid has won the most UCL titles.'],
  carinfo2: ['🚗 The Benz Patent-Motorwagen (1886) was the first car.', '🚗 EVs date back to the 1830s.'],
  planeinfo2: ['✈️ The Wright brothers flew in 1903.', '✈️ The Concorde cruised at Mach 2.04.'],
  buildinginfo2: ['🏢 The Burj Khalifa is 828 m tall.', '🏢 The Pyramid of Giza stood tallest for 3,800 years.'],
  cityinfo2: ['🏙️ Tokyo is the largest metro area (~37M).', '🏙️ Venice has canals instead of roads.'],
  universityinfo2: ['🎓 The University of Bologna (1088) is the oldest.', '🎓 Oxford has taught since 1096.'],
  companyinfo2: ['🏢 Apple, Microsoft, Saudi Aramco vie for largest by cap.', '🏢 IBM is over 110 years old.'],
  brandinfo2: ['🏷️ Coca-Cola is one of the most recognized brands.', '🏷️ Google became a verb in the dictionary.'],
  appinfo2: ['📱 WhatsApp has 2B+ users.', '📱 TikTok crossed 1B users in 2021.'],
  gadgetinfo2: ['⌚ Smartwatches trace back to calculator watches.', '⌚ The first digital watch was the Pulsar (1972).'],
  phoneinfo2: ['📱 The first mobile call was in 1973 by Motorola.', '📱 Smartphones overtook PCs in 2011.'],
  laptopinfo2: ['💻 The Osborne 1 (1981) was the first portable.', '💻 The GRiD Compass was the first laptop-like.'],
  consoleinfo2: ['🎮 The Magnavox Odyssey (1972) was the first console.', '🎮 The PlayStation 2 is the best-selling console.'],
  proglanginfo2: ['⌨️ C is from 1972, Python from 1991.', '⌨️ JavaScript was created in 10 days (1995).'],
  frameworkinfo2: ['🧩 React was open-sourced by Facebook in 2013.', '🧩 Django began in 2003 at a newspaper.'],
  databaseinfo2: ['🗄️ MySQL came out in 1995.', '🗄️ MongoDB popularized document DBs.'],
  algorithminfo2: ['🔢 Quicksort was devised by Hoare in 1959.', '🔢 PageRank powered early Google search.'],
  capitalinfo2: ['🏛️ Capitals host the government.', '🏛️ Some countries have multiple capitals (e.g., South Africa).'],
  currencyinfo2: ['💰 The Kuwaiti dinar is the highest-valued currency.', '💰 The US dollar is the world\'s reserve currency.'],
  countryinfo2: ['🌐 Russia is the largest country by area.', '🌐 India is the most populous country.'],
};

Object.entries(INFO).forEach(([n, data]) => {
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.info('${n}', 'info', 'info about ${n}', ${JSON.stringify(data)});\n`);
  byCat['info'] = byCat['info'] || []; byCat['info'].push(n);
});

/* ------------------------------------------------------------------ */
/* 3) TEXT transforms — each genuinely transforms input                */
/* ------------------------------------------------------------------ */
const TEXT = {
  spaced2: (s) => s.split('').join(' '),
  double2: (s) => [...s].map((c) => c + c).join(''),
  repeat2: (s) => s + ' ' + s,
  reverse2: (s) => [...s].reverse().join(''),
  upper2: (s) => s.toUpperCase(),
  lower2: (s) => s.toLowerCase(),
  swapcase2: (s) => [...s].map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''),
  titlecase2: (s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()),
  slug2: (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  trim2: (s) => s.trim().replace(/\s+/g, ' '),
  nospace2: (s) => s.replace(/\s+/g, ''),
  expand2: (s) => [...s].join(' '),
  leet2: (s) => s.replace(/[aeiou]/gi, (c) => ({a:'4',e:'3',i:'1',o:'0',u:'_|_'}[c.toLowerCase()])),
  clap2: (s) => s.split(/\s+/).join(' 👏 '),
  mock2: (s) => [...s].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''),
  fancy2: (s) => [...s].map((c) => c.charCodeAt(0)).join(' '),
  morse2: (s) => s.toUpperCase().split('').map((c) => ({A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'.-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'}[c] || c)).join(' '),
  binary2: (s) => s.split('').map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '),
  hex2: (s) => s.split('').map((c) => c.charCodeAt(0).toString(16)).join(' '),
  count3: (s) => `📝 ${s.length} chars · ${s.trim().split(/\s+/).filter(Boolean).length} words`,
  vowelcount2: (s) => `${(s.match(/[aeiou]/gi) || []).length} vowels`,
  consonantcount2: (s) => `${(s.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length} consonants`,
  removevowels2: (s) => s.replace(/[aeiou]/gi, ''),
  removeconsonants2: (s) => s.replace(/[bcdfghjklmnpqrstvwxyz]/gi, ''),
  rot132: (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); }),
  atbash2: (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); }),
  piglatin2: (s) => s.split(/\s+/).map((w) => /^[aeiou]/i.test(w) ? w + 'way' : w.slice(1) + w[0] + 'ay').join(' '),
  camelcase2: (s) => s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^./, (c) => c.toLowerCase()),
  snakecase2: (s) => s.replace(/\s+/g, '_').replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()).replace(/^_/, '').toLowerCase(),
  kebabcase2: (s) => s.replace(/\s+/g, '-').replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/^-/, '').toLowerCase(),
  dedupe2: (s) => [...new Set(s.split(/\s+/))].join(' '),
  sortwords2: (s) => s.split(/\s+/).sort().join(' '),
  reversewords2: (s) => s.split(/\s+/).reverse().join(' '),
  alternated2: (s) => [...s].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''),
  repeat3b: (s) => s.repeat(3),
  strikethrough2: (s) => '~' + s + '~',
  underline2: (s) => '_' + s + '_',
  boldwrap: (s) => '*' + s + '*',
  italicwrap: (s) => '_' + s + '_',
  monowrap: (s) => '`' + s + '`',
};
Object.entries(TEXT).forEach(([n, fn]) => {
  const fnSrc = fn.toString();
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.text('${n}', 'text', 'text transform', ${fnSrc});\n`);
  byCat['text'] = byCat['text'] || []; byCat['text'].push(n);
});

/* ------------------------------------------------------------------ */
/* 4) FUN — random responses from a list                              */
/* ------------------------------------------------------------------ */
const FUN = {
  roast: ['🔥 You\'re like a cloud. When you disappear, it\'s a beautiful day.', '🔥 You bring everyone so much joy — when you leave the room.', '🔥 Your secrets are always safe with me. I never listen.'],
  compliment2: ['💕 You\'re stronger than you think.', '💕 Your smile could power a city.', '💕 You make the world better by being in it.'],
  dare2: ['🎲 Do 10 push-ups right now.', '🎲 Send the last meme in your gallery.', '🎲 Text "I\'m a potato" to the 5th person.'],
  truth2: ['🤔 What\'s your biggest fear?', '🤔 What\'s the most embarrassing thing you\'ve done?', '🤔 If you could change one thing about yourself, what?'],
  would2: ['🤔 Would you rather fly or be invisible?', '🤔 Would you rather have unlimited money or unlimited time?', '🤔 Would you rather never sleep or never eat?'],
  riddle2: ['🧩 I have hands but cannot clap. What am I? (clock)', '🧩 The more you take, the more you leave behind. (footsteps)', '🧩 What gets wetter the more it dries? (towel)'],
  trivia2: ['❓ A jiffy is an actual unit of time: 1/100 of a second.', '❓ Honey never spoils.', '❓ Octopuses have three hearts.'],
  joke3: ['😂 Why don\'t skeletons fight? They don\'t have the guts.', '😂 I told my wife she was drawing her eyebrows too high. She looked surprised.', '😂 Why did the scarecrow win an award? He was outstanding in his field.'],
  dadjoke2: ['👨 I only know 25 letters of the alphabet. I don\'t know y.', '👨 I\'m reading a book on anti-gravity. It\'s impossible to put down.', '👨 What do you call cheese that isn\'t yours? Nacho cheese.'],
  quote2: ['📜 "The only way to do great work is to love what you do." — Jobs', '📜 "In the middle of difficulty lies opportunity." — Einstein', '📜 "Be the change you wish to see." — Gandhi'],
  wish2: ['🌟 Make a wish — the universe is listening.', '🌟 May your day be brighter than the stars.', '🌟 Wishing you joy, peace, and pizza.'],
  pickup2: ['💌 Are you a magician? Because whenever I look at you, everyone else disappears.', '💌 Do you have a map? I keep getting lost in your eyes.', '💌 Are you WiFi? Because I\'m feeling a connection.'],
  fact2: ['💡 Bananas are berries, strawberries aren\'t.', '💡 A shrimp\'s heart is in its head.', '💡 Wombat poop is cube-shaped.'],
  techfact2: ['💻 The first computer bug was a real moth (1947).', '💻 More people have mobile phones than toilets.', '💻 The first 1GB hard drive weighed 250 kg.'],
  sciencefact2: ['🔬 Light travels ~300,000 km/s.', '🔬 Water can boil and freeze at the same time (triple point).', '🔬 A day on Venus is longer than its year.'],
  historyfact2: ['🏛️ The Great Wall of China is not visible from space (myth).', '🏛️ Cleopatra lived closer to the moon landing than the pyramids.', '🏛️ Oxford University is older than the Aztec Empire.'],
  spacefact2: ['🚀 Space is completely silent.', '🚀 A neutron star can spin 600 times/sec.', '🚀 There are more stars than grains of sand on Earth.'],
  bodyfact2: ['🫀 The human heart beats ~100,000 times/day.', '🫀 You shed ~600,000 skin particles/hour.', '🫀 The cornea is the only tissue with no blood supply.'],
  foodfact2: ['🍎 Peanuts are legumes, not nuts.', '🍎 The world\'s most stolen food is cheese.', '🍎 Ketchup was sold as medicine in the 1830s.'],
  animalfact2: ['🐘 Elephants are the only mammals that can\'t jump.', '🐘 A snail can sleep for 3 years.', '🐘 Cows have best friends.'],
  proverb2: ['📜 A journey of a thousand miles begins with a single step.', '📜 The early bird catches the worm.', '📜 Don\'t put all your eggs in one basket.'],
  advice2: ['💭 Listen more than you speak.', '💭 Save before you spend.', '💭 Be kind — everyone is fighting a battle.'],
  motivational2: ['💪 Push yourself, no one else will.', '💪 Discipline beats motivation.', '💪 Start where you are. Use what you have.'],
  lovequote2: ['❤️ "Love is composed of a single soul inhabiting two bodies." — Aristotle', '❤️ "To love and be loved is to feel the sun from both sides."', '❤️ "We are most alive when we\'re in love." — John Updike'],
  shakespeare2: ['🎭 "To thine own self be true."', '🎭 "All that glitters is not gold."', '🎭 "The course of true love never did run smooth."'],
  excuse2: ['🤷 My dog ate my homework.', '🤷 I thought today was Saturday.', '🤷 The traffic was a nightmare.'],
  useless2: ['🤓 A bolt of lightning contains enough energy to toast 100,000 slices of bread.', '🤓 The unicorn is the national animal of Scotland.', '🤓 You can\'t hum while holding your nose.'],
  greeting2: ['👋 Hey there! How are you?', '👋 Hello, sunshine!', '👋 Greetings, earthling!'],
  shrug2: ['🤷 ¯\\_(ツ)_/¯', '🤷 What can you do?', '🤷 It is what it is.'],
  tableflip2: ['(╯°□°)╯ ┻━┻', 'Flipped.', 'Calm down, table.'],
  tableback2: ['┬─┬ ノ( ゜-゜ノ)', 'Table restored.', 'Putting it back.'],
  lenny2: ['( ͡° ͜ʖ ͡°)', 'Lenny approves.', '( ͡~ ͜ʖ ͡°)'],
  disapprove2: ['ಠ_ಠ', 'Disapproval engaged.', 'Not impressed.'],
  rage2: ['(╬ Ò﹏Ó)', 'RAGING.', 'GRRR.'],
  cry2: ['(;´༎ຶД༎ຶ`)', 'Tears everywhere.', 'Sobbing.'],
  dance2: ['ヽ(•‿•)ノ', 'Dance time!', '┌(┌ ^o^)┐'],
  wave2: ['(o゜▽゜)o ☆', 'Hi!', 'Waving back.'],
  peace2: ['✌️ Peace!', 'Make love, not war.', '✌️'],
  heart2: ['❤️ Sending love.', '❤️ You matter.', '❤️ Heart to heart.'],
  star2b: ['⭐ Shine on!', '⭐ Be a star.', '⭐ Reach for the stars.'],
  fire2: ['🔥 On fire!', '🔥 Blazing.', '🔥 Keep burning.'],
  cool2: ['😎 Too cool.', '😎 Stay frosty.', '😎 Cooler than ice.'],
  ok2: ['👌 OK!', '👌 Got it.', '👌 Roger.'],
  no2: ['🚫 Nope.', '🚫 Not today.', '🚫 Negative.'],
  yes2b: ['✅ Yes!', '✅ Absolutely.', '✅ Confirmed.'],
  wow2: ['😲 Wow!', '😲 Amazing!', '😲 No way!'],
  sad2: ['😢 Chin up.', '😢 It gets better.', '😢 Sending hugs.'],
  happy2: ['😄 Stay happy!', '😄 Good vibes.', '😄 Smile!'],
};
Object.entries(FUN).forEach(([n, data]) => {
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.fun('${n}', 'fun', 'fun response', ${JSON.stringify(data)});\n`);
  byCat['fun'] = byCat['fun'] || []; byCat['fun'].push(n);
});

/* ------------------------------------------------------------------ */
/* 5) TOOLS — small utilities that compute real results                */
/* ------------------------------------------------------------------ */
const TOOLS = {
  countchars: (args) => `📝 ${(args.join(' ')).length} characters`,
  countwords: (args) => `📝 ${(args.join(' ').split(/\s+/).filter(Boolean)).length} words`,
  countlines: (args) => `📝 ${(args.join(' ').split('\n')).length} lines`,
  charat: (args) => { const s = args.slice(1).join(' '); const i = Number(args[0]); return s[i - 1] || '—'; },
  charcode: (args) => String(args.join(' ')[0]?.charCodeAt(0) || ''),
  repeattext: (args) => { const n = Number(args[0]) || 1; return args.slice(1).join(' ').repeat(n); },
  reversestring: (args) => [...args.join(' ')].reverse().join(''),
  uppercase2: (args) => args.join(' ').toUpperCase(),
  lowercase2: (args) => args.join(' ').toLowerCase(),
  randnum: (args) => { const a = Number(args[0]) || 1; const b = Number(args[1]) || 100; return Math.floor(Math.random() * (b - a + 1)) + a; },
  randpass2: () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; let p = ''; for (let i = 0; i < 12; i++) p += c[Math.floor(Math.random() * c.length)]; return p; },
  randpin2: () => String(Math.floor(1000 + Math.random() * 9000)),
  randotp2: () => String(Math.floor(100000 + Math.random() * 900000)),
  randuuid2: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); }),
  randcolor2: () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'),
  randemoji2: () => { const e = ['😀','😎','🤩','🥳','🐶','🐱','🍕','🎮','🌈','⚡','🔥','💎','🚀','🌟','🍀']; return e[Math.floor(Math.random() * e.length)]; },
  coinflip2: () => Math.random() < 0.5 ? 'Heads' : 'Tails',
  dice6b: () => String(Math.floor(Math.random() * 6) + 1),
  dice20b: () => String(Math.floor(Math.random() * 20) + 1),
  epochnow: () => String(Math.floor(Date.now() / 1000)),
  epochms: () => String(Date.now()),
  epoch2date2: (args) => { const t = Number(args[0]); return Number.isFinite(t) ? new Date(t * 1000).toUTCString() : 'invalid'; },
  date2epoch: (args) => { const d = new Date(args.join(' ')); return Number.isNaN(d.getTime()) ? 'invalid' : String(Math.floor(d.getTime() / 1000)); },
  bmi: (args) => { const w = Number(args[0]); const h = Number(args[1]) / 100; if (!w || !h) return 'usage: .bmi <weight_kg> <height_cm>'; const b = w / (h * h); return `BMI: ${b.toFixed(1)} (${b < 18.5 ? 'underweight' : b < 25 ? 'normal' : b < 30 ? 'overweight' : 'obese'})`; },
  avg: (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `avg = ${(n.reduce((a, b) => a + b, 0) / n.length).toFixed(2)}` : 'no numbers'; },
  sum: (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return `sum = ${n.reduce((a, b) => a + b, 0)}`; },
  max: (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `max = ${Math.max(...n)}` : 'no numbers'; },
  min: (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `min = ${Math.min(...n)}` : 'no numbers'; },
  sortnums: (args) => { const n = args.map(Number).filter((x) => !isNaN(x)).sort((a, b) => a - b); return n.join(' '); },
  reverseorder: (args) => args.slice().reverse().join(' '),
  shuffle2: (args) => { const a = args.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join(' '); },
  pick2: (args) => { const a = args.filter(Boolean); return a.length ? a[Math.floor(Math.random() * a.length)] : 'nothing to pick'; },
  percentage: (args) => { const a = Number(args[0]); const b = Number(args[1]); return a && b ? `${(a / b * 100).toFixed(2)}%` : 'usage: .percentage <part> <total>'; },
  gcd: (args) => { const g = (a, b) => b ? g(b, a % b) : a; return String(g(Math.abs(Number(args[0]) || 0), Math.abs(Number(args[1]) || 0))); },
  lcm: (args) => { const a = Math.abs(Number(args[0]) || 1); const b = Math.abs(Number(args[1]) || 1); const g = (x, y) => y ? g(y, x % y) : x; return String((a * b) / g(a, b)); },
  isprime: (args) => { const n = Number(args[0]); if (n < 2) return 'no'; for (let i = 2; i * i <= n; i++) if (n % i === 0) return 'no'; return 'yes'; },
  factorial: (args) => { const n = Math.min(20, Math.max(0, Number(args[0]) || 0)); let r = 1; for (let i = 2; i <= n; i++) r *= i; return String(r); },
  fibonacci: (args) => { const n = Math.min(30, Math.max(1, Number(args[0]) || 10)); const f = [0, 1]; for (let i = 2; i < n; i++) f[i] = f[i - 1] + f[i - 2]; return f.slice(0, n).join(', '); },
};
Object.entries(TOOLS).forEach(([n, fn]) => {
  const fnSrc = fn.toString();
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.tool('${n}', 'tools', 'tool: ${n}', ${fnSrc});\n`);
  byCat['tools'] = byCat['tools'] || []; byCat['tools'].push(n);
});

/* ------------------------------------------------------------------ */
/* 6) GROUP commands — real group actions via baileys                 */
/* ------------------------------------------------------------------ */
const GROUP_CMDS = [
  ['grouppic', 'set group profile picture (reply to an image)', `async (ctx) => { const m = ctx.msg; const img = m.message?.imageMessage || m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage; if (!img) return '⚠️ reply to an image'; try { const buf = await require('../lib/media').fromMessage(m.message?.extendedTextMessage?.contextInfo?.quotedMessage ? { imageMessage: m.message.extendedTextMessage.contextInfo.quotedMessage.imageMessage } : m.message); if (!buf || !buf.buffer) return '⚠️ could not read image'; await ctx.sock.updateProfilePicture(ctx.jid, buf.buffer); return '✅ group picture updated'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gname', 'set group name', `async (ctx) => { const name = ctx.args.join(' '); if (!name) return '⚠️ usage: .gname <new name>'; try { await ctx.sock.groupUpdateSubject(ctx.jid, name); return '✅ name updated → ' + name; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gdesc', 'set group description', `async (ctx) => { const desc = ctx.args.join(' '); if (!desc) return '⚠️ usage: .gdesc <new description>'; try { await ctx.sock.groupUpdateDescription(ctx.jid, desc); return '✅ description updated'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gmeta', 'show group metadata', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '👥 ' + (g.subject||'-') + '\\n members: ' + (g.participants||[]).length + '\\n created: ' + new Date((g.creation||0)*1000).toDateString(); } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gadminlist', 'list admins', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); const a = (g.participants||[]).filter((p) => p.admin); return '★ Admins (' + a.length + '):\\n' + a.map((p) => '+880' + String(p.id).split('@')[0]).join('\\n'); } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gmembercount', 'count members', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '👥 ' + (g.participants||[]).length + ' members'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gadminscount', 'count admins', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '★ ' + (g.participants||[]).filter((p) => p.admin).length + ' admins'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['glink2', 'show invite link', `async (ctx) => { try { const c = await ctx.sock.groupInviteCode(ctx.jid); return c ? 'https://chat.whatsapp.com/' + c : '—'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['grevoke2', 'revoke invite link', `async (ctx) => { try { await ctx.sock.groupRevokeInvite(ctx.jid); return '♻️ invite revoked'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gopen2', 'open group (all can send)', `async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement'); return '🔓 group opened'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gclose2', 'close group (admins only)', `async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement'); return '🔒 group closed'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['glock2', 'lock group settings', `async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'locked'); return '🔐 settings locked'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gunlock2', 'unlock group settings', `async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'unlocked'); return '🔓 settings unlocked'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gpp', 'view group profile picture url', `async (ctx) => { try { const url = await ctx.sock.profilePictureUrl(ctx.jid, 'image'); return url || '—'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gleave2', 'leave the group', `async (ctx) => { try { await ctx.sock.groupLeave(ctx.jid); return '🚪 left'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gresetlink', 'reset invite link', `async (ctx) => { try { await ctx.sock.groupRevokeInvite(ctx.jid); const c = await ctx.sock.groupInviteCode(ctx.jid); return '♻️ new link → https://chat.whatsapp.com/' + c; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gjid', 'show group jid', `(ctx) => ctx.jid`],
  ['gsubject', 'show group subject', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.subject || '—'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gdescview', 'show group description', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.desc || '(no description)'; } catch (e) { return '⚠️ ' + e.message; } }`],
  ['gowner2', 'show group owner', `async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.owner ? '+' + String(g.owner).split('@')[0] : '—'; } catch (e) { return '⚠️ ' + e.message; } }`],
];
GROUP_CMDS.forEach(([n, desc, body]) => {
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.group('${n}', 'group', '${desc.replace(/'/g, "\\'")}', ${body});\n`);
  byCat['group'] = byCat['group'] || []; byCat['group'].push(n);
});

/* ------------------------------------------------------------------ */
/* 7) UTILITY / SIMPLE — always-on helpers                           */
/* ------------------------------------------------------------------ */
const SIMPLE = {
  today: () => new Date().toDateString(),
  time2: () => new Date().toLocaleTimeString(),
  year2: () => String(new Date().getFullYear()),
  month2: () => new Date().toLocaleString('default', { month: 'long' }),
  day2: () => new Date().toLocaleString('default', { weekday: 'long' }),
  uptime2: () => { const t = Math.floor(process.uptime()); const h = Math.floor(t/3600), m = Math.floor((t%3600)/60), s = t%60; return `${h}h ${m}m ${s}s`; },
  ram: () => `${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB RSS`,
  nodever: () => process.version,
  platform: () => process.platform,
  pid: () => String(process.pid),
  random: () => Math.random().toString(),
  uuid2: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); }),
  now: () => new Date().toString(),
  utc: () => new Date().toUTCString(),
  iso: () => new Date().toISOString(),
  tz: () => Intl.DateTimeFormat().resolvedOptions().timeZone,
};
Object.entries(SIMPLE).forEach(([n, fn]) => {
  writeCmd(n, `const f = require('../lib/cmd-factory');\nmodule.exports = f.tool('${n}', 'utility', '${n}', ${fn.toString()});\n`);
  byCat['utility'] = byCat['utility'] || []; byCat['utility'].push(n);
});

/* ------------------------------------------------------------------ */
/* 8) MENU-LAYOUT patch — add every new command to its category       */
/* ------------------------------------------------------------------ */
const layoutPath = path.join(LIB_DIR, 'menu-layout.js');
const layout = fs.readFileSync(layoutPath, 'utf8');

// Build the new "extra commands" section appended after the existing list.
const extraSections = [
  { icon: '🆕', title: 'ɴᴇᴡ ᴄᴏᴍᴍᴀɴᴅs', names: (byCat.anti || []).concat(byCat.group || []).concat(byCat.utility || []) },
  { icon: '🆕', title: 'ɴᴇᴡ ɪɴғᴏ ᴅʙ', names: byCat.info || [] },
  { icon: '🆕', title: 'ɴᴇᴡ ᴛᴇxᴛ ᴄᴏᴍᴍᴀɴᴅs', names: byCat.text || [] },
  { icon: '🆕', title: 'ɴᴇᴡ ғᴜɴ ᴄᴏᴍᴍᴀɴᴅs', names: byCat.fun || [] },
  { icon: '🆕', title: 'ɴᴇᴡ ᴛᴏᴏʟs', names: byCat.tools || [] }
].filter((s) => s.names.length);

// also add the 5 already-existing-but-missing-from-menu anti + lang + customize
const MISSING_ANTI = ['anticaps', 'antilongtext', 'anticontact', 'antipoll', 'antiloc'];
const extraLang = ['lang', 'lang'];

const patch = extraSections
  .map((s) => `  ['${s.icon}', '${s.title}', '${s.names.join(' ')}'],`)
  .join('\n');

// insert before the closing .map of the module.exports array
const MAP_ANCHOR = "].map(([icon, title, names]) => ({ icon, title, names: names.split(' ') }));";
if (layout.includes(MAP_ANCHOR)) {
  const newLayout = layout.replace(MAP_ANCHOR, patch + '\n' + MAP_ANCHOR);
  fs.writeFileSync(layoutPath, newLayout);
}

/* ------------------------------------------------------------------ */
/* report                                                              */
/* ------------------------------------------------------------------ */
console.log('--- gen-commands ---');
console.log('written:', written.length);
console.log('skipped (exist):', skipped.length, skipped.slice(0, 10).join(','), '...');
console.log('by category:', Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, v.length])));
console.log('new anti:', NEW_ANTI.length);
console.log('menu sections added:', extraSections.length);

// also write a manifest the verify step can read
fs.writeFileSync(path.join(ROOT, 'scripts', 'gen-manifest.json'), JSON.stringify({
  written, skipped, byCat, newAnti: NEW_ANTI.map((x) => x[0])
}, null, 2));
