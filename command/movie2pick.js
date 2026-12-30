const {D,pick}=require('../lib/fun-data3');
module.exports={name:'movie2pick',category:'info',description:'random movie2',run:async(ctx)=>ctx.reply(pick(D.movie2))};
