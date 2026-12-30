const {D,pick}=require('../lib/fun-data2');
module.exports={name:'consoleinfo',category:'info',description:'random console',run:async(ctx)=>ctx.reply(pick(D.console))};
