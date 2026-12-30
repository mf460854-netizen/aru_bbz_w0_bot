const {D,pick}=require('../lib/fun-data3');
module.exports={name:'flower2pick',category:'info',description:'random flower2',run:async(ctx)=>ctx.reply(pick(D.flower2))};
