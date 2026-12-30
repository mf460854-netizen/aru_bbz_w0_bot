const {D,pick}=require('../lib/fun-data2');
module.exports={name:'currencyinfo',category:'info',description:'random currency',run:async(ctx)=>ctx.reply(pick(D.currency))};
