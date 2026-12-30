const {D,pick}=require('../lib/fun-data3');
module.exports={name:'flagpick',category:'info',description:'random flag',run:async(ctx)=>ctx.reply(pick(D.flag))};
