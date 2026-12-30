const {D,pick}=require('../lib/fun-data');
module.exports={name:'truth',category:'fun',description:'truth question',run:async(ctx)=>ctx.reply(pick(D.truths))};
