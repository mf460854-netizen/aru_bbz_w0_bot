const {D,pick}=require('../lib/fun-data2');
module.exports={name:'companyinfo',category:'info',description:'random company',run:async(ctx)=>ctx.reply(pick(D.company))};
