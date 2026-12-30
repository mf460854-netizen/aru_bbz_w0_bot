const {D,pick}=require('../lib/fun-data3');
module.exports={name:'olympicpick',category:'info',description:'random olympic',run:async(ctx)=>ctx.reply(pick(D.olympic))};
