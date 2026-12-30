const {D,pick}=require('../lib/fun-data');
module.exports={name:'excuse',category:'fun',description:'random excuse',run:async(ctx)=>ctx.reply(pick(D.excuses))};
