// 12 selectable menu designs. Each: (sender, sessionId, sections, stats, i18n) -> caption string.
// sections = [{icon,title,names:[...]]; stats = {mode,prefix,runtime,count}; i18n = t(lang,...)
const { sc } = require('./util');

const D = [];

// 1 — Classic box
D.push((s, sid, sec, st, tt) => {
  const L = [
    `╭━〔 🎀 ${tt('menu_title', { bot: sid })} 〕`,
    '┃',
    `┃ ${tt('menu_user')} ➜ @${s}`,
    `┃ ${tt('menu_mode')} ➜ ${sc(st.mode)}`,
    `┃ ${tt('menu_prefix')} ➜ ${st.prefix}`,
    `┃ ${tt('menu_runtime')} ➜ ${st.runtime}`,
    `┃ ${tt('menu_cmds')} ➜ ${st.count}`,
    '┃', '╰━━━━━━━━━━━━╯', '╭───────────────'
  ];
  sec.forEach((x, i) => { if (i) L.push(''); L.push(`✦「 ${x.icon} ${x.title} 」✦`); x.names.forEach((n, j) => { const f = j === 0, l = j === x.names.length - 1; L.push(`${f ? '╭─' : l ? '╰─' : '├─'} ◽ ${st.prefix}${sc(n)}`); }); });
  L.push('', `✦「 ${tt('menu_thanks')} 」✦`);
  return L.join('\n');
});

// 2 — Dinoror box
D.push((s, sid, sec, st, tt) => {
  const L = [`┏━〘 ${tt('menu_title', { bot: sid })} 〙 ━┓`, '┃'];
  [`┃ ➫ ${tt('menu_user')} ➜ @${s}`, `┃ ➫ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `┃ ➫ ${tt('menu_prefix')} ➜ ${st.prefix}`, `┃ ➫ ${tt('menu_runtime')} ➜ ${st.runtime}`, `┃ ➫ ${tt('menu_cmds')} ➜ ${st.count}`].forEach((x) => L.push(x));
  L.push('┗━━━━━━━━━━━』');
  sec.forEach((x) => { L.push(''); L.push(`┏━〘 ${x.icon} ${x.title} 〙 ━┓`); x.names.forEach((n) => L.push(`┃ ➫ ${st.prefix}${sc(n)}`)); L.push('┗━━━━━』'); });
  L.push('', `┏━〘 ${tt('menu_thanks')} 〙 ━┓`, '┗━━━━━』');
  return L.join('\n');
});

// 3 — Neon double-line
D.push((s, sid, sec, st, tt) => {
  const L = [`╔════════════════════╗`, `║ 🎀 ${tt('menu_title', { bot: sid })} ║`, '╠════════════════════╣', `║ ${tt('menu_user')} ➜ @${s}`, `║ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `║ ${tt('menu_prefix')} ➜ ${st.prefix}`, `║ ${tt('menu_runtime')} ➜ ${st.runtime}`, `║ ${tt('menu_cmds')} ➜ ${st.count}`, '╚════════════════════╝'];
  sec.forEach((x) => { L.push(''); L.push(`╔══ 【 ${x.icon} ${x.title} 】 ══╗`); x.names.forEach((n, j) => L.push(`${j % 3 === 0 ? '║ ' : ' • '}${st.prefix}${sc(n)}`)); L.push('╚════════════════╝'); });
  L.push('', `╔══ ${tt('menu_thanks')} ══╗`, '╚════════════════╝');
  return L.join('\n');
});

// 4 — Minimal clean
D.push((s, sid, sec, st, tt) => {
  const L = [`🎀 ${tt('menu_title', { bot: sid })}`, '', `${tt('menu_user')}: @${s}  |  ${tt('menu_mode')}: ${sc(st.mode)}`, `${tt('menu_prefix')}: ${st.prefix}  |  ${tt('menu_runtime')}: ${st.runtime}  |  ${tt('menu_cmds')}: ${st.count}`, ''];
  sec.forEach((x) => { L.push(`${x.icon} ${x.title}`); L.push(x.names.map((n) => `${st.prefix}${sc(n)}`).join('  •  ')); L.push(''); });
  L.push(tt('menu_thanks'));
  return L.join('\n');
});

