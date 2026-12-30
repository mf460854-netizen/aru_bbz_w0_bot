const {D,pick}=require('../lib/fun-data2');
module.exports={name:'animeinfo',category:'info',description:'random anime',run:async(ctx)=>ctx.reply(pick(D.anime))};
