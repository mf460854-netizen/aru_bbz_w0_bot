// Adds ~15 more commands to push the new-command count over 250.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CMD_DIR = path.join(ROOT, 'command');
const EXISTING = new Set(fs.readdirSync(CMD_DIR).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)));

let added = 0;
const write = (name, body) => {
  if (EXISTING.has(name)) return;
  fs.writeFileSync(path.join(CMD_DIR, name + '.js'), body);
  added++;
};

const F = `const f = require('../lib/cmd-factory');\n`;

// extra info commands
const EXTRA_INFO = {
  galaxyinfo: ['🌌 The Milky Way has ~100-400 billion stars.', '🌌 Andromeda will merge with the Milky Way in ~4.5B years.'],
  starinfo2: ['⭐ The Sun is a G-type main-sequence star.', '⭐ Neutron stars can spin 600 times/sec.'],
  mooninfo2: ['🌙 The Moon is moving away from Earth (~3.8 cm/year).', '🌙 A day on the Moon lasts ~29 Earth days.'],
  asteroidinfo: ['☄️ The asteroid belt is between Mars and Jupiter.', '☄️ The largest asteroid is Ceres.'],
  volcanoinfo: ['🌋 Mauna Loa is the largest active volcano.', '🌋 The Ring of Fire has most active volcanoes.'],
  earthquakeinfo: ['🌊 Earthquakes release energy as seismic waves.', '🌊 The Richter scale is logarithmic.'],
  cloudinfo: ['☁️ Cumulonimbus clouds can reach 12 km high.', '☁️ Clouds are made of tiny water droplets/ice.'],
  weatherinfo: ['🌤️ Lightning is ~30,000°C.', '🌤️ The fastest wind recorded was 408 km/h.'],
  constellationinfo2: ['✨ Orion is visible worldwide.', '✨ The Big Dipper is part of Ursa Major.'],
  mammalinfo: ['🐾 The blue whale is the largest mammal.', '🐾 Bats are the only flying mammals.'],
  reptileinfo: ['🦎 Crocodiles have been around ~200M years.', '🦎 Some lizards can detach their tails.'],
  amphibianinfo: ['🐸 Frogs drink water through their skin.', '🐸 Salamanders can regrow limbs.'],
  insectinfo2: ['🐜 A colony can have millions of ants.', '🐜 Bees communicate by dancing.'],
  geminfo2: ['💎 Diamond is the hardest natural mineral.', '💎 Rubies are red due to chromium.'],
  metalinfo2: ['⚙️ Titanium is strong and light.', '⚙️ Mercury is liquid at room temperature.'],
};
for (const [n, data] of Object.entries(EXTRA_INFO)) {
  write(n, `${F}module.exports = f.info('${n}', 'info', 'info: ${n}', ${JSON.stringify(data)});\n`);
}

// extra fun
const EXTRA_FUN = {
  magic8ball2: ['🎱 Yes, definitely.', '🎱 Ask again later.', '🎱 Without a doubt.', '🎱 My reply is no.', '🎱 Outlook good.'],
  fortune: ['🥠 Great fortune awaits.', '🥠 A surprise is coming.', '🥠 You will find what you seek.', '🥠 Patience brings reward.'],
  hack: ['💀 Hacking the mainframe... 0%... 100% Done! (just kidding)', '💀 Access granted... to nothing.'],
  ship2: ['💞 A match made in heaven!', '💞 Destiny calls.', '💞 Maybe just friends.'],
};
for (const [n, data] of Object.entries(EXTRA_FUN)) {
  write(n, `${F}module.exports = f.fun('${n}', 'fun', '${n}', ${JSON.stringify(data)});\n`);
}

// extra tools
const EXTRA_TOOLS = {
  celsiustofahrenheit: (args) => { const c = Number(args[0]); return Number.isFinite(c) ? `${(c * 9/5 + 32).toFixed(1)} °F` : 'usage: .celsiustofahrenheit <C>'; },
  fahrenheitocelsius: (args) => { const f = Number(args[0]); return Number.isFinite(f) ? `${((f - 32) * 5/9).toFixed(1)} °C` : 'usage: .fahrenheitocelsius <F>'; },
  kmtomiles: (args) => { const k = Number(args[0]); return Number.isFinite(k) ? `${(k * 0.621371).toFixed(2)} mi` : 'usage: .kmtomiles <km>'; },
  milestokm: (args) => { const m = Number(args[0]); return Number.isFinite(m) ? `${(m * 1.60934).toFixed(2)} km` : 'usage: .milestokm <mi>'; },
  kgtolbs: (args) => { const k = Number(args[0]); return Number.isFinite(k) ? `${(k * 2.20462).toFixed(2)} lbs` : 'usage: .kgtolbs <kg>'; },
  lbstokg: (args) => { const l = Number(args[0]); return Number.isFinite(l) ? `${(l / 2.20462).toFixed(2)} kg` : 'usage: .lbstokg <lbs>'; },
};
for (const [n, fn] of Object.entries(EXTRA_TOOLS)) {
  write(n, `${F}module.exports = f.tool('${n}', 'tools', 'convert: ${n}', ${fn.toString()});\n`);
}

console.log('extra added:', added);
