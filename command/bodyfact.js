const {D,pick}=require('../lib/fun-data');
module.exports={name:'bodyfact',category:'fun',description:'body fact',run:async(ctx)=>ctx.reply(pick(D.bodyfacts))};
