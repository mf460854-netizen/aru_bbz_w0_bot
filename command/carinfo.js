const {D,pick}=require('../lib/fun-data2');
module.exports={name:'carinfo',category:'info',description:'random car',run:async(ctx)=>ctx.reply(pick(D.car))};
