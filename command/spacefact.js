const {D,pick}=require('../lib/fun-data');
module.exports={name:'spacefact',category:'fun',description:'space fact',run:async(ctx)=>ctx.reply(pick(D.spacefacts))};
