const {D,pick}=require('../lib/fun-data3');
module.exports={name:'satellitepick',category:'info',description:'random satellite',run:async(ctx)=>ctx.reply(pick(D.satellite))};
