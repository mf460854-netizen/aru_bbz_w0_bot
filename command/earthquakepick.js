const {D,pick}=require('../lib/fun-data3');
module.exports={name:'earthquakepick',category:'info',description:'random earthquake',run:async(ctx)=>ctx.reply(pick(D.earthquake))};
