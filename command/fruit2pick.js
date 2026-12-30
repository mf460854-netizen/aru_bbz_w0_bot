const {D,pick}=require('../lib/fun-data3');
module.exports={name:'fruit2pick',category:'info',description:'random fruit2',run:async(ctx)=>ctx.reply(pick(D.fruit2))};
