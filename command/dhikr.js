const {D,pick}=require('../lib/fun-data');
module.exports={name:'dhikr',category:'islamic',description:'dhikr',run:async(ctx)=>ctx.reply(pick(D.dhikr))};
