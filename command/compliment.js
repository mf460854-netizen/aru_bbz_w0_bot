const {D,pick}=require('../lib/fun-data');
module.exports={name:'compliment',category:'fun',description:'compliment',run:async(ctx)=>ctx.reply(pick(D.compliments))};
