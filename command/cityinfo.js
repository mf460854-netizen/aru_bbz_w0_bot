const {D,pick}=require('../lib/fun-data2');
module.exports={name:'cityinfo',category:'info',description:'random city',run:async(ctx)=>ctx.reply(pick(D.city))};
