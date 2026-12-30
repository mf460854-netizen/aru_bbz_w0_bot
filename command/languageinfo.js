const {D,pick}=require('../lib/fun-data2');
module.exports={name:'languageinfo',category:'info',description:'random language',run:async(ctx)=>ctx.reply(pick(D.language))};
