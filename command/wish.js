const {D,pick}=require('../lib/fun-data');
module.exports={name:'wish',category:'fun',description:'a wish',run:async(ctx)=>ctx.reply(pick(D.wishes))};
