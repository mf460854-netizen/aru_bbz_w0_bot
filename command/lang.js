// .lang — language picker. Shows a bangla / english button row under the message.
// Tap a button -> fires `.lang bn` / `.lang en` -> sets this session's language.
// In bn mode EVERY bot message (warn / kick / delete / menu / ping A-Z) is Bangla
// and every Bangla line is wrapped in *...* (WhatsApp bold).
const config = require('../config');
const buttons = require('../lib/buttons');
const custom = require('../lib/custom');
const { sc } = require('../lib/util');
const { bBold } = require('../lib/design');
const perm = require('../lib/perm');

const LABEL = { bn: '🇧🇩 বাংলা', en: '🇬🇧 English', hn: '🇮🇳 हिन्दी' };

module.exports = {
  name: 'lang',
  category: 'system',
  description: 'change language (bangla / english)',
  run: async (ctx) => {
    if (!perm.master(ctx)) return; // the language is shared by ALL bots — only the master owner changes it
    const { sock, jid, send, sender, sessionId, args } = ctx;
    const cur = custom.lang(sessionId);
    const pick = (args[0] || '').toLowerCase();

    // direct set: .lang bn / .lang en / .lang hn
    if (['bn', 'en', 'hn'].includes(pick)) {
      custom.setLang(sessionId, pick);
      const lines =
        pick === 'bn'
          ? ['✅ ভাষা সেট করা হয়েছে: বাংলা', '✦ এখন থেকে সব মেসেজ বাংলায় হবে।']
          : pick === 'hn'
            ? ['✅ भाषा: हिन्दी', '✦ अब सभी संदेश हिन्दी में होंगे।']
            : ['✅ Language set: English', '✦ All messages will be in English now.'];
      const text = pick === 'bn' ? bBold(lines.join('\n')) : lines.join('\n');
      return send({ text });
    }

    // picker: two buttons side by side (Bangla | English)
    const footer = sc('tap a language');
    const caption =
      cur === 'bn'
        ? bBold(['🌐 ভাষা বেছে নিন', '', `✦ বর্তমান ➜ ${LABEL[cur]}`].join('\n'))
        : ['🌐 ' + sc('select your language'), '', `✦ ${sc('current')} ➜ ${LABEL[cur] || 'English'}`].join('\n');

    try {
      return await buttons.send(sock, jid, {
        caption,
        footer,
        buttons: [
          { text: '🇧🇩 বাংলা', id: `${config.prefix}lang bn` },
          { text: '🇬🇧 English', id: `${config.prefix}lang en` }
        ],
        contextInfo: { mentionedJid: [sender] }
      });
    } catch (error) {
      console.error('[lang buttons]', error.message);
      // fallback: plain text + usage
      return send({ text: caption + '\n\n' + sc('usage') + `: ${config.prefix}lang bn | en | hn` });
    }
  }
};
