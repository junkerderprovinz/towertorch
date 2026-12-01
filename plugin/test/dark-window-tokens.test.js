// TowerTorch's own windows, .tt-pop, .tt-win and .tt-menu, stay dark on a white or azure
// page, so the tokens inside them must read as on a dark theme. A custom property mixed
// on <html> is inherited as the finished colour, so re-pinning --tt-text in the window
// does not reach --tt-hover-wash: every token that derives from a flipped one has to be
// mixed again in the window.
//
// The values are resolved the way a browser does: <html> computes its tokens with the
// light override on top, the window declares its own, and the rest is inherited.
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve, parseRules } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

// Header.css declares a few dark surfaces on :root that the light override also flips.
const rootDark = {};
for (const r of parseRules(fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Header.css'), 'utf8'))) {
  if (r.selector.trim() === ':root') for (const d of r.decls) if (d.prop.startsWith('--')) rootDark[d.prop] = d.value;
}
const dark = Object.assign({}, rootDark, tokens(false));
const light = Object.assign({}, rootDark, tokens(true));
const computed = (map) => { const out = {}; for (const k of Object.keys(map)) out[k] = resolve(map[k], map); return out; };
const darkHtml = computed(dark), lightHtml = computed(light);

const windowDecls = {};
let islandSel = '';
for (const r of parseRules(fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Tokens.css'), 'utf8'))) {
  if (/prefers-contrast/.test(r.media)) continue;
  if (r.selector.replace(/\s+/g, ' ').trim().startsWith('.tt-pop, .tt-menu, .tt-win, .tt-rowmenu')) { islandSel = r.selector; for (const d of r.decls) if (d.prop.startsWith('--')) windowDecls[d.prop] = d.value; }
}
function inWindow(htmlComputed) {
  const scope = Object.assign({}, htmlComputed, windowDecls);
  const out = Object.assign({}, htmlComputed);
  for (const k of Object.keys(windowDecls)) out[k] = resolve(windowDecls[k], scope);
  return out;
}
const lightWin = inWindow(lightHtml), darkWin = inWindow(darkHtml);

console.log('\nThe resolver');
{
  const html = computed({ '--t': '#fff', '--w': 'mix(var(--t))' });
  const scope = Object.assign({}, html, { '--t': '#000' });
  ok('a derived token keeps the value <html> computed when only its source is re-pinned', resolve('var(--w)', scope) === 'mix(#fff)');
}

console.log('\nInside a window on a light theme every token reads as on a dark one');
const flipped = Object.keys(light).filter((k) => light[k] !== dark[k]);
const derived = Object.keys(dark).filter((k) => !flipped.includes(k) && darkHtml[k] !== lightHtml[k]);
ok('the light override flips the text tokens at all', flipped.includes('--tt-text-chip') && flipped.includes('--tt-text'));
for (const k of flipped.concat(derived)) {
  ok(`${k}`, lightWin[k] === darkHtml[k], `${lightWin[k]} in the window, ${darkHtml[k]} on a dark theme`);
}
ok('on a dark theme the window changes nothing', Object.keys(windowDecls).every((k) => darkWin[k] === darkHtml[k]),
  Object.keys(windowDecls).filter((k) => darkWin[k] !== darkHtml[k]).join(', '));

// The Startplan window on a white theme in the reactive mode: resting chips and buttons
// sit on the translucent chip grey over the window and take --tt-text-chip.
console.log('\nThe Startplan window, white theme, reactive rest');
const { rgba, contrast } = require('./colour');
// the window's own surface, the lighter of the two a control stands on and so the harder one for light ink
const WIN = rgba(resolve('var(--tt-surface-window)', lightWin));
{
  const html = ['tt-docker-on', 'tt-shares-rbneutral', 'Theme--white'];
  const CTLS = { 'a resting day chip': ['tt-day'], '"+ Zeitplan"': ['tt-btn'], '"Speichern"': ['tt-btn', 'tt-btn-primary'] };
  for (const [what, classes] of Object.entries(CTLS)) {
    const el = { tag: 'span', classes, attrs: { class: classes.join(' ') }, states: {}, html };
    const top = (prop) => { const c = candidates('docker', el, prop).filter((x) => /\.tt-pop/.test(x.selector)); return c[c.length - 1]; };
    const bg = top('background') || top('background-color'), fg = top('color');
    const r = bg && fg ? contrast(resolve(fg.value, lightWin), resolve(bg.value, lightWin), WIN) : 0;
    ok(`${what} reads at 4.5:1`, r >= 4.5, `${fg && resolve(fg.value, lightWin)} on ${bg && bg.value} = ${r.toFixed(2)}:1`);
  }
  // A field's ink competes with Unraid's input[type="text"]:where(...), which paints the white
  // theme's #1d1b1b and outweighs a single class, so its rules take part here.
  const { withUnraid } = require('./cascade');
  const FIELD = { rest: resolve('var(--tt-field-rest)', lightWin), focus: resolve('var(--tt-field-focus)', lightWin) };
  for (const [what, type, states, fill] of [['the max./Std. field', 'number', {}, FIELD.rest], ['the CPU field', 'text', {}, FIELD.rest], ['a focused field', 'text', { focus: true }, FIELD.focus]]) {
    const el = { tag: 'input', classes: ['tt-in'], attrs: { type }, states, html, inside: ['.tt-pop'] };
    const c = candidates(withUnraid('docker'), el, 'color'), fg = c[c.length - 1];
    const r = fg ? contrast(resolve(fg.value, lightWin), fill, WIN) : 0;
    ok(`${what} reads at 4.5:1`, r >= 4.5, `${fg.sheet}: ${fg.selector} => ${resolve(fg.value, lightWin)}, ${r.toFixed(2)}:1`);
  }
}

// CA's Statistics, Credits and Change Log panel is a window surface on every theme, and its text
// reads --tt-text-chip, which the white theme flips dark.
console.log('\nThe CA changelog panel, white theme');
{
  const inIsland = /#alternateView \.alternateViewContent/.test(islandSel);
  ok('the panel is part of the dark island', inIsland);
  const scope = inIsland ? lightWin : lightHtml;
  const PANEL = resolve('var(--tt-surface-window)', scope);
  const html = ['tt-popups-on', 'Theme--white'];
  for (const [what, tag, classes] of [['a changelog line', 'li', []], ['a statistics label', 'td', ['ca_table']]]) {
    const el = { tag, classes, attrs: {}, states: {}, html, inside: ['#alternateView', '.alternateViewContent'] };
    const c = candidates('every', el, 'color'), fg = c[c.length - 1];
    const r = fg ? contrast(resolve(fg.value, scope), PANEL) : 0;
    ok(`${what} reads at 4.5:1`, r >= 4.5, `${fg && fg.selector} => ${fg && resolve(fg.value, scope)}, ${r.toFixed(2)}:1`);
  }
}

// A window's field labels stand on the window and its placeholders in the fields, at rest and
// focused. Both carry information, so both read at 4.5:1 on every theme.
console.log('\nWindow labels and placeholders');
{
  for (const [theme, scope, html] of [['dark', darkWin, ['tt-docker-on']], ['white', lightWin, ['tt-docker-on', 'Theme--white']]]) {
    const win = resolve('var(--tt-surface-window)', scope);
    const lbl = { tag: 'span', classes: ['tt-pop-lbl'], attrs: {}, states: {}, html, inside: ['.tt-pop'] };
    const c = candidates('docker', lbl, 'color'), fg = c[c.length - 1];
    const r = fg ? contrast(resolve(fg.value, scope), win) : 0;
    ok(`${theme}: a label on the window reads at 4.5:1`, r >= 4.5, `${fg && fg.selector} => ${fg && resolve(fg.value, scope)}, ${r.toFixed(2)}:1`);
    // The resolver leaves pseudo-elements out, so the placeholder rules are read directly.
    const rules = parseRules(fs.readFileSync(path.join(DIR, 'styles/docker.css'), 'utf8')).filter((x) => /\.tt-(in|pop[^-])[^,{]*::placeholder|\.tt-pop input::placeholder/.test(x.selector));
    const decl = rules.length ? rules[rules.length - 1].decls.find((d) => d.prop === 'color') : null;
    const p = decl && resolve(decl.value, scope);
    for (const [state, fill] of [['at rest', resolve('var(--tt-field-rest)', scope)], ['focused', resolve('var(--tt-field-focus)', scope)]]) {
      const rp = p ? contrast(p, fill, win) : 0;
      ok(`${theme}: a placeholder in a field ${state} reads at 4.5:1`, rp >= 4.5, `${p} on ${fill}, ${rp.toFixed(2)}:1`);
    }
  }
}

console.log('\nThe field in a question window, such as "Neuer Ordner"');
{
  const rule = parseRules(fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Tokens.css'), 'utf8')).find((x) => /\.tt-win \.tt-win-in::placeholder/.test(x.selector));
  const decl = rule && rule.decls.find((d) => d.prop === 'color');
  ok('its placeholder takes the placeholder token rather than Unraid\'s link colour', decl && decl.important && /--tt-field-placeholder/.test(decl.value), decl && decl.value);
  for (const [theme, scope] of [['dark', darkWin], ['white', lightWin]]) {
    const p = decl && resolve(decl.value, scope), win = resolve('var(--tt-surface-window)', scope);
    for (const [state, fill] of [['at rest', resolve('var(--tt-field-rest)', scope)], ['focused', resolve('var(--tt-field-focus)', scope)]]) {
      const rp = p ? contrast(p, fill, win) : 0;
      ok(`${theme}: it reads at 4.5:1 on the field ${state}`, rp >= 4.5, `${p} on ${fill}, ${rp.toFixed(2)}:1`);
    }
  }
}

console.log('\nA settings card, dark on a light theme');
for (const theme of ['Theme--white', 'Theme--azure']) {
  const card = { tag: 'div', classes: ['tt-set-card'], inside: ['#tt-settings'], html: [theme] };
  const chip = candidates('settings', card, '--tt-text-chip').pop();
  ok(theme + ': a grey chip inside it keeps the light ink', chip && resolve(chip.value, darkHtml) === darkHtml['--tt-text-chip'], chip && chip.value);
  // A lock line's "Folgt", a hint, the colour mode's groove and an off switch sit on the dark
  // card, not on the page.
  for (const tok of ['--tt-text-dim', '--tt-text-hint', '--tt-surface-base', '--tt-surface-3', '--tt-toggle-track-off']) {
    const got = candidates('settings', card, tok).pop();
    ok(theme + ': ' + tok + ' keeps its dark-theme value', got && resolve(got.value, darkHtml) === darkHtml[tok], got && got.value);
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
