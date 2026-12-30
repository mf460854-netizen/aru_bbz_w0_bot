const {D,pick}=require('../lib/fun-data3');
module.exports={name:'bikepick',category:'info',description:'random bike',run:async(ctx)=>ctx.reply(pick(D.bike))};
