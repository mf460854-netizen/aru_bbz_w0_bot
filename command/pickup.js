const {D,pick}=require('../lib/fun-data');
module.exports={name:'pickup',category:'fun',description:'pickup line',run:async(ctx)=>ctx.reply(pick(D.picklines))};
