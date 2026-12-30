// i18n — Bengali / English / Hindi. Used by the Telegram customize panel and
// the WhatsApp menu header. t(lang, key, vars) replaces {{x}} placeholders.
const LANGS = ['bn', 'en', 'hn'];
const DEFAULT = 'en';

const T = {
  // --- start / welcome ---
  welcome: {
    bn: '🦋 হ্যালো {{name}}!\n\n✨ {{bot}}-এ স্বাগতম\n\nএকটি অপশন বেছে নিন 👇',
    en: '🦋 Hey {{name}}!\n\n✨ Welcome to {{bot}}\n\nChoose an option 👇',
    hn: '🦋 नमस्ते {{name}}!\n\n✨ {{bot}} में आपका स्वागत है\n\nएक विकल्प चुनें 👇'
  },
  // --- buttons ---
  btn_connect: { bn: '🔗 কানেক্ট অ্যাকাউন্ট', en: '🔗 Connect Account', hn: '🔗 अकाउंट कनेक्ट करें' },
  btn_customize: { bn: '🎨 কাস্টমাইজ', en: '🎨 Customize', hn: '🎨 कस्टमाइज़' },
  btn_lang: { bn: '🌐 ভাষা', en: '🌐 Language', hn: '🌐 भाषा' },
  btn_help: { bn: '📖 হেল্প', en: '📖 Help', hn: '📖 मदद' },
  btn_panel: { bn: '🛰️ প্যানেল', en: '🛰️ Panel', hn: '🛰️ पैनल' },
  btn_disconnect: { bn: '🔌 ডিসকানেক্ট', en: '🔌 Disconnect', hn: '🔌 डिस्कनेक्ट' },
  btn_logout: { bn: '🗑️ লগআউট', en: '🗑️ Logout', hn: '🗑️ लॉगआउट' },
  btn_back: { bn: '↩️ পেছনে', en: '↩️ Back', hn: '↩️ वापस' },
  btn_done: { bn: '✅ সম্পন্ন', en: '✅ Done', hn: '✅ हो गया' },
  // --- language ---
  lang_select: { bn: '🌐 আপনার ভাষা বেছে নিন', en: '🌐 Select your language', hn: '🌐 अपनी भाषा चुनें' },
  lang_set: { bn: '✅ ভাষা: বাংলা', en: '✅ Language: English', hn: '✅ भाषा: हिन्दी' },
  // --- connect / OTP ---
  connect_prompt: { bn: '📱 আপনার WhatsApp নাম্বার পাঠান\nউদাহরণ: 8801XXXXXXXXX', en: '📱 Send your WhatsApp number\nExample: 8801XXXXXXXXX', hn: '📱 अपना WhatsApp नंबर भेजें\nउदाहरण: 8801XXXXXXXXX' },
  connect_checking: { bn: '🔍 যাচাই করা হচ্ছে...', en: '🔍 Checking...', hn: '🔍 जाँच हो रही है...' },
  connect_notlinked: { bn: '⚠️ এই নাম্বারে কোনো বট লাগানো নেই। আগে /pair দিয়ে কানেক্ট করুন।', en: '⚠️ No bot installed on this number. Connect first via /pair.', hn: '⚠️ इस नंबर पर कोई बॉट नहीं है। पहले /pair से कनेक्ट करें।' },
  otp_sent: { bn: '🔐 আপনার WhatsApp self-chat-এ একটি OTP পাঠানো হয়েছে।\nসেই OTP এখানে পাঠান:', en: '🔐 An OTP was sent to your WhatsApp self-chat.\nSend it here:', hn: '🔐 आपके WhatsApp self-chat में OTP भेजा गया है।\nउसे यहाँ भेजें:' },
  otp_wrong: { bn: '❌ ভুল OTP। আবার চেষ্টা করুন।', en: '❌ Wrong OTP. Try again.', hn: '❌ गलत OTP। पुनः प्रयास करें।' },
  otp_timeout: { bn: '⏰ OTP মেয়াদ শেষ। আবার কানেক্ট করুন।', en: '⏰ OTP expired. Connect again.', hn: '⏰ OTP समाप्त। पुनः कनेक्ट करें।' },
  otp_verified: { bn: '✅ যাচাই সফল! এখন কাস্টমাইজ করতে পারবেন।', en: '✅ Verified! You can now customize.', hn: '✅ सत्यापित! अब कस्टमाइज़ कर सकते हैं।' },
  not_verified: { bn: '🔒 আগে অ্যাকাউন্ট কানেক্ট করুন।', en: '🔒 Connect your account first.', hn: '🔒 पहले अकाउंट कनेक्ट करें।' },
  // --- customize ---
  cst_title: { bn: '🎨 কাস্টমাইজ প্যানেল', en: '🎨 Customize Panel', hn: '🎨 कस्टमाइज़ पैनल' },
  cst_name: { bn: '✏️ বট নাম', en: '✏️ Bot Name', hn: '✏️ बॉट नाम' },
  cst_menuimg: { bn: '🖼️ মেনু ছবি', en: '🖼️ Menu Image', hn: '🖼️ मेनू तस्वीर' },
  cst_menuvideo: { bn: '🎬 মেনু ভিডিও', en: '🎬 Menu Video', hn: '🎬 मेनू वीडियो' },
  cst_desc: { bn: '📝 ডেসক্রিপশন', en: '📝 Description', hn: '📝 विवरण' },
  cst_channel: { bn: '📢 চ্যানেল লিংক', en: '📢 Channel Link', hn: '📢 चैनल लिंक' },
  cst_owner: { bn: '👑 ওনার নাম', en: '👑 Owner Name', hn: '👑 ओनर नाम' },
  cst_prefix: { bn: '⚡ প্রিফিক্স', en: '⚡ Prefix', hn: '⚡ प्रीफिक्स' },
  cst_menudesign: { bn: ' layouts মেনু ডিজাইন', en: ' layouts Menu Design', hn: ' layouts मेनू डिज़ाइन' },
  cst_reset: { bn: '♻️ রিসেট', en: '♻️ Reset', hn: '♻️ रीसेट' },
  cst_ask_name: { bn: '✏️ নতুন বট নাম পাঠান', en: '✏️ Send the new bot name', hn: '✏️ नया बॉट नाम भेजें' },
  cst_ask_desc: { bn: '📝 নতুন ডেসক্রিপশন পাঠান', en: '📝 Send the new description', hn: '📝 नया विवरण भेजें' },
  cst_ask_channel: { bn: '📢 চ্যানেল লিংক পাঠান (https://...)', en: '📢 Send the channel link (https://...)', hn: '📢 चैनल लिंक भेजें (https://...)' },
  cst_ask_owner: { bn: '👑 ওনার নাম পাঠান', en: '👑 Send the owner name', hn: '👑 ओनर नाम भेजें' },
  cst_ask_prefix: { bn: '⚡ নতুন প্রিফিক্স (১ অক্ষর)', en: '⚡ New prefix (1 char)', hn: '⚡ नया प्रीफिक्स (1 char)' },
  cst_send_img: { bn: '🖼️ একটি ছবি পাঠান', en: '🖼️ Send a picture', hn: '🖼️ एक तस्वीर भेजें' },
  cst_send_video: { bn: '🎬 একটি ভিডিও পাঠান', en: '🎬 Send a video', hn: '🎬 एक वीडियो भेजें' },
  cst_done: { bn: '✅ সেভ হয়েছে!', en: '✅ Saved!', hn: '✅ सहेजा गया!' },
  cst_bad: { bn: '⚠️ ভুল ইনপুট।', en: '⚠️ Invalid input.', hn: '⚠️ अमान्य इनपुट।' },
  design_pick: { bn: '🖼️ একটি মেনু ডিজাইন বেছে নিন', en: '🖼️ Pick a menu design', hn: '🖼️ एक मेनू डिज़ाइन चुनें' },
  design_set: { bn: '✅ মেনু ডিজাইন আপডেট হয়েছে: {{n}}', en: '✅ Menu design updated: {{n}}', hn: '✅ मेनू डिज़ाइन अपडेट: {{n}}' },
  // --- disconnect / logout ---
  disconnect_done: { bn: '🔌 ডিসকানেক্ট হয়েছে।', en: '🔌 Disconnected.', hn: '🔌 डिस्कनेक्ट हो गया।' },
  logout_done: { bn: '🗑️ সেশন রিমুভ হয়েছে।', en: '🗑️ Session removed.', hn: '🗑️ सेशन हटा दिया गया।' },
  // --- panel ---
  panel_title: { bn: '🛰️ প্যানেল', en: '🛰️ Panel', hn: '🛰️ पैनल' },
  panel_users: { bn: '👥 ইউজার', en: '👥 Users', hn: '👥 यूज़र' },
  panel_online: { bn: '🟢 অনলাইন', en: '🟢 Online', hn: '🟢 ऑनलाइन' },
  panel_groups: { bn: '🏷️ গ্রুপ', en: '🏷️ Groups', hn: '🏷️ ग्रुप' },
  panel_pickuser: { bn: '👤 একজন ইউজার বেছে নিন', en: '👤 Pick a user', hn: '👤 एक यूज़र चुनें' },
  panel_promote: { bn: '➕ অ্যাডমিন দিন', en: '➕ Make Admin', hn: '➕ एडमिन बनाएँ' },
  panel_demote: { bn: '➖ অ্যাডমিন সরান', en: '➖ Remove Admin', hn: '➖ एडमिन हटाएँ' },
  panel_broadcast: { bn: '📨 ব্রডকাস্ট', en: '📨 Broadcast', hn: '📨 ब्रॉडकास्ट' },
  panel_pickgroup: { bn: '🏷️ একটি গ্রুপ বেছে নিন', en: '🏷️ Pick a group', hn: '🏷️ एक ग्रुप चुनें' },
  panel_done: { bn: '✅ সম্পন্ন', en: '✅ Done', hn: '✅ हो गया' },
  // --- help ---
  help_text: {
    bn: '📖 {{bot}} কমান্ড\n\n/pair [নাম্বার] — WhatsApp লিংক\n/connect — অ্যাকাউন্ট যাচাই + কাস্টমাইজ\n/lang — ভাষা\n/disconnect — ডিসকানেক্ট\n/logout [নাম্বার] — সেশন রিমুভ\n/panel — (ওনার) সব ইউজার\n/ping — স্পিড',
    en: '📖 {{bot}} commands\n\n/pair [number] — link WhatsApp\n/connect — verify + customize\n/lang — language\n/disconnect — disconnect\n/logout [number] — remove session\n/panel — (owner) all users\n/ping — speed',
    hn: '📖 {{bot}} कमांड\n\n/pair [नंबर] — WhatsApp लिंक\n/connect — सत्यापन + कस्टमाइज़\n/lang — भाषा\n/disconnect — डिस्कनेक्ट\n/logout [नंबर] — सेशन हटाएँ\n/panel — (ओनर) सभी यूज़र\n/ping — स्पीड'
  },
  // --- WA menu ---
  menu_title: { bn: '🎀 {{bot}}', en: '🎀 {{bot}}', hn: '🎀 {{bot}}' },
  menu_user: { bn: '👤 ইউজার', en: '👤 User', hn: '👤 यूज़र' },
  menu_mode: { bn: '🌐 মোড', en: '🌐 Mode', hn: '🌐 मोड' },
  menu_prefix: { bn: '⚡ প্রিফিক্স', en: '⚡ Prefix', hn: '⚡ प्रीफिक्स' },
  menu_runtime: { bn: '⏳ রানটাইম', en: '⏳ Runtime', hn: '⏳ रनटाइम' },
  menu_cmds: { bn: '📚 কমান্ড', en: '📚 Commands', hn: '📚 कमांड' },
  menu_thanks: { bn: '♡ ব্যবহারের জন্য ধন্যবাদ', en: '♡ Thanks for using', hn: '♡ उपयोग के लिए धन्यवाद' }
};

const t = (lang, key, vars) => {
  const l = LANGS.includes(lang) ? lang : DEFAULT;
  const entry = T[key];
  if (!entry) return key;
  let s = entry[l] || entry[DEFAULT] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.split('{{' + k + '}}').join(vars[k]);
  return s;
};

module.exports = { t, LANGS, DEFAULT };
