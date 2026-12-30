const {D,pick}=require('../lib/fun-data2');
module.exports={name:'riverinfo',category:'info',description:'random river',run:async(ctx)=>ctx.reply(pick(D.river))};
