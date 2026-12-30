# Update — real Telegram button colors + /panel fix + premium customize panel

- 🟦🟩🟥 emoji সরানো হয়েছে → Telegram Bot API-এর `style` ফিল্ড (success = সবুজ, primary = নীল, danger = লাল) — বাটনের আসল background কালার।
- /panel: নাম্বার ক্লিক dead হত কারণ (১) callback regex শুধু digit ধরত, (২) WhatsApp group fetch hang/error হলে কিছু দেখাত না। এখন timeout + retry বাটন + error alert + 45s cache।
- Customize Panel: boxed premium লেআউট, বাটন সেকশন-ধরে লাইন বাই লাইন ম্যাচ করা।

Changed: lib/telegram.js, lib/pair.js, lib/customize-bot.js
