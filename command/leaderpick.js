const {D,pick}=require('../lib/fun-data3');
module.exports={name:'leaderpick',category:'info',description:'random leader',run:async(ctx)=>ctx.reply(pick(D.leader))};
