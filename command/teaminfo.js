const {D,pick}=require('../lib/fun-data2');
module.exports={name:'teaminfo',category:'info',description:'random team',run:async(ctx)=>ctx.reply(pick(D.team))};
