const {D,pick}=require('../lib/fun-data2');
module.exports={name:'laptopinfo',category:'info',description:'random laptop',run:async(ctx)=>ctx.reply(pick(D.laptop))};
