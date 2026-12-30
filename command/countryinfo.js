const {D,pick}=require('../lib/fun-data2');
module.exports={name:'countryinfo',category:'info',description:'random country',run:async(ctx)=>ctx.reply(pick(D.country))};
