const {D,pick}=require('../lib/fun-data3');
module.exports={name:'gempick',category:'info',description:'random gem',run:async(ctx)=>ctx.reply(pick(D.gem))};
