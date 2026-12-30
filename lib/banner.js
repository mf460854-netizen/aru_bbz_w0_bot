// The Kakashi X MD banner as a data: URI (the web view cannot load files or links, so the picture travels inside the page).
const fs = require('fs');
const path = require('path');
let uri = null;
const get = () => {
  if (uri !== null) return uri;
  try { uri = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, '..', 'assets', 'kakashi-banner.jpg')).toString('base64'); } catch (_) { uri = ''; }
  return uri;
};
module.exports = { get };
