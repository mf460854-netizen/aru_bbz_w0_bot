const {D,pick}=require('../lib/fun-data');
module.exports={name:'islamicquote',category:'islamic',description:'islamic quote',run:async(ctx)=>ctx.reply(pick(D.islamicquotes))};
