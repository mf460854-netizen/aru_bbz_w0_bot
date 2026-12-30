const config=require('../config');const {num}=require('../lib/util');
module.exports={name:'chatinfo',category:'info',description:'chatinfo',run:async(ctx)=>{ctx.reply('💬 JID: '+ctx.jid+(ctx.isGroup?'\n👥 Group':'\n📩 Private'))}};
