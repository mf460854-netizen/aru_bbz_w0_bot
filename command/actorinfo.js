const {D,pick}=require('../lib/fun-data2');
module.exports={name:'actorinfo',category:'info',description:'random actor',run:async(ctx)=>ctx.reply(pick(D.actor))};
