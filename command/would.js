const {D,pick}=require('../lib/fun-data');
module.exports={name:'would',category:'fun',description:'would you rather',run:async(ctx)=>ctx.reply(pick(D.would))};
