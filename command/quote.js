const {D,pick}=require('../lib/fun-data');
module.exports={name:'quote',category:'fun',description:'inspiring quote',run:async(ctx)=>ctx.reply(pick(D.quotes))};
