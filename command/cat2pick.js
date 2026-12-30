const {D,pick}=require('../lib/fun-data3');
module.exports={name:'cat2pick',category:'info',description:'random cat2',run:async(ctx)=>ctx.reply(pick(D.cat2))};
