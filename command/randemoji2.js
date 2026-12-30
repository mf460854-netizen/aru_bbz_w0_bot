const f = require('../lib/cmd-factory');
module.exports = f.tool('randemoji2', 'tools', 'tool: randemoji2', () => { const e = ['😀','😎','🤩','🥳','🐶','🐱','🍕','🎮','🌈','⚡','🔥','💎','🚀','🌟','🍀']; return e[Math.floor(Math.random() * e.length)]; });
