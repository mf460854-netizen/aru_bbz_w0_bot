const {D,pick}=require('../lib/fun-data3');
module.exports={name:'ceopick',category:'info',description:'random ceo',run:async(ctx)=>ctx.reply(pick(D.ceo))};
