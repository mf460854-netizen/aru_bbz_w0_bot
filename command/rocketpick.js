const {D,pick}=require('../lib/fun-data3');
module.exports={name:'rocketpick',category:'info',description:'random rocket',run:async(ctx)=>ctx.reply(pick(D.rocket))};
