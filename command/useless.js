const {D,pick}=require('../lib/fun-data');
module.exports={name:'useless',category:'fun',description:'useless fact',run:async(ctx)=>ctx.reply(pick(D.useless))};
