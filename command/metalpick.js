const {D,pick}=require('../lib/fun-data3');
module.exports={name:'metalpick',category:'info',description:'random metal',run:async(ctx)=>ctx.reply(pick(D.metal))};
