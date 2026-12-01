// The header, share, tools, page and form sheets and the maintenance, login and give styles stand on
// GlimStone 5's stone: their colours come from the tokens, so the accent's tint, OLED and the light
// ramp reach them; whatever moves reads the motion engine; a state chip is the wash of its state
// under its ink; a disabled control keeps a faint wash instead of turning see-through; a field rests
// on the field wash; a switch keeps 3px of track round its knob; a column head is set in ordinary
// case; and the popups that stay dark on every theme stay dark and readable on a light one.
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve } = require('./cascade');
const { contrast, oklabL } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const SHEETS = ['sheets/TowerTorch.Header.css', 'sheets/TowerTorch.Shares.css', 'sheets/TowerTorch.Tools.css', 'sheets/TowerTorch.Pages.css',
  'sheets/TowerTorch.Forms.css', 'styles/maintenance.css', 'styles/login.css', 'styles/give.css'];
const plain = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
// Header.css names the dark window's deep frame and chips on :root, beside the tokens.
const ROOT = Object.fromEntries([...(/:root\s*\{([^}]*--tt-surface-window-deep[^}]*)\}/.exec(plain('sheets/TowerTorch.Header.css')) || [, ''])[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const DARK = Object.assign(tokens(false), ROOT), LIGHT = Object.assign(tokens(true), ROOT);

console.log('\nEvery transition reads the motion engine');
for (const rel of SHEETS) {
  const loose = [];
  for (const m of plain(rel).matchAll(/transition:\s*([^;}]+)/g)) {
    const v = m[1].replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, '');
    if (/\d*\.?\d+m?s\b/.test(v) || /\b(ease|ease-in|ease-out|ease-in-out|cubic-bezier)\b/.test(v)) loose.push(m[1].trim().slice(0, 70));
  }
  ok(path.basename(rel) + ': no time or curve of its own', loose.length === 0, loose.slice(0, 3).join(' | '));
}

