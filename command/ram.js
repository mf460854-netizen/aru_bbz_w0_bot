const f = require('../lib/cmd-factory');
module.exports = f.tool('ram', 'utility', 'ram', () => `${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB RSS`);
