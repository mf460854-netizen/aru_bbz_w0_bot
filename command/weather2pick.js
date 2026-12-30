const {D,pick}=require('../lib/fun-data3');
module.exports={name:'weather2pick',category:'info',description:'random weather2',run:async(ctx)=>ctx.reply(pick(D.weather2))};
