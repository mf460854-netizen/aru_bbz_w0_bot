const {D,pick}=require('../lib/fun-data');
module.exports={name:'sciencefact',category:'fun',description:'science fact',run:async(ctx)=>ctx.reply(pick(D.sciencefacts))};
