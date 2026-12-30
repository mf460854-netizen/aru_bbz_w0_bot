const config=require('../config');const {num}=require('../lib/util');
module.exports={name:'support',category:'info',description:'support',run:async(ctx)=>{ctx.reply('💌 Support: '+(config.telegram.channelLink||'not set'))}};
