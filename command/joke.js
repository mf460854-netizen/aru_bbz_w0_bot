const {D,pick}=require('../lib/fun-data');
module.exports={name:'joke',category:'fun',description:'joke',run:async(ctx)=>ctx.reply(pick(D.jokes))};
