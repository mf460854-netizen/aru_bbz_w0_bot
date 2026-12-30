const {D,pick}=require('../lib/fun-data2');
module.exports={name:'phoneinfo',category:'info',description:'random phone',run:async(ctx)=>ctx.reply(pick(D.phone))};
