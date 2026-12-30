const {D,pick}=require('../lib/fun-data');
module.exports={name:'greeting',category:'fun',description:'a greeting',run:async(ctx)=>ctx.reply(pick(D.greetings))};
