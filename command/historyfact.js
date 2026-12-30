const {D,pick}=require('../lib/fun-data');
module.exports={name:'historyfact',category:'fun',description:'history fact',run:async(ctx)=>ctx.reply(pick(D.historyfacts))};
