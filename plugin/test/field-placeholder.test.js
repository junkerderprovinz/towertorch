// A field's placeholder carries information, so it reads at 4.5:1 on every field fill. It takes
// GlimStone's --field-placeholder, the sub step of the stone's text ramp: the dimmest that reads at
// 4.5:1 on every field wash, and a step toward the text when the system asks for more contrast.
const fs = require('fs');
const path = require('path');
const { DIR, parseRules, tokens: tokenMap, resolve } = require('./cascade');
const { contrast, rgba } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
const lum = (h) => { const n = parseInt(h.slice(1), 16); const l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * l(n >> 16 & 255) + 0.7152 * l(n >> 8 & 255) + 0.0722 * l(n & 255); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const tokens = read('sheets/TowerTorch.Tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
const block = (re) => (re.exec(tokens) || [])[1] || '';
const value = (b) => ((/--tt-field-placeholder:\s*([^;]+);/.exec(b) || [])[1] || '').trim();
const win = value(block(/\.tt-pop, \.tt-menu, \.tt-win,[^{]*\{([^}]*)\}/));
const dark = tokenMap(false), light = tokenMap(true);
const at = (map, name) => resolve('var(' + name + ')', map);

console.log('\nThe token');
ok('it is the sub step on both ramps', at(dark, '--tt-field-placeholder') === at(dark, '--tt-text-chip') && at(light, '--tt-field-placeholder') === at(light, '--tt-text-chip'));
ok('TowerTorch\'s dark windows keep the dark value on a light page', win === 'var(--tt-dark-text-chip)', win);
ok('more contrast moves the sub step toward the text', /@media \(prefers-contrast: more\) \{[^@]*html \{[^}]*--tt-dark-text-chip: oklch\(from var\(--tt-tone\) 0\.88 [^}]*\}\s*html\.Theme--white,\s*html\.Theme--azure \{[^}]*--tt-text-chip: oklch\(from var\(--tt-tone\) 0\.32 /.test(tokens));
// Every wash a field rests, hovers or focuses on, laid over every ground a field stands on.
for (const [ramp, map, grounds] of [['dark', dark, ['--tt-surface-1', '--tt-surface-2', '--tt-surface-window', '--tt-surface-base']], ['light', light, ['--tt-surface-1', '--tt-surface-2', '--tt-surface-base']]]) {
  const ink = at(map, '--tt-field-placeholder'), low = [];
  for (const g of grounds) for (const f of ['--tt-field-rest', '--tt-field-hover', '--tt-field-focus']) {
    const r = contrast(ink, at(map, f), at(map, g));
    if (r < 4.5) low.push(`${f} on ${g} ${r.toFixed(2)}:1`);
  }
  ok(`${ramp}: 4.5:1 on every field fill`, low.length === 0, low.join(', '));
}
ok('a grey accent leaves the placeholder grey', (([r, g, b]) => r === g && g === b)(rgba(at(dark, '--tt-field-placeholder').replace('#FCC419', '#808080'))));

console.log('\nEvery placeholder reads it');
const SHEETS = ['sheets/TowerTorch.Header.css', 'sheets/TowerTorch.Pages.css', 'sheets/TowerTorch.Shares.css', 'sheets/TowerTorch.Tokens.css',
  'sheets/TowerTorch.Tools.css', 'sheets/TowerTorch.VmTab.css', 'styles/docker.css', 'styles/login.css'];
for (const sheet of SHEETS) {
  const rules = parseRules(read(sheet)).filter((r) => /::placeholder/.test(r.selector) && r.decls.some((d) => d.prop === 'color'));
  const off = rules.filter((r) => !/^var\(--tt-field-placeholder, #c6c6c6\)$/.test(r.decls.find((d) => d.prop === 'color').value));
  ok(sheet, rules.length > 0 && off.length === 0, off.map((r) => r.selector + ' => ' + r.decls.find((d) => d.prop === 'color').value).join(' | '));
}
const login = read('styles/login.css');
{
  // The login page does not load Tokens.css, so it writes the placeholder's step out: the chip ink
  // of the dark ramp and of the light one.
  const step = (l, share, cap) => 'oklch(from var(--tt-tone) ' + l + ' calc(min(calc(c * ' + share + '), ' + cap + ') * var(--tt-tone-strength)) h)';
  const dark = (/html \{[^}]*--tt-field-placeholder: ([^;]+);/.exec(login) || [])[1], light = (/html\.Theme--azure \{[^}]*--tt-field-placeholder: ([^;]+);/.exec(login) || [])[1];
  ok('the login page carries the same two steps', dark === step(0.8, 0.05, 0.009) && light === step(0.43, 0.07, 0.011), dark + ' / ' + light);
  const { contrast } = require('./colour');
  const fill = (/html\.Theme--azure \{[^}]*--tt-field: ([^;]+);/.exec(login) || [])[1], card = (/html\.Theme--azure \{[^}]*--tt-card: ([^;]+);/.exec(login) || [])[1];
  const r = (v) => v.replace(/var\(--tt-tone\)/g, '#FCC419').replace(/var\(--tt-tone-strength\)/g, '1');
  const lr = fill && card && light ? contrast(r(light), r(fill), r(card)) : 0;
  ok('login, light: 4.5:1 on the field wash over the card', lr >= 4.5, lr.toFixed(2));
}
ok('the settings page\'s own sheet too', /"#tt-settings input::placeholder\{color:var\(--tt-field-placeholder,#c6c6c6\);opacity:1\}"/.test(read('scripts/settings.js')));

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
