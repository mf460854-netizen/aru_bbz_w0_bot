const {D,pick}=require('../lib/fun-data3');
module.exports={name:'bird2pick',category:'info',description:'random bird2',run:async(ctx)=>ctx.reply(pick(D.bird2))};
