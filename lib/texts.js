// Static content pools for the fun / text commands.
// Kept here so each command file stays a thin one-liner.

const QUOTES = [
  'The only way to do great work is to love what you do. — Steve Jobs',
  'Success is not final, failure is not fatal: it is the courage to continue that counts. — Winston Churchill',
  'Believe you can and you are halfway there. — Theodore Roosevelt',
  'The future belongs to those who believe in the beauty of their dreams. — Eleanor Roosevelt',
  'It does not matter how slowly you go as long as you do not stop. — Confucius',
  'Everything you can imagine is real. — Pablo Picasso',
  'Try not to become a person of success, but rather a person of value. — Albert Einstein',
  'The journey of a thousand miles begins with one step. — Lao Tzu',
  'What we think, we become. — Buddha',
  'Dream big and dare to fail. — Norman Vaughan',
  'কঠিন কাজের চেয়ে কঠিন সিদ্ধান্ত নেওয়া। — বেনাম',
  'জীবন হলো এক অপেক্ষার নাম, ধৈর্য যার সে পেয়ে যায় জয়। — বেনাম'
];

const JOKES = [
  'Why don’t scientists trust atoms? Because they make up everything!',
  'I told my computer I needed a break, and now it won’t stop sending me KitKat ads.',
  'Why did the math book look sad? Because it had too many problems.',
  'Parallel lines have so much in common… it’s a shame they’ll never meet.',
  'I’m reading a book about anti-gravity. It’s impossible to put down!',
  'Why don’t programmers like nature? It has too many bugs.',
  'I would tell you a UDP joke, but you might not get it.',
  'Teacher: What is 2 + 2? Me: A bread. Teacher: Wrong. Me: Not wrong, it is 4 breads.',
  'আমি এত অলস যে আমার অলসতাও ঘুমিয়ে পড়েছে।',
  'WiFi আছে কিন্তু পাসওয়ার্ড নেই — এটাই আসল জীবনের ট্র্যাজেডি।'
];

const FACTS = [
  'Honey never spoils. Archaeologists have found 3000-year-old honey still edible.',
  'Octopuses have three hearts and blue blood.',
  'A day on Venus is longer than a year on Venus.',
  'Bananas are berries, but strawberries are not.',
  'The Eiffel Tower can grow more than 15 cm taller in summer due to heat expansion.',
  'Sharks existed before trees did.',
  'A bolt of lightning contains enough energy to toast about 100,000 slices of bread.',
  'Wombat poop is cube-shaped.',
  'Human DNA is about 60% identical to a banana’s.',
  'There are more possible games of chess than atoms in the universe.'
];

const DARES = [
  'Send your last screenshot.',
  'Sing a song and send the voice note.',
  'Tell the group your biggest fear.',
  'Send a selfie with a funny face.',
  'Text “I love you” to the 5th person in your chat list.',
  'Keep your status as “I am a donkey” for 10 minutes.',
  'Send the last photo in your gallery.',
  'Speak in a funny voice for the next 5 messages.',
  'Compliment the person who sent this dare.',
  'Reveal your real age to the group.'
];

const TRUTHS = [
  'What is your biggest secret?',
  'Who is your crush right now?',
  'What is the most embarrassing thing that happened to you?',
  'Have you ever lied to a friend? About what?',
  'What is one thing you would change about yourself?',
  'Have you ever cheated in a game or exam?',
  'What is your weirdest habit?',
  'Who do you miss the most right now?',
  'What is the last lie you told?',
  'If you could swap lives with anyone here, who would it be?'
];

const LOVE = [
  'Love is not about how much you say “I love you”, but how much you prove it’s true. 💖',
  'You are my favorite notification. 💌',
  'In a world full of trends, you remain a classic. ✨',
  'I love you more than coffee, but please don’t tell coffee. ☕❤️',
  'Every love story is beautiful, but ours is my favorite. 💕',
  'You are the reason I smile for no reason. 😊',
  'Love is composed of a single soul inhabiting two bodies. 🕊️',
  'My heart is and always will be yours. 💞',
  'ভালোবাসা হলো একটা অনুভূতি, যা কথায় বোঝানো যায় না। 💗',
  'তুমি আমার হাসির কারণ, কাঁদার কারণ নও কখনো। ❤️'
];

const SHIP = [
  'A match made in heaven! 💘 Match: 99%',
  'Just friends… for now. 🙈 Match: 45%',
  'Soulmates confirmed! 💍 Match: 100%',
  'A little spark is there. ✨ Match: 67%',
  'Best couple material! 💑 Match: 92%',
  'Maybe in another universe. 🌌 Match: 23%',
  'Cute together! 🥰 Match: 78%',
  'Marriage incoming! 🎊 Match: 95%'
];

const FLIP = ['Heads 🪙', 'Tails 🪙'];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

module.exports = { QUOTES, JOKES, FACTS, DARES, TRUTHS, LOVE, SHIP, FLIP, pick };
