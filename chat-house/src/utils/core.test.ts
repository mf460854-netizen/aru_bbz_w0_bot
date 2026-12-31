import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSlashCommand,
  hasPermission,
  checkLinkAllowed,
  calculateNextWarningAction,
  evaluateTemplate,
  preventBotLoop,
  formatTop10Leaderboard,
  calculatePoints,
  safeCalculate,
  getCommandReactionEmoji,
  normalizePhoneNumber,
  formatDuration,
  buildInviteUrl,
  normalizeRpsChoice,
  resolveRpsResult,
  scrambleWord,
  matchAutoReply,
} from './core.ts';

test('parseSlashCommand parses valid slash commands and arguments', () => {
  const result1 = parseSlashCommand('/leaderboard top10');
  assert.equal(result1.isCommand, true);
  assert.equal(result1.commandName, 'leaderboard');
  assert.deepEqual(result1.args, ['top10']);
  assert.equal(result1.rawArgs, 'top10');

  const result2 = parseSlashCommand('/warn @john Bad behavior in chat');
  assert.equal(result2.isCommand, true);
  assert.equal(result2.commandName, 'warn');
  assert.deepEqual(result2.args, ['@john', 'Bad', 'behavior', 'in', 'chat']);
  assert.equal(result2.rawArgs, '@john Bad behavior in chat');

  const result3 = parseSlashCommand('Hello world /help');
  assert.equal(result3.isCommand, false);
});

test('hasPermission enforces role hierarchy strictly', () => {
  assert.equal(hasPermission('member', 'admin'), false);
  assert.equal(hasPermission('moderator', 'admin'), false);
  assert.equal(hasPermission('admin', 'admin'), true);
  assert.equal(hasPermission('owner', 'admin'), true);
  assert.equal(hasPermission('moderator', 'moderator'), true);
  assert.equal(hasPermission('member', 'everyone'), true);
});

test('checkLinkAllowed blocks forbidden domains and enforces whitelist', () => {
  const blocked = ['spam.xyz', 'malware.com'];
  const allowed = ['youtube.com', 'github.com', 'google.com'];

  // Allowed link
  const r1 = checkLinkAllowed('Check this video: https://youtube.com/watch?v=123', allowed, blocked);
  assert.equal(r1.allowed, true);

  // Blocked link
  const r2 = checkLinkAllowed('Free money at https://spam.xyz/win', allowed, blocked);
  assert.equal(r2.allowed, false);

  // Link not in allowed list
  const r3 = checkLinkAllowed('Look at https://unapproved-site.io/article', allowed, blocked);
  assert.equal(r3.allowed, false);

  // Text with no links
  const r4 = checkLinkAllowed('Hello friends, how are you today?', allowed, blocked);
  assert.equal(r4.allowed, true);
});

test('calculateNextWarningAction implements automated escalation', () => {
  assert.equal(calculateNextWarningAction(1), 'notice');
  assert.equal(calculateNextWarningAction(2), 'temp_mute_15m');
  assert.equal(calculateNextWarningAction(3), 'temp_ban_24h');
  assert.equal(calculateNextWarningAction(4), 'permanent_ban');
});

test('evaluateTemplate interpolates variables cleanly', () => {
  const tpl = 'Hello {user}, welcome to {group}! The time is {time}.';
  const res = evaluateTemplate(tpl, {
    user: 'Faruq',
    group: 'Main Lounge',
    time: '10:00 AM',
  });
  assert.equal(res, 'Hello Faruq, welcome to Main Lounge! The time is 10:00 AM.');
});

test('preventBotLoop stops recursion and circular triggers', () => {
  // Safe trigger
  const check1 = preventBotLoop(1, ['bot-welcome'], 'bot-stats', 3);
  assert.equal(check1.canProceed, true);

  // Depth exceeded
  const check2 = preventBotLoop(3, ['bot-welcome', 'bot-stats'], 'bot-logger', 3);
  assert.equal(check2.canProceed, false);

  // Cycle detected
  const check3 = preventBotLoop(1, ['bot-welcome', 'bot-stats'], 'bot-welcome', 3);
  assert.equal(check3.canProceed, false);
});

