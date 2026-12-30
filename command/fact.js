const {D,pick}=require('../lib/fun-data');
module.exports={name:'fact',category:'fun',description:'random fun fact',run:async(ctx)=>ctx.reply(pick(D.facts))};
