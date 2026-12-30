const {D,pick}=require('../lib/fun-data');
module.exports={name:'techfact',category:'fun',description:'tech fact',run:async(ctx)=>ctx.reply(pick(D.techfacts))};