// 5 — Card / corner
D.push((s, sid, sec, st, tt) => {
  const L = [`┌──────────────────┐`, `│ 🎀 ${tt('menu_title', { bot: sid })} │`, '└──────────────────┘', `• ${tt('menu_user')}: @${s}`, `• ${tt('menu_mode')}: ${sc(st.mode)}`, `• ${tt('menu_prefix')}: ${st.prefix}`, `• ${tt('menu_runtime')}: ${st.runtime}`, `• ${tt('menu_cmds')}: ${st.count}`, ''];
  sec.forEach((x) => { L.push(`┌─ ${x.icon} ${x.title} ─┐`); x.names.forEach((n) => L.push(`│ ${st.prefix}${sc(n)}`)); L.push('└──────┘'); });
  L.push('', `┌─ ${tt('menu_thanks')} ─┐`, '└──────┘');
  return L.join('\n');
});

// 6 — Stars
D.push((s, sid, sec, st, tt) => {
  const L = [`✦ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ✦`, `✦ 🎀 ${tt('menu_title', { bot: sid })}`, '✦', `✦ ${tt('menu_user')} ➜ @${s}`, `✦ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `✦ ${tt('menu_prefix')} ➜ ${st.prefix}`, `✦ ${tt('menu_runtime')} ➜ ${st.runtime}`, `✦ ${tt('menu_cmds')} ➜ ${st.count}`, '✦ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ⋆ ✦'];
  sec.forEach((x) => { L.push(''); L.push(`✦ ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`  ⋆ ${st.prefix}${sc(n)}`)); });
  L.push('', `✦ ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 7 — Arrow
D.push((s, sid, sec, st, tt) => {
  const L = [`➤➤➤ 🎀 ${tt('menu_title', { bot: sid })} ➤➤➤`, '', `➤ ${tt('menu_user')} ➜ @${s}`, `➤ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `➤ ${tt('menu_prefix')} ➜ ${st.prefix}`, `➤ ${tt('menu_runtime')} ➜ ${st.runtime}`, `➤ ${tt('menu_cmds')} ➜ ${st.count}`, ''];
  sec.forEach((x) => { L.push(`➤ ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`   ➜ ${st.prefix}${sc(n)}`)); L.push(''); });
  L.push(`➤ ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 8 — Bullet
D.push((s, sid, sec, st, tt) => {
  const L = [`••• 🎀 ${tt('menu_title', { bot: sid })} •••`, '', `• ${tt('menu_user')}: @${s}`, `• ${tt('menu_mode')}: ${sc(st.mode)}`, `• ${tt('menu_prefix')}: ${st.prefix}`, `• ${tt('menu_runtime')}: ${st.runtime}`, `• ${tt('menu_cmds')}: ${st.count}`, ''];
  sec.forEach((x) => { L.push(`• ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`  • ${st.prefix}${sc(n)}`)); L.push(''); });
  L.push(`• ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 9 — Diamond
D.push((s, sid, sec, st, tt) => {
  const L = [`◆━━━━━━━━━━━━◆`, `◆ 🎀 ${tt('menu_title', { bot: sid })}`, '◆', `◆ ${tt('menu_user')} ➜ @${s}`, `◆ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `◆ ${tt('menu_prefix')} ➜ ${st.prefix}`, `◆ ${tt('menu_runtime')} ➜ ${st.runtime}`, `◆ ${tt('menu_cmds')} ➜ ${st.count}`, '◆━━━━━━━━━━━━◆'];
  sec.forEach((x) => { L.push(''); L.push(`◆ ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`  ◇ ${st.prefix}${sc(n)}`)); });
  L.push('', `◆ ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 10 — Bracket
D.push((s, sid, sec, st, tt) => {
  const L = [`【 🎀 ${tt('menu_title', { bot: sid })} 】`, '', `【 ${tt('menu_user')} 】 @${s}`, `【 ${tt('menu_mode')} 】 ${sc(st.mode)}`, `【 ${tt('menu_prefix')} 】 ${st.prefix}`, `【 ${tt('menu_runtime')} 】 ${st.runtime}`, `【 ${tt('menu_cmds')} 】 ${st.count}`, ''];
  sec.forEach((x) => { L.push(`【 ${x.icon} ${x.title} 】`); x.names.forEach((n) => L.push(`  ▸ ${st.prefix}${sc(n)}`)); L.push(''); });
  L.push(`【 ${tt('menu_thanks')} 】`);
  return L.join('\n');
});

// 11 — Wave
D.push((s, sid, sec, st, tt) => {
  const L = [`≈≈≈≈≈≈≈≈≈≈≈≈≈≈`, `🌊 🎀 ${tt('menu_title', { bot: sid })}`, '≈≈≈≈≈≈≈≈≈≈≈≈≈≈', `~ ${tt('menu_user')} ➜ @${s}`, `~ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `~ ${tt('menu_prefix')} ➜ ${st.prefix}`, `~ ${tt('menu_runtime')} ➜ ${st.runtime}`, `~ ${tt('menu_cmds')} ➜ ${st.count}`, '≈≈≈≈≈≈≈≈≈≈≈≈≈≈'];
  sec.forEach((x) => { L.push(''); L.push(`🌊 ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`  ~ ${st.prefix}${sc(n)}`)); });
  L.push('', `~ ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 12 — Hexagon
D.push((s, sid, sec, st, tt) => {
  const L = [`⬢⬢⬢⬢⬢⬢⬢⬢⬢⬢`, `⬢ 🎀 ${tt('menu_title', { bot: sid })}`, '⬢', `⬢ ${tt('menu_user')} ➜ @${s}`, `⬢ ${tt('menu_mode')} ➜ ${sc(st.mode)}`, `⬢ ${tt('menu_prefix')} ➜ ${st.prefix}`, `⬢ ${tt('menu_runtime')} ➜ ${st.runtime}`, `⬢ ${tt('menu_cmds')} ➜ ${st.count}`, '⬢⬢⬢⬢⬢⬢⬢⬢⬢⬢'];
  sec.forEach((x) => { L.push(''); L.push(`⬢ ${x.icon} ${x.title}`); x.names.forEach((n) => L.push(`  ⬡ ${st.prefix}${sc(n)}`)); });
  L.push('', `⬢ ${tt('menu_thanks')}`);
  return L.join('\n');
});

// 13 — KAKASHI box (default): ╭─❀ title メ ❒ / ❏◦ ➫ .cmd / ╰─✆ ❒
D.push((s, name, sec, st, tt) => {
  const theme = require('./theme');
  const L = [
    `╭─❀ ◈ ${name} メ ❒`,
    '│',
    `│  👤 ${sc('user')} : @${s}`,
    `│  👑 ${sc('owner')} : ${st.owner || '—'}`,
    `│  🔑 ${sc('prefix')} : ${st.prefix}`,
    `│  📊 ${sc('cmds')} : ${st.count}`,
    `│  ⏳ ${sc('uptime')} : ${st.uptime || st.runtime}`,
    `│  🟢 ${sc('status')} : ${sc('online')}`,
    '│',
    `╰─✆ _ᴘᴏᴡᴇʀᴇᴅ ʙʏ : ${theme.POWERED}_ ❒`,
    '',
    '⿻ ⿻ ⿻ ⿻ ⿻ ⿻ ⿻ ⿻ ⿻ ⿻'
  ];
  sec.forEach((x) => {
    L.push('', `╭─❀ ${x.icon} ${x.title} メ ❒`);
    x.names.forEach((n) => L.push(`❏◦ ➫ ${st.prefix}${sc(n)}`));
    L.push('╰─✆ ❒');
  });
  L.push('', '◆━━━━━━━━━━━◆', `    _ᴘᴏᴡᴇʀᴇᴅ ʙʏ : ${theme.POWERED}_`, '◆━━━━━━━━━━━◆');
  return L.join('\n');
});

module.exports = { designs: D, defaultDesign: 12, names: ['Classic Box', 'Dinoror Box', 'Neon Double', 'Minimal', 'Card Corner', 'Stars', 'Arrow', 'Bullet', 'Diamond', 'Bracket', 'Wave', 'Hexagon', 'Kakashi Box'] };
