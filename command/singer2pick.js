const {D,pick}=require('../lib/fun-data3');
module.exports={name:'singer2pick',category:'info',description:'random singer2',run:async(ctx)=>ctx.reply(pick(D.singer2))};
