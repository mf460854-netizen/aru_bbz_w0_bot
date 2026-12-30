const {D,pick}=require('../lib/fun-data3');
module.exports={name:'fish2pick',category:'info',description:'random fish2',run:async(ctx)=>ctx.reply(pick(D.fish2))};
