// The share settings page rests its fields and dropdowns on GlimStone's field wash, which reads on
// any ground and flips with the theme, lifts it under the pointer and on focus, and writes in the
// theme's ink, so they read on the white and azure pages as on the dark ones. A fixed light grey
// text on a light field disappears.
const { candidates, withUnraid, tokens, resolve } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const page = withUnraid('every');
const html = ['tt-shares-on', 'tt-on-share-detail', 'Theme--white'];
const win = (e, prop) => { const c = candidates(page, e, prop); return c[c.length - 1]; };
const val = (w) => (w ? w.value : '(none)');
const inked = (v) => /^var\(--tt-text, #e[6a]e[6a]e[6a]\)$/.test(v);
const wash = (step) => (v) => v === 'var(--tt-field-' + step + ')';
const DARK = tokens(false), LIGHT = tokens(true);

console.log('\nThe fields follow the theme');
const input = { tag: 'input', classes: [], attrs: { type: 'text' }, inside: ['#displaybox'], html };
{
  ok('a text field writes in the theme\'s ink', inked(val(win(input, 'color'))), val(win(input, 'color')));
  ok('rests on the field wash', wash('rest')(val(win(input, 'background'))), val(win(input, 'background')));
  ok('sunk a little into the card', val(win(input, 'box-shadow')) === 'var(--tt-field-sink)', val(win(input, 'box-shadow')));
  ok('lifts the wash under the pointer', wash('hover')(val(win(Object.assign({}, input, { states: { hover: true } }), 'background'))));
  ok('and to its brightest on focus, without a ring', wash('focus')(val(win(Object.assign({}, input, { states: { focus: true } }), 'background'))) &&
    val(win(Object.assign({}, input, { states: { focus: true } }), 'outline')) === 'none');
  const dd = { tag: 'span', classes: ['ui-dropdownchecklist'], inside: ['#displaybox'], html };
  ok('the disk picker takes the same wash', wash('rest')(val(win(dd, 'background-color'))), val(win(dd, 'background-color')));
  const ddText = { tag: 'span', classes: ['ui-dropdownchecklist-text'], inside: ['#displaybox'], outside: ['.ui-dropdownchecklist-item'], html };
  ok('and the same ink', inked(val(win(ddText, 'color'))));
  const trig = { tag: 'span', classes: ['tt-sel-trigger'], inside: ['#displaybox', '.tt-sel'], outside: ['.tt-open', '.tt-sel-disabled'], html };
  ok('a single-select at rest too', wash('rest')(val(win(trig, 'background'))) && inked(val(win(trig, 'color'))), val(win(trig, 'background')));
  const focused = Object.assign({}, trig, { states: { 'focus-visible': true } });
  ok('and on the focus wash under the keyboard', wash('focus')(val(win(focused, 'background'))), val(win(focused, 'background')));
  const off = Object.assign({}, trig, { inside: ['#displaybox', '.tt-sel', '.tt-sel-disabled'], outside: ['.tt-open'] });
  ok('a disabled one keeps a faint wash with its words at 38%, nothing see-through',
    val(win(off, 'background')) === 'var(--tt-disabled-wash)' && val(win(off, 'color')) === 'var(--tt-disabled-ink)' && !win(off, 'opacity'),
    val(win(off, 'background')) + ' ' + val(win(off, 'color')));
}

console.log('\nThe ink reads on every field step, on both ramps');
{
  // A field stands on the form's card, so each wash is laid over the card first.
  for (const [name, t] of [['dark', DARK], ['light', LIGHT]]) {
    const card = resolve('var(--tt-surface-1)', t), ink = resolve('var(--tt-text)', t);
    const low = ['rest', 'hover', 'focus'].map((s) => [s, contrast(ink, resolve('var(--tt-field-' + s + ')', t), card)]).filter(([, r]) => r < 4.5);
    ok('the ' + name + ' ink reads at 4.5:1 on the field at rest, under the pointer and focused', low.length === 0, low.map(([s, r]) => s + ' ' + r.toFixed(2)).join(', '));
  }
}

console.log('\nAn empty-state notice is quiet and still readable');
{
  // "Keine nicht zugewiesenen Geräte" and the like stand bare in the muted ink, on the page ground
  // or on a card.
  const muted = { tag: 'span', classes: ['tt-muted'], inside: ['#displaybox'], html: ['tt-shares-on'] };
  ok('with no pill behind it', val(win(muted, 'background')) === 'none', val(win(muted, 'background')));
  const mc = val(win(muted, 'color'));
  for (const [name, t] of [['dark', DARK], ['light', LIGHT]]) {
    const ink = resolve(mc, t);
    const low = ['var(--tt-surface-base)', 'var(--tt-surface-1)'].map((g) => contrast(ink, resolve(g, t))).filter((r) => r < 4.5);
    ok('it reads at 4.5:1 on the ' + name + ' ground and card', low.length === 0, ink + ' ' + low.map((r) => r.toFixed(2)).join(', '));
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
