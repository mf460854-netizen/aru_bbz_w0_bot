const {D,pick}=require('../lib/fun-data');
module.exports={name:'dadjoke',category:'fun',description:'dad joke',run:async(ctx)=>ctx.reply(pick(D.dadjokes))};
