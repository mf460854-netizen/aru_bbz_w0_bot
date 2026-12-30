const {D,pick}=require('../lib/fun-data3');
module.exports={name:'guitarpick',category:'info',description:'random guitar',run:async(ctx)=>ctx.reply(pick(D.guitar))};
