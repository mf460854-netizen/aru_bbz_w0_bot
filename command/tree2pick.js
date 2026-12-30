const {D,pick}=require('../lib/fun-data3');
module.exports={name:'tree2pick',category:'info',description:'random tree2',run:async(ctx)=>ctx.reply(pick(D.tree2))};
