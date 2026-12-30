const {D,pick}=require('../lib/fun-data2');
module.exports={name:'movieinfo',category:'info',description:'random movie',run:async(ctx)=>ctx.reply(pick(D.movie))};
