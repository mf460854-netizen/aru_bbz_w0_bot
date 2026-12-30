const {D,pick}=require('../lib/fun-data');
module.exports={name:'motivational',category:'fun',description:'motivational quote',run:async(ctx)=>ctx.reply(pick(D.motivational))};
