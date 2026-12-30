const {D,pick}=require('../lib/fun-data2');
module.exports={name:'brandinfo',category:'info',description:'random brand',run:async(ctx)=>ctx.reply(pick(D.brand))};
