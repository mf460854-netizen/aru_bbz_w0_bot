const {D,pick}=require('../lib/fun-data');
module.exports={name:'advice',category:'fun',description:'advice',run:async(ctx)=>ctx.reply(pick(D.advice))};
