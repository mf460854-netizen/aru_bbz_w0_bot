const {D,pick}=require('../lib/fun-data3');
module.exports={name:'volcanopick',category:'info',description:'random volcano',run:async(ctx)=>ctx.reply(pick(D.volcano))};
