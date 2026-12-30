# KAKASHI X MD — Ariyan fixes

## Fixed
- Group admin/permission metadata এখন প্রথমবার stale cache হলে একবার fresh fetch করে; সদ্য group-এ add/admin হওয়ার পর প্রথম command false reject হওয়ার সম্ভাবনা কমেছে।
- একই chat-এর incoming messages serialize করা হয়েছে, তাই join event/command/slow command race করে reply হারাবে না।
- একই paired number-এর জন্য overlapping WhatsApp sockets বন্ধ করতে connection lock যোগ করা হয়েছে। Startup restore এখন সব session parallel ভাবে শুরু করে, যাতে একটি session আটকে অন্যগুলো solo/dead না দেখায়।
- `fulldp` এখন camera EXIF orientation normalize করে, transparent image flatten করে, 1080-square background + inside foreground বানায়; লম্বা portrait photo crop না হয়ে পুরোটা visible থাকবে।
- `mycard` redesign করা হয়েছে: বড় DP, bot name, premium/free theme এবং group member count যোগ হয়েছে।
- long group DP card-এ full text আলাদা message হিসেবে পাঠানো নিশ্চিত করা হয়েছে; media caption truncate হবে না।
- `owner2` HTML template অনুযায়ী premium animated blue/gold UI, vector icons, master-owner gold card, avatars এবং copy-number controls যোগ করা হয়েছে।

## Pending input
- আপনি যদি `owner2`-এর exact HTML image/banner asset পরিবর্তন চান, সেই asset আলাদা দিলে সেটিও embedded করা যাবে।
