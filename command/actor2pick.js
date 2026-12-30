const {D,pick}=require('../lib/fun-data3');
module.exports={name:'actor2pick',category:'info',description:'random actor2',run:async(ctx)=>ctx.reply(pick(D.actor2))};
