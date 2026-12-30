const {D,pick}=require('../lib/fun-data3');
module.exports={name:'albumpick',category:'info',description:'random album',run:async(ctx)=>ctx.reply(pick(D.album))};
