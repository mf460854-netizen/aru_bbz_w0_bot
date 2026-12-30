const {D,pick}=require('../lib/fun-data2');
module.exports={name:'emojiinfo',category:'info',description:'random emoji',run:async(ctx)=>ctx.reply(pick(D.emoji))};
