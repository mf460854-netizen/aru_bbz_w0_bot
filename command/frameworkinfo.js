const {D,pick}=require('../lib/fun-data2');
module.exports={name:'frameworkinfo',category:'info',description:'random framework',run:async(ctx)=>ctx.reply(pick(D.framework))};
