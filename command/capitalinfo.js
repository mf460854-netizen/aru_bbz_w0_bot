const {D,pick}=require('../lib/fun-data2');
module.exports={name:'capitalinfo',category:'info',description:'random capital',run:async(ctx)=>ctx.reply(pick(D.capital))};
