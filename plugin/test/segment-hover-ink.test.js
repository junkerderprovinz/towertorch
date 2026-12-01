// A chosen segment keeps its accent fill and the accent's ink under the pointer, wherever a
// selector stands: the settings page, the Docker page and the view selector in the gear menu, there
// also on Unraid's sidebar themes, which light every button again on hover. An idle segment still
// lifts its words to the full text. The fill and the words are measured against each other.
const fs = require('fs');
const path = require('path');
const { DIR, PAGES, candidates, tokens, resolve, cmp } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const order = (a, b) => (a.important - b.important) || cmp(a.spec, b.spec) || (a.order - b.order);
// The fill as the browser paints it: the background shorthand and the colour longhand compete.
function top(page, e, prop) {
  const props = prop === 'background-color' ? ['background', 'background-color'] : [prop];
  const c = [].concat(...props.map((p) => candidates(page, e, p))).sort(order);
  return c.length ? c[c.length - 1] : null;
}
const SIDEBAR = { name: 'unraid sidebar theme', css: `
.Theme--sidebar button[type="button"]:where(:not(.unapi *)) { border: 1px solid var(--button-border); color: var(--button-text-color); background: none; background-color: var(--button-background); }
.Theme--sidebar button:hover[type="button"]:where(:not(.unapi *)) { border-color: var(--hover-button-border); color: var(--hover-button-text-color); background: none; background-color: var(--hover-button-background) !important; }
` };
// The settings page's whole <style> string: cascade.js stops reading it at the first comment line
// that ends in a semicolon.
const settingsJs = fs.readFileSync(path.join(DIR, 'scripts/settings.js'), 'utf8');
const styleAt = settingsJs.indexOf('st.textContent =');
const STYLE = { name: 'settings.js <style>', css: (settingsJs.slice(styleAt, settingsJs.indexOf('";\n', styleAt) + 1).match(/"(?:[^"\\]|\\.)*"/g) || []).map((x) => JSON.parse(x)).join('\n') };
const SETTINGS = PAGES.settings.map((f) => (f === 'scripts/settings.js' ? STYLE : f));
const FILL = /^var\(--tt-rb-c, var\(--tt-accent/;
const INK = /^var\(--tt-rb-ct, var\(--tt-accent-text/;

const PLACES = [
  ['on the settings page', SETTINGS, { tag: 'span', attrs: { role: 'radio' }, html: ['tt-popups-on'], inside: ['#tt-settings', '.tt-set-mode', '.tt-seg'], outside: ['.tt-menu', '.tt-set-disabled'] }, 'var(--tt-hover)'],
  ['on the Docker page', PAGES.docker, { tag: 'span', attrs: { role: 'radio' }, html: ['tt-docker-on'], inside: ['.tt-seg'], outside: ['.tt-menu', '#tt-settings', '.tt-set-mode'] }],
  ['in the gear menu', PAGES.docker, { tag: 'button', attrs: { type: 'button' }, html: ['tt-docker-on'], inside: ['.tt-menu', '.tt-set-mode', '.tt-seg'], outside: ['#tt-settings'] }, 'var(--tt-hover-raised)'],
  ['in the gear menu on the azure theme', [SIDEBAR].concat(PAGES.docker), { tag: 'button', attrs: { type: 'button' }, html: ['tt-docker-on', 'Theme--azure', 'Theme--sidebar'], inside: ['.tt-menu', '.tt-set-mode', '.tt-seg'], outside: ['#tt-settings'] }, 'var(--tt-hover-raised)'],
];

for (const [where, page, base, idleGround] of PLACES) {
  console.log('\n' + where[0].toUpperCase() + where.slice(1));
  const seg = (classes, states) => Object.assign({}, base, { classes, states, attrs: Object.assign({ class: classes.join(' ') }, base.attrs) });
  for (const states of [{}, { hover: true }]) {
    const e = seg(['tt-seg-btn', 'tt-seg-on'], states), bg = top(page, e, 'background-color'), fg = top(page, e, 'color');
    const when = states.hover ? 'under the pointer' : 'at rest';
    ok(`the chosen segment keeps the accent fill ${when}`, !!bg && FILL.test(bg.value), bg && bg.selector + ' => ' + bg.value);
    ok(`and the accent's ink ${when}`, !!fg && INK.test(fg.value), fg && fg.selector + ' => ' + fg.value);
  }
  const idle = top(page, seg(['tt-seg-btn'], { hover: true }), 'color');
  ok('an idle segment lifts its words to the full text under the pointer', !!idle && /^var\(--tt-(text|txt)\b/.test(idle.value), idle && idle.selector + ' => ' + idle.value);
  if (idleGround) {
    const g = top(page, seg(['tt-seg-btn'], { hover: true }), 'background-color');
    ok('and stands on the hover ground', !!g && g.value === idleGround, g && g.selector + ' => ' + g.value);
  }
  const line = top(page, seg(['tt-seg-btn', 'tt-seg-on'], { hover: true }), 'border');
  ok('no line is drawn round a segment', !line || /^(none|0)$/.test(line.value), line && line.selector + ' => ' + line.value);
}

console.log('\nThe ink reads on the fill');
for (const light of [false, true]) {
  const map = tokens(light);
  const r = contrast(resolve('var(--tt-rb-ct, var(--tt-accent-text, #161616))', map), resolve('var(--tt-rb-c, var(--tt-accent))', map));
  ok(`${light ? 'light' : 'dark'}: the chosen segment's words at 4.5:1 on its fill`, r >= 4.5, r.toFixed(2) + ':1');
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
