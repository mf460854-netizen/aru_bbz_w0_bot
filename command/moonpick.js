const {D,pick}=require('../lib/fun-data3');
module.exports={name:'moonpick',category:'info',description:'random moon',run:async(ctx)=>ctx.reply(pick(D.moon))};
