const {D,pick}=require('../lib/fun-data3');
module.exports={name:'band2pick',category:'info',description:'random band2',run:async(ctx)=>ctx.reply(pick(D.band2))};
