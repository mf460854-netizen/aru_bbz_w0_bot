const {D,pick}=require('../lib/fun-data');
module.exports={name:'proverb',category:'fun',description:'proverb',run:async(ctx)=>ctx.reply(pick(D.proverbs))};
