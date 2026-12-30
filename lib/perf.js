// Small speed-ups that cost nothing: keep-alive connections (no new TLS handshake per API call) and IPv4-first DNS
// (many hosting panels have broken IPv6 which makes every request wait for a timeout before falling back).
const http = require('http');
const https = require('https');
try { require('dns').setDefaultResultOrder('ipv4first'); } catch (_) {}
const opts = { keepAlive: true, keepAliveMsecs: 15000, maxSockets: 64, maxFreeSockets: 16, timeout: 60000 };
http.globalAgent = new http.Agent(opts);
https.globalAgent = new https.Agent(opts);
module.exports = {};