test('formatTop10Leaderboard handles empty and populated data correctly', () => {
  const emptyRes = formatTop10Leaderboard([], 'en');
  assert.match(emptyRes, /No leaderboard data available yet/);

  const populated = [
    { username: 'faruq', displayName: 'Md Faruq', points: 150 },
    { username: 'rahim', displayName: 'Rahim Khan', points: 120 },
  ];
  const popRes = formatTop10Leaderboard(populated, 'en');
  assert.match(popRes, /🥇 1\. @faruq/);
  assert.match(popRes, /🥈 2\. @rahim/);
});

test('calculatePoints returns accurate points configuration', () => {
  assert.equal(calculatePoints('message'), 2);
  assert.equal(calculatePoints('post'), 10);
  assert.equal(calculatePoints('like'), 5);
  assert.equal(calculatePoints('poll_vote'), 3);
});

test('safeCalculate evaluates safe math expressions and blocks invalid input', () => {
  assert.equal(safeCalculate('25 * 4 + 10').value, 110);
  assert.equal(safeCalculate('(10 + 5) / 3').value, 5);
  assert.equal(safeCalculate('10 / 0').ok, false);
  assert.equal(safeCalculate('process.exit(1)').ok, false);
});

test('getCommandReactionEmoji returns contextual emojis for slash commands', () => {
  assert.equal(getCommandReactionEmoji('play'), '🎵');
  assert.equal(getCommandReactionEmoji('/lyrics'), '🎤');
  assert.equal(getCommandReactionEmoji('calc'), '🧮');
  assert.equal(getCommandReactionEmoji('roll'), '🎲');
  assert.equal(getCommandReactionEmoji('promote'), '👑');
  assert.equal(getCommandReactionEmoji('weather'), '🌦️');
  assert.equal(getCommandReactionEmoji('wiki'), '📚');
  assert.equal(getCommandReactionEmoji('qr'), '📱');
  assert.equal(getCommandReactionEmoji('joke'), '😂');
  assert.equal(getCommandReactionEmoji('remind'), '⏰');
  assert.equal(getCommandReactionEmoji('customcmd'), '✨');
});

test('normalizePhoneNumber normalizes valid numbers and rejects invalid ones', () => {
  assert.equal(normalizePhoneNumber('+880 1712-345678'), '+8801712345678');
  assert.equal(normalizePhoneNumber('01712 345 678'), '01712345678');
  assert.equal(normalizePhoneNumber('12345'), '');
  assert.equal(normalizePhoneNumber('abc'), '');
});

test('formatDuration and buildInviteUrl format cleanly', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(125.9), '2:05');
  assert.equal(buildInviteUrl('https://chathouse.app/', 'ab12cd'), 'https://chathouse.app/?join=ab12cd');
});

test('RPS helpers support English and Bengali choices', () => {
  assert.equal(normalizeRpsChoice('rock'), 'rock');
  assert.equal(normalizeRpsChoice('পাথর'), 'rock');
  assert.equal(normalizeRpsChoice('কাগজ'), 'paper');
  assert.equal(normalizeRpsChoice('কাঁচি'), 'scissors');
  assert.equal(normalizeRpsChoice('invalid'), null);
  assert.equal(resolveRpsResult('rock', 'scissors'), 'win');
  assert.equal(resolveRpsResult('paper', 'scissors'), 'lose');
  assert.equal(resolveRpsResult('paper', 'paper'), 'draw');
});

test('scrambleWord alters letters and preserves length', () => {
  const s = scrambleWord('CHAT', () => 0.4);
  assert.equal(s.length, 4);
  assert.notEqual(s, 'CHAT');
  assert.deepEqual([...s].sort(), ['A', 'C', 'H', 'T']);
});

test('matchAutoReply matches enabled rules and skips slash commands', () => {
  const rules = [
    { trigger: 'assalamu alaikum', response: 'Wa alaikum assalam!', enabled: true },
    { trigger: 'hello', response: 'Hi there!', enabled: false },
  ];
  assert.equal(matchAutoReply('Assalamu Alaikum everyone', rules), 'Wa alaikum assalam!');
  assert.equal(matchAutoReply('hello', rules), null);
  assert.equal(matchAutoReply('/help assalamu alaikum', rules), null);
});

test('getCommandReactionEmoji covers menu and games', () => {
  assert.equal(getCommandReactionEmoji('menu'), '🧭');
  assert.equal(getCommandReactionEmoji('rps'), '✊');
  assert.equal(getCommandReactionEmoji('trivia'), '🧠');
  assert.equal(getCommandReactionEmoji('slots'), '🎰');
});
