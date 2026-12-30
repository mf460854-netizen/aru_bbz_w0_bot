const config=require('../config');const {num}=require('../lib/util');
module.exports={name:'userinfo',category:'info',description:'userinfo',run:async(ctx)=>{ctx.reply('👤 '+num(ctx.sender)+'\n🆔 '+ctx.jid)}};
