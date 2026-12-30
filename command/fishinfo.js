const {D,pick}=require('../lib/fun-data2');
module.exports={name:'fishinfo',category:'info',description:'random fish',run:async(ctx)=>ctx.reply(pick(D.fish))};
