const {D,pick}=require('../lib/fun-data2');
module.exports={name:'cartooninfo',category:'info',description:'random cartoon',run:async(ctx)=>ctx.reply(pick(D.cartoon))};
