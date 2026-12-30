const {D,pick}=require('../lib/fun-data3');
module.exports={name:'drink2pick',category:'info',description:'random drink2',run:async(ctx)=>ctx.reply(pick(D.drink2))};
