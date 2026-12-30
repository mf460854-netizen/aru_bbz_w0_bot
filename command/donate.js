const config=require('../config');
module.exports={name:'donate',category:'info',description:'donate',run:async(ctx)=>{ctx.reply('💝 Support: '+(config.telegram.channelLink||'ask owner'))}};
