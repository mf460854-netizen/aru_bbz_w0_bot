const {D,pick}=require('../lib/fun-data');
module.exports={name:'lovequote',category:'fun',description:'love quote',run:async(ctx)=>ctx.reply(pick(D.love))};
