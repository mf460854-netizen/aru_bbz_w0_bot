const {D,pick}=require('../lib/fun-data');
module.exports={name:'shakespeare',category:'fun',description:'shakespeare quote',run:async(ctx)=>ctx.reply(pick(D.shakespeare))};
