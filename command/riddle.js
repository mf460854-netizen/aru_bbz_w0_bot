const {D,pick}=require('../lib/fun-data');
module.exports={name:'riddle',category:'fun',description:'riddle',run:async(ctx)=>ctx.reply(pick(D.riddles))};
