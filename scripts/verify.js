// Verify every command + lib file: syntax check + loadCommands require test.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const CMD_DIR = path.join(ROOT, 'command');
const LIB_DIR = path.join(ROOT, 'lib');

const files = [];
for (const d of [CMD_DIR, LIB_DIR]) {
  for (const f of fs.readdirSync(d)) {
    if (f.endsWith('.js')) files.push(path.join(d, f));
  }
}
// also scrape subdir
const scrape = path.join(LIB_DIR, 'scrape');
if (fs.existsSync(scrape)) for (const f of fs.readdirSync(scrape)) if (f.endsWith('.js')) files.push(path.join(scrape, f));

let errors = 0;
const errs = [];
for (const f of files) {
  try { execSync(`node --check "${f}"`, { stdio: 'pipe' }); }
  catch (e) { errors++; errs.push(path.relative(ROOT, f) + ': ' + (e.stderr || e.stdout || e.message).toString().split('\n')[0]); }
}
console.log('syntax check:', files.length, 'files,', errors, 'errors');
if (errs.length) { console.log('--- ERRORS ---'); errs.slice(0, 40).forEach((e) => console.log(e)); }

// require test for the loader + anti + factory + i18n + design
process.chdir(ROOT);
try {
  const { loadCommands, all } = require(path.join(LIB_DIR, 'loader'));
  loadCommands();
  console.log('loadCommands OK ->', all().length, 'commands');
} catch (e) { console.log('loadCommands FAIL:', e.message); errors++; }

try { const anti = require(path.join(LIB_DIR, 'anti')); console.log('anti OK -> FEATURES:', Object.keys(anti.FEATURES).length); }
catch (e) { console.log('anti FAIL:', e.message); errors++; }

try { require(path.join(LIB_DIR, 'cmd-factory')); console.log('cmd-factory OK'); }
catch (e) { console.log('cmd-factory FAIL:', e.message); errors++; }

try { require(path.join(LIB_DIR, 'design')); console.log('design OK'); }
catch (e) { console.log('design FAIL:', e.message); errors++; }

try { require(path.join(LIB_DIR, 'telegram')); console.log('telegram OK'); }
catch (e) { console.log('telegram FAIL:', e.message); errors++; }

try { require(path.join(LIB_DIR, 'menu-layout')); console.log('menu-layout OK'); }
catch (e) { console.log('menu-layout FAIL:', e.message); errors++; }

process.exit(errors ? 1 : 0);
