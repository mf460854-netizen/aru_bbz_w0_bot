const {D,pick}=require('../lib/fun-data2');
module.exports={name:'catinfo',category:'info',description:'random cat',run:async(ctx)=>ctx.reply(pick(D.cat))};
