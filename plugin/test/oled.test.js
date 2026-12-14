// OLED (GlimStone rule 43): a switch under Dark mode puts the dark look on true black.
// data-oled on <html> asks for it, the same attribute ShipLog reads, and it counts only while
// Unraid shows a dark theme. The choice belongs to the screen, so it stays on the device under a
// key the engine's mirror never pushes, and under a light theme the switch refuses with a reason.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const css = read('sheets/TowerTorch.Tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
const block = (/html\[data-oled\]:is\(\.Theme--black, \.Theme--gray\) \{([^}]*)\}/.exec(css) || []);
const decl = (name) => { const m = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*([^;]+);').exec(block[1] || ''); return m ? m[1].trim() : null; };
const { oklabL, contrast } = require('./colour');
// the token sheet's dark ramp under OLED, with the default accent as the tone at its soft strength
const at = (name) => { const v = decl(name); return v && v.replace(/var\(--tt-tone\)/g, '#FCC419').replace(/var\(--tt-tone-strength\)/g, '1'); };

console.log('\nThe tokens');
ok('an OLED block keyed on data-oled and a dark Unraid theme', !!block[1]);
ok('the page base is black', decl('--tt-dark-base') === '#000000', decl('--tt-dark-base'));
ok('a card steps down to 0.22', !!at('--tt-dark-1') && Math.abs(oklabL(at('--tt-dark-1')) - 0.22) < 0.002, at('--tt-dark-1'));
ok('a control\'s rest steps down to 0.335', !!at('--tt-dark-3') && Math.abs(oklabL(at('--tt-dark-3')) - 0.335) < 0.002, at('--tt-dark-3'));
const order = ['--tt-dark-base', '--tt-dark-1', '--tt-dark-2', '--tt-dark-3'].map(at);
ok('the surfaces keep their order', order.every(Boolean) && order.every((v, i) => !i || oklabL(v) > oklabL(order[i - 1])), order.join(' < '));
ok('the card reads as a surface on the black without its shadow', !!at('--tt-dark-1') && contrast(at('--tt-dark-1'), '#000000') >= 1.2, at('--tt-dark-1') && contrast(at('--tt-dark-1'), '#000000').toFixed(2));
{
  const island = (/\.tt-pop, \.tt-menu, \.tt-win, [^{]*\{([^}]*)\}/.exec(css) || [])[1] || '';
  ok('TowerTorch\'s windows read the same ramp, so they step down with the page', /--tt-surface-1: var\(--tt-dark-1\)/.test(island) && /--tt-surface-3: var\(--tt-dark-3\)/.test(island) && /--tt-surface-window: var\(--tt-dark-window\)/.test(island));
}
ok('the text, accent and switch track stay as they are', !/--tt-dark-text|--tt-accent:|--tt-dark-track|--tt-dark-knob/.test(block[1] || ''));
ok('the page itself goes black under the theming gate', /html\.tt-popups-on\[data-oled\]:is\(\.Theme--black, \.Theme--gray\) body \{ background-color: #000000 !important; \}/.test(css));
ok('a light theme never reads it', !/data-oled[^{]*Theme--(white|azure)/.test(css));

console.log('\nThe attribute, from the first frame');
const page = read('TowerTorch.Header.page'), header = read('scripts/header.js');
ok('the boot script sets data-oled from the device key', /if \(g\("towertorch\.oled", "0"\) === "1" && theming\) r\.setAttribute\("data-oled", ""\); else r\.removeAttribute\("data-oled"\);/.test(page));
ok('header.js keeps it in step with the theming switch', /g\("towertorch\.oled", "0"\) === "1" && g\("tt\.theming", "1"\) !== "0"\) root\.setAttribute\("data-oled", ""\)/.test(header));
const mirror = /\/\^tt\[a-z\]\*\\\.\//.exec(read('scripts/tt-theme.js'));
ok('the mirror only pushes tt keys, so towertorch.oled stays on the device', !!mirror && !/^tt[a-z]*\./.test('towertorch.oled'));

console.log('\nThe switch');
const settings = read('scripts/settings.js');
ok('sits right under Dark mode', /cCard\.appendChild\(darkRow\);[\s\S]{0,400}var oledWhy = /.test(settings) && /cCard\.appendChild\(oledRow\);/.test(settings));
ok('stores the choice under towertorch.oled and sets the attribute at once', /set\("towertorch\.oled", v \? "1" : "0"\);\s*if \(v\) document\.documentElement\.setAttribute\("data-oled", ""\)/.test(settings));
ok('refuses under a light theme with aria-disabled and a reason', /if \(dark\) \{ tg\.removeAttribute\("aria-disabled"\);[^}]*\}\s*else \{ tg\.setAttribute\("aria-disabled", "true"\); tg\.setAttribute\("data-tip", oledWhy\);/.test(settings));
ok('follows the dark mode switch both ways', /syncOled\(\);\s*postDisplay\(\{ theme: to \}\)/.test(settings) && /swapTheme\(to, from\); back\(\); syncOled\(\);/.test(settings));
ok('a press on an aria-disabled control is refused by the shared handler', /t\.closest\("\[aria-disabled=true\]"\)/.test(settings));
ok('the reason stands under the row on a touch screen', /@media \(hover:none\)\{#tt-settings \.tt-set-refused \.tt-set-why\{display:block\}\}/.test(settings));

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