console.log('\nNo colour of its own stands for a surface, a text step or a line');
{
  // What may stay a literal, and why: masks and Tailwind's empty ring, the rainbow palette, white
  // plates behind a QR code and a payment widget, the ink on a coloured fill, the folder's paper,
  // the island's dark grey on a light theme, and the login page, which writes out the stone because
  // Tokens.css does not reach it.
  const ALLOWED = {
    'TowerTorch.Header.css': ['#000', '#0000', '#fff', '#ff8389', '#ff832b', '#fcc419', '#6fdc8c', '#3ddbd9', '#1d99f3', '#be95ff', '#ff7eb6', '#a8a8a8'],
    'TowerTorch.Shares.css': ['#ff8389', '#ff832b', '#fcc419', '#6fdc8c', '#3ddbd9', '#1d99f3', '#be95ff', '#ff7eb6', '#d4d4d4', '#ffffff', '#000'],
    'TowerTorch.Pages.css': ['#161616', '#ff6600'],
    'login.css': ['#fcc419', '#161616', '#ffffff'],
    'give.css': ['#fff'],
  };
  for (const rel of SHEETS) {
    let css = plain(rel), prev;
    do { prev = css; css = css.replace(/var\(--[\w-]+,\s*(#[0-9a-f]{3,8}|var\([^()]*\))\)/gi, 'X'); } while (css !== prev);
    css = css.replace(/url\("data:[^"]*"\)/g, 'URL');
    const name = path.basename(rel), allowed = ALLOWED[name] || [];
    const stray = [...new Set([...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase()))].filter((h) => !allowed.includes(h));
    ok(name + ': every surface and ink is a token', stray.length === 0, stray.join(' '));
  }
}

console.log('\nA state chip is the wash of its state under its ink');
{
  const css = SHEETS.map(plain).join('\n');
  const solid = rules(css).filter(({ sel, body }) => /background(-color)?:\s*var\(--tt-(ok|warn|err)(,[^)]*)?\)/.test(body) && /color:\s*var\(--tt-(ok|warn|err)-fg/.test(body));
  ok('no chip, pill or notice is filled solid under the -fg ink', solid.length === 0, solid.map((r) => r.sel.slice(0, 60)).join(' | '));
  // A wash is laid over whatever the chip stands on: the page, a card and a window, dark and light.
  for (const [name, t] of [['dark', DARK], ['light', LIGHT]]) {
    const low = [];
    for (const s of ['ok', 'warn', 'err']) for (const g of ['var(--tt-surface-base)', 'var(--tt-surface-1)', 'var(--tt-surface-window)']) {
      const r = contrast(resolve('var(--tt-' + s + '-ink)', t), resolve('var(--tt-' + s + '-wash)', t), resolve(g, t));
      if (r < 4.5) low.push(s + ' on ' + g + ' ' + r.toFixed(2));
    }
    const nr = contrast(resolve('var(--tt-neutral-ink)', t), resolve('var(--tt-neutral-wash)', t), resolve('var(--tt-surface-window)', t));
    if (nr < 4.5) low.push('neutral ' + nr.toFixed(2));
    ok('every state\'s ink reads at 4.5:1 on its wash, ' + name, low.length === 0, low.join(', '));
  }
  const mw = plain('styles/maintenance.css');
  ok('the maintenance chips take the washes', /\.tt-mw-ok \{ background: var\(--tt-ok-wash\); color: var\(--tt-ok-ink\); \}/.test(mw) &&
    /\.tt-mw-failed \{ background: var\(--tt-err-wash\); color: var\(--tt-err-ink\); \}/.test(mw) && /\.tt-mw-neutral \{ background: var\(--tt-neutral-wash\); color: var\(--tt-neutral-ink\); \}/.test(mw));
  const notice = { tag: 'div', classes: ['upgrade_notice'], attrs: {}, states: {}, html: ['tt-popups-on'] };
  const win = (e, prop) => { const c = candidates('every', e, prop); return c.length ? c[c.length - 1].value.replace(/\s*!important$/, '') : '(none)'; };
  ok('Unraid\'s top notice is the warning\'s wash under its ink', win(notice, 'background') === 'var(--tt-warn-wash)' && win(notice, 'color') === 'var(--tt-warn-ink)', win(notice, 'background'));
}

console.log('\nA disabled control keeps a faint wash, nothing see-through');
for (const rel of SHEETS) {
  const dim = rules(plain(rel)).filter(({ sel, body }) => /(:disabled|disabled\b|-segoff|-locked)/.test(sel) && !/(:not\(:disabled\)|:hover:not)/.test(sel.split(',').pop()) &&
    /opacity:\s*\.\d/.test(body) && !/(switch|toggle|checkbox|\.tt-set-toggle)/.test(sel));
  ok(path.basename(rel) + ': no disabled control is dimmed with opacity', dim.length === 0, dim.map((r) => r.sel.slice(0, 70)).join(' | '));
}
{
  const ink = resolve('var(--tt-disabled-ink)', DARK), card = resolve('var(--tt-surface-1)', DARK);
  ok('the disabled words stay visible but quiet on a dark card', contrast(ink, card) > 1.5 && contrast(ink, card) < 4.5, contrast(ink, card).toFixed(2));
}

console.log('\nA switch keeps 3px of track round its knob');
{
  const sh = plain('sheets/TowerTorch.Shares.css');
  ok('the Unassigned Devices switch, 44px wide with an 18px knob, puts the knob on at 23px', /\.switch-button-background\.checked \.switch-button-button \{ left: 23px !important;/.test(sh));
  ok('and its knob reads the knob tokens', /\.switch-button-button \{[^}]*background: var\(--tt-toggle-knob\) !important; box-shadow: var\(--tt-toggle-knob-shadow\) !important;/.test(sh));
  ok('the reads and writes switch takes the accent\'s ink when on', /i\.toggle\.fa-list \{ left: 23px; background: var\(--tt-shr-accent-text, #161616\); \}/.test(sh));
  const pg = plain('sheets/TowerTorch.Pages.css');
  ok('the syslog filter, 30 by 16, keeps a 10px knob 3px in', /top: 3px !important; left: 3px !important; width: 10px !important; height: 10px !important;/.test(pg) &&
    /input\[type="checkbox"\]:checked::after \{ left: 17px !important;/.test(pg));
}

console.log('\nFields rest on the field wash');
{
  const html = ['tt-tools-on', 'tt-popups-on'];
  const pick = (e, prop) => { const c = candidates('every', Object.assign({ attrs: {}, states: {}, html }, e), prop); return c.length ? c[c.length - 1].value.replace(/\s*!important$/, '') : '(none)'; };
  const input = { tag: 'input', classes: [], attrs: { type: 'text' }, inside: ['#displaybox'] };
  const tools = plain('sheets/TowerTorch.Tools.css');
  ok('a Tools field rests on the wash, sunk into the card', pick(input, 'background') === 'var(--tt-tl-surface2)' && /--tt-tl-surface2: var\(--tt-field-rest\);/.test(tools) &&
    pick(input, 'box-shadow') === 'var(--tt-field-sink)', pick(input, 'background'));
  ok('lifts it under the pointer and on focus', pick(Object.assign({}, input, { states: { hover: true } }), 'background') === 'var(--tt-field-hover)' &&
    pick(Object.assign({}, input, { states: { focus: true } }), 'background') === 'var(--tt-field-focus)');
  const search = { tag: 'input', classes: [], id: 'guiSearchBox', attrs: { type: 'search' }, html: ['tt-popups-on'] };
  ok('the menu search field rests on the wash', pick(search, 'background') === 'var(--tt-field-rest)', pick(search, 'background'));
}

console.log('\nA column head is set in ordinary case');
{
  const head = { tag: 'th', classes: ['tablesorter-header'], inside: ['.tablesorter'], attrs: {}, states: {}, html: ['tt-header-on', 'tt-popups-on', 'tt-page-on'] };
  const pick = (prop) => { const c = candidates('every', head, prop); return c.length ? c[c.length - 1].value.replace(/\s*!important$/, '') : '(none)'; };
  ok('without capitals or tracking', pick('text-transform') === 'none' && pick('letter-spacing') === 'normal', pick('text-transform') + ' ' + pick('letter-spacing'));
  ok('in the muted ink', /--tt-text-dim/.test(pick('color')));
}

console.log('\nThe popups that stay dark on every theme stay dark and readable on a light one');
{
  const light = ['tt-popups-on', 'tt-header-on', 'Theme--white'];
  const pick = (e, prop) => { const c = candidates('every', Object.assign({ attrs: {}, states: {}, html: light }, e), prop); return c.length ? c[c.length - 1].value.replace(/\s*!important$/, '') : '(none)'; };
  const POPS = [
    ['the confirmation window', { tag: 'div', classes: ['sweet-alert'] }, { tag: 'p', classes: [], inside: ['.sweet-alert'], outside: ['.nchan', '.tt-only-loader'] }],
    ['the jQuery UI dialog', { tag: 'div', classes: ['ui-dialog'] }, { tag: 'div', classes: ['ui-dialog-content'], inside: ['.ui-dialog'] }],
    ['the account menu', { tag: 'div', classes: ['bg-popover'] }, { tag: 'div', classes: ['bg-popover'] }],
    ['a context menu', { tag: 'ul', classes: ['dropdown-menu', 'dropdown-context'] }, { tag: 'a', classes: [], inside: ['.dropdown-context'] }],
    ['the hover bubble', { tag: 'div', id: 'tt-tipfloat', classes: [] }, { tag: 'div', id: 'tt-tipfloat', classes: [] }],
  ];
  for (const [name, frame, text] of POPS) {
    const bg = resolve(pick(frame, 'background'), LIGHT), ink = resolve(pick(text, 'color'), LIGHT);
    ok(name + ' stays on the dark window step, its words at 4.5:1', oklabL(bg) < 0.35 && contrast(ink, bg) >= 4.5, pick(frame, 'background') + ' / ' + pick(text, 'color'));
  }
}

console.log('\nThe accent button and a chosen tab catch the light');
{
  const css = SHEETS.map(plain).join('\n');
  const sheen = (re) => rules(css).some(({ sel, body }) => re.test(sel) && /background-image:\s*var\(--tt-light-sheen\)/.test(body) && /var\(--tt-light-halo\)/.test(body));
  ok('the confirmation\'s forward action', sheen(/\.sweet-alert button\.confirm$/));
  ok('a form\'s forward action', sheen(/\.tt-fm-primary:where\(.*\):not\(:disabled\)$/));
  ok('the open tab in the menu bar', sheen(/\.active > a$/));
  ok('a chosen sub-page tab', sheen(/nav\.tabs button\[role="tab"\]\[aria-selected="true"\]$/));
  const halo = resolve('var(--tt-light-halo)', DARK);
  ok('and without the glow they stay as they were', resolve('var(--tt-light-sheen)', DARK) === 'none' && /transparent/.test(halo), halo);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
