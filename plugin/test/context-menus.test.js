// Unraid's context menus (context.js, a ul.dropdown-menu.dropdown-context in <body>) look like TowerTorch's
// own row menu on every page: the disk menus on the Dashboard opened as a white list on the dark
// theme. Dark on every theme, an entry without a fill of its own that takes the mode colour under
// the pointer, and no pointer triangle drawn with borders.
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve } = require('./cascade');
const { contrast, oklabL } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const val = (e, prop, html) => { const c = candidates('every', Object.assign({ attrs: {}, states: {}, html: html || ['tt-popups-on', 'Theme--black'] }, e), prop); return c.length ? c[c.length - 1].value : null; };
const CHAIN = /^var\(--tt-rb-c, var\(--tt-rbaccent, var\(--tt-accent/;

const menu = { tag: 'ul', classes: ['dropdown-menu', 'dropdown-context', 'fa-ul'], id: 'dropdown-smart-disk4' };
const DARK = tokens(false), LIGHT = tokens(true);
const bg = val(menu, 'background'), bgLight = val(menu, 'background', ['tt-popups-on', 'Theme--white']);
ok('the menu stands on the window step of the TowerTorch windows', resolve(bg, DARK) === resolve('var(--tt-surface-window)', DARK), bg);
ok('and stays dark on a light theme', oklabL(resolve(bgLight, LIGHT)) < 0.35, resolve(bgLight, LIGHT));
ok('with no border', val(menu, 'border') === 'none');
ok('and the card radius', val(menu, 'border-radius') === 'var(--tt-radius-card)');
const css = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Header.css'), 'utf8');
ok('its pointer triangle is gone', css.includes('ul.dropdown-menu.dropdown-context::before,') && css.includes('ul.dropdown-menu.dropdown-context::after { display: none !important; }'));

const entry = { tag: 'a', classes: [], inside: ['.dropdown-context'] };
ok('an entry has no fill at rest', val(entry, 'background') === 'transparent');
const ink = val(entry, 'color');
ok('in light text that reads at 4.5:1 on every theme', [[DARK, bg], [LIGHT, bgLight]].every(([t, b]) => contrast(resolve(ink, t), resolve(b, t)) >= 4.5), ink);
ok('and the colour chain under the pointer', CHAIN.test(val(Object.assign({}, entry, { states: { hover: true } }), 'background') || ''));
ok('and with the keyboard focus', CHAIN.test(val(Object.assign({}, entry, { states: { 'focus-visible': true } }), 'background') || ''));

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
