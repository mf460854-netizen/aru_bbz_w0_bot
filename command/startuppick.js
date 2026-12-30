const {D,pick}=require('../lib/fun-data3');
module.exports={name:'startuppick',category:'info',description:'random startup',run:async(ctx)=>ctx.reply(pick(D.startup))};
