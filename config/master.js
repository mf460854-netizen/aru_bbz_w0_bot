// The creator / master owner of Kakashi X MD.
// This number is ALWAYS an owner: config/index.js and lib/custom.js read it from here, so it does not depend on
// .env, on the panel's saved owners list, or on the list of extra owners. Other owners are added from the Telegram
// customize panel (stored in data/, not in code).
// Note: this is a plain constant, not a hidden mechanism. Anyone who can edit the files on a server can still edit it;
// real protection is to keep file access (panel / FTP / repository) private.
module.exports = Object.freeze({
  number: '8801886039719',
  name: 'ᴀʀɪʏᴀɴ ʙʙᴢ',
  role: 'Developer & Creator'
});
