const {D,pick}=require('../lib/fun-data');
module.exports={name:'trivia',category:'fun',description:'trivia',run:async(ctx)=>ctx.reply(pick(D.trivia))};
