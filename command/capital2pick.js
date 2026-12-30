const {D,pick}=require('../lib/fun-data3');
module.exports={name:'capital2pick',category:'info',description:'random capital2',run:async(ctx)=>ctx.reply(pick(D.capital2))};
