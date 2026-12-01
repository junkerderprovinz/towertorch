// A field TowerTorch draws, in a window, on the settings page, in the container form or in the VM
// limits window, rests on GlimStone's field wash with a shade sunk at its top, steps up under the
// pointer and is brightest while it has the keys, with no line round it. The washes are
// translucent, so the words and the hint in a field are measured on the wash laid over the
// window they sit in.
const { candidates, tokens, resolve, withUnraid } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const last = (page, el, prop) => { const c = candidates(page, el, prop); return c.length ? c[c.length - 1] : null; };
const at = (el, states) => Object.assign({}, el, { states });

const FIELDS = [
  ['a field in an editor window', withUnraid('docker'), { tag: 'input', classes: ['tt-in'], attrs: { type: 'text', class: 'tt-in' }, html: ['tt-docker-on'], inside: ['.tt-pop'] }, 'background-color'],
  ['a text field on the settings page', withUnraid('settings'), { tag: 'input', classes: ['tt-set-txt'], attrs: { type: 'text', class: 'tt-set-txt' }, html: ['tt-popups-on'], inside: ['#tt-settings'] }, 'background'],
  ['a dropdown on the settings page', 'settings', { tag: 'span', classes: ['tt-dsel-trigger'], attrs: { class: 'tt-dsel-trigger' }, html: ['tt-popups-on'], inside: ['#tt-settings'], outside: ['.tt-pop', '#tt-vmlim', '.tt-dsel-disabled', '.tt-open'] }, 'background-color'],
  ['a field in the container form', withUnraid('docker'), { tag: 'input', classes: [], attrs: { type: 'text' }, html: ['tt-docker-on', 'tt-on-addct'], inside: ['#canvas'], outside: ['#dialogAddConfig', '.ui-dialog'] }, 'background'],
  ['a dropdown in the container form', 'docker', { tag: 'span', classes: ['tt-dsel-trigger'], attrs: { class: 'tt-dsel-trigger' }, html: ['tt-popups-on', 'tt-docker-on', 'tt-on-addct'], outside: ['.tt-pop', '#tt-settings', '#tt-vmlim', '.tt-dsel-disabled'] }, 'background'],
  ['a dropdown in the VM limits window', 'every', { tag: 'span', classes: ['tt-dsel-trigger'], attrs: { class: 'tt-dsel-trigger' }, html: ['tt-popups-on', 'tt-vms-on'], inside: ['#tt-vmlim'], outside: ['#tt-settings', '.tt-pop'] }, 'background-color'],
];

for (const [what, page, el, prop] of FIELDS) {
  console.log('\n' + what);
  const rest = last(page, at(el, {}), prop), hover = last(page, at(el, { hover: true }), prop);
  const focus = last(page, at(el, { focus: true, 'focus-visible': true }), prop);
  ok('rests on the field wash', !!rest && rest.value === 'var(--tt-field-rest)', rest && rest.selector + ' => ' + rest.value);
  ok('steps up under the pointer', !!hover && hover.value === 'var(--tt-field-hover)', hover && hover.selector + ' => ' + hover.value);
  ok('is brightest while it has the keys', !!focus && focus.value === 'var(--tt-field-focus)', focus && focus.selector + ' => ' + focus.value);
  const sink = last(page, at(el, {}), 'box-shadow');
  ok('with the shade sunk at its top', !!sink && sink.value === 'var(--tt-field-sink)', sink && sink.selector + ' => ' + sink.value);
  const border = candidates(page, at(el, {}), 'border').concat(candidates(page, at(el, {}), 'border-width'));
  const line = border.length ? border.sort((a, b) => (a.important - b.important) || (a.order - b.order)).pop() : null;
  ok('and no line round it', !line || /^(none|0|0px)$/.test(line.value), line && line.selector + ' => ' + line.value);
}

// The keyboard ring of an editor field stays, the one TowerTorch already drew there, over the
// sunk shade the field wears at rest.
console.log('\nThe ring of a focused editor field');
{
  const el = { tag: 'input', classes: ['tt-in'], attrs: { type: 'text', class: 'tt-in' }, html: ['tt-docker-on'], inside: ['.tt-pop'], states: { focus: true, 'focus-visible': true } };
  const ring = last(withUnraid('docker'), el, 'box-shadow');
  ok('it is the accent ink ring', !!ring && /^0 0 0 var\(--tt-focus-ring-width, 2px\) var\(--tt-accent-ink/.test(ring.value), ring && ring.selector + ' => ' + ring.value);
}

// The editor windows stay dark on every theme, so the words and the hint in a field are measured
// on the dark window, at rest and while focused.
console.log('\nThe words in a window field read');
{
  const map = tokens(false), win = resolve('var(--tt-surface-window)', map);
  for (const step of ['--tt-field-rest', '--tt-field-focus']) {
    const fill = resolve(`var(${step})`, map);
    const t = contrast(resolve('var(--tt-text)', map), fill, win), p = contrast(resolve('var(--tt-field-placeholder)', map), fill, win);
    ok(`the value on ${step.slice(5)} reads at 4.5:1`, t >= 4.5, t.toFixed(2) + ':1');
    ok(`the hint on ${step.slice(5)} reads at 4.5:1`, p >= 4.5, p.toFixed(2) + ':1');
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
