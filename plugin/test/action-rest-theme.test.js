// A row action at rest with the action colours off and an unused limit gear sit on the theme's
// surface grey and its text colour, so on a white or azure page they are light chips rather than
// dark slabs, and a greyed placeholder wears the disabled wash and ink, which follow the theme too.
// That holds for the inline paint tintAct() and gearFill() write and for every sheet rule that can
// reach the button.
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens: tokenMap, resolve } = require('./cascade');
const { rgba, contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

function grabFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const LITERAL = /^#[0-9a-f]{3,8}$/i;

// A colour's luma on a white page, so a translucent wash counts as the colour it shows.
const luma = (c) => { const [r, g, b, a] = rgba(c); const m = (x) => x * a + 255 * (1 - a); return 0.299 * m(r) + 0.587 * m(g) + 0.114 * m(b); };
const lightSurface = resolve('var(--tt-surface-3)', tokenMap(true));
ok('the light theme turns --tt-surface-3 light', luma(lightSurface) > 200, lightSurface);

function button(classes) {
  const b = { cls: new Set(classes), css: {} };
  b.classList = { contains: (c) => b.cls.has(c) };
  b.style = { setProperty: (k, v) => { b.css[k] = v; }, removeProperty: (k) => { delete b.css[k]; } };
  b.querySelector = () => null;
  return b;
}
const store = (s) => ({ getItem: (k) => (k in s ? s[k] : null) });
const docker = read('scripts/docker.js'), vms = read('scripts/vms.js');
const TINT = {
  Docker: (ls) => new Function('localStorage', 'window', 'RB_PAL', 'RB_OFFSET',
    'function themingOn() { return true; } function ttPalActive(p) { return p; } function effc() { return "#FCC419"; } function idealText() { return "#161616"; }' +
    grabFn(docker, 'tintAct') + 'return tintAct;')(ls, {}, ['#FF8389'], 0),
  VMs: (ls) => new Function('window', 'RB_OFFSET', 'store',
    'function ls(k) { return store.getItem(k); } function vmPalActive() { return ["#FF8389"]; } function ttAccent() { return "#FCC419"; } function ttIdeal() { return "#161616"; }' +
    grabFn(vms, 'tintAct') + 'return tintAct;')({}, 0, ls),
};

console.log('\nThe inline paint');
for (const [area, tint] of Object.entries(TINT)) {
  const btns = [button(['tt-actbtn']), button(['tt-actbtn', 'tt-actoff'])];
  tint(store({ 'tt.actcolors': '0' }))({ querySelectorAll: () => btns });
  ok(`${area}: an action with the colours off rests on the surface token`, /^var\(--tt-surface-3,/.test(btns[0].css.background || ''), btns[0].css.background);
  ok(`${area}: with ink from the text token`, /^var\(--tt-text,/.test(btns[0].css.color || ''), btns[0].css.color);
  if (area === 'VMs') continue;   // a VM row has no placeholder, its menu leaves out what does not apply
  ok(`${area}: a greyed placeholder wears the disabled wash`, btns[1].css.background === 'var(--tt-disabled-wash)', btns[1].css.background);
  ok(`${area}: with the disabled ink`, btns[1].css.color === 'var(--tt-disabled-ink)', btns[1].css.color);
}

// An unused limit gear rests like an action with its colours off; a fixed grey there is the
// same dark slab on a light page.
console.log('\nAn unused limit gear');
{
  const GEAR = {
    Docker: new Function('localStorage', 'function themingOn() { return true; } function effc() { return "#FCC419"; } function idealText() { return "#161616"; }' + grabFn(docker, 'gearFill') + 'return gearFill;')(store({})),
    VMs: new Function('store', 'function ls(k) { return store.getItem(k); } function ttAccent() { return "#FCC419"; } function ttIdeal() { return "#161616"; }' + grabFn(vms, 'vmGearFill') + 'return vmGearFill;')(store({})),
  };
  for (const [area, fill] of Object.entries(GEAR)) {
    const off = button(['tt-limbtn']), on = button(['tt-limbtn']);
    fill(off, false, 'cpu'); fill(on, true, 'cpu');
    ok(`${area}: it rests on the surface token`, /^var\(--tt-surface-3,/.test(off.css.background || ''), off.css.background);
    ok(`${area}: with ink from the text token`, /^var\(--tt-text,/.test(off.css.color || ''), off.css.color);
    ok(`${area}: a set gear still carries the accent`, on.css.background === '#FCC419', on.css.background);
  }
}

// tintAct paints every action inline, and the reactive mode's own rules come with
// !important, so a plain :hover background in a sheet never shows; the wash in Tokens.css is
// the hover.
console.log('\nNo dead hover rules');
for (const f of ['styles/docker.css', 'sheets/TowerTorch.VmTab.css']) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
  const dead = (css.match(/[^{}]*\.tt-actbtn:hover\s*\{[^}]*\}/g) || []).filter((r) => /background/.test(r) && !/rbneutral/.test(r));
  ok(`${f}: no background on .tt-actbtn:hover that the inline paint always beats`, dead.length === 0, dead.join(' | ').trim());
}

console.log('\nThe sheets');
for (const page of ['docker', 'every']) {
  for (const classes of [['tt-actbtn'], ['tt-actbtn', 'tt-actoff']]) {
    const el = { tag: 'span', classes, attrs: { class: classes.join(' ') }, states: {} };
    for (const prop of ['background', 'color']) {
      const lit = candidates(page, el, prop).filter((c) => LITERAL.test(c.value.trim()));
      ok(`${page} page: no rule gives a resting ${classes.length > 1 ? 'placeholder' : 'action'} a fixed ${prop}`, lit.length === 0, lit.map((c) => c.selector + ' => ' + c.value).join(' | '));
    }
  }
}

// A placeholder is a disabled control, so it is drawn by its wash and ink rather than dimmed. The
// Docker folder tile keeps one for a WebUI that waits for its container, a row's bar has none.
console.log('\nA greyed placeholder in the sheets');
for (const [page, ctx] of [['docker', { html: ['tt-docker-on'], outside: ['.tt-actbar'] }]]) {
  const el = Object.assign({ tag: 'span', classes: ['tt-actbtn', 'tt-actoff'], attrs: { class: 'tt-actbtn tt-actoff' }, states: {} }, ctx);
  const last = (prop) => { const c = candidates(page, el, prop); return c.length ? c[c.length - 1].value : null; };
  ok(`${page} page: it is not see-through`, !candidates(page, el, 'opacity').some((c) => c.value.trim() !== '1'), candidates(page, el, 'opacity').map((c) => c.selector + ' => ' + c.value).join(' | '));
  ok(`${page} page: it rests on the disabled wash`, last('background') === 'var(--tt-disabled-wash)', last('background'));
  ok(`${page} page: in the disabled ink`, last('color') === 'var(--tt-disabled-ink)', last('color'));
}

// In the rainbow and flag modes gearFill() leaves an unused gear to the sheets, so the sheets
// decide what it rests on: the white theme's surface with its ink, not a dark slab with dark ink.
console.log('\nAn unused limit gear in the sheets, white theme');
{
  const map = tokenMap(true);
  const CASES = {
    'Docker, rainbow': { html: ['Theme--white', 'tt-docker-on', 'tt-popups-on'] },
    'Docker, flag': { html: ['Theme--white', 'tt-docker-on', 'tt-popups-on', 'tt-flagmode'] },
    'VMs, rainbow': { html: ['Theme--white', 'tt-vms-on', 'tt-vm-rainbow'], inside: ['#kvm_list'] },
  };
  for (const [what, ctx] of Object.entries(CASES)) {
    const el = Object.assign({ tag: 'span', classes: ['tt-limbtn', 'tt-lim-cpu'], attrs: { class: 'tt-limbtn tt-lim-cpu' }, states: {} }, ctx);
    const win = (prop) => { const c = candidates(what.startsWith('VMs') ? 'every' : 'docker', el, prop); return c[c.length - 1]; };
    const bg = resolve(win('background').value, map), fg = resolve(win('color').value, map);
    const r = contrast(fg, bg, resolve('var(--tt-surface-1)', map));
    ok(`${what}: it rests on a light surface`, luma(bg) > 200, bg);
    ok(`${what}: its ink reads at 4.5:1`, r >= 4.5, `${fg} on ${bg} = ${r.toFixed(2)}:1`);
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
