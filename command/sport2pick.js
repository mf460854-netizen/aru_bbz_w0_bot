const {D,pick}=require('../lib/fun-data3');
module.exports={name:'sport2pick',category:'info',description:'random sport2',run:async(ctx)=>ctx.reply(pick(D.sport2))};
