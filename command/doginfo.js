const {D,pick}=require('../lib/fun-data2');
module.exports={name:'doginfo',category:'info',description:'random dog',run:async(ctx)=>ctx.reply(pick(D.dog))};
