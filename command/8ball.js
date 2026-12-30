const {D,pick}=require('../lib/fun-data');
module.exports={name:'8ball',category:'fun',description:'magic 8 ball',run:async(ctx)=>ctx.reply(pick(D.eightball))};
