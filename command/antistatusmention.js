const { makeAnti } = require('../lib/anti');

// .antistatusmention on | off | warn | kick | set | setwarn | setkick
// Someone mentions the group in their status -> the status-mention notice that shows up
// in the group is deleted, then the member gets the action chosen here (delete / warn / kick).
module.exports = makeAnti('antistatusmention');
