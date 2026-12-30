const {D,pick}=require('../lib/fun-data2');
module.exports={name:'inventioninfo',category:'info',description:'random invention',run:async(ctx)=>ctx.reply(pick(D.invention))};
