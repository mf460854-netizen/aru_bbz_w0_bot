const {D,pick}=require('../lib/fun-data3');
module.exports={name:'currency2pick',category:'info',description:'random currency2',run:async(ctx)=>ctx.reply(pick(D.currency2))};
