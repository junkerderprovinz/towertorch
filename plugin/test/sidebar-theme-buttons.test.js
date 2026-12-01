// Unraid's sidebar themes, azure and gray, style every button a second time under .Theme--sidebar,
// one class heavier than a TowerTorch class, and light it on hover with !important. The real
// <button> elements on the settings page still wear the TowerTorch fill, ink and hover there.
const { candidates, PAGES, resolve, tokens } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

// The rules from webGui/styles/default-base.css that sit inside .Theme--sidebar { ... }.
const SIDEBAR = { name: 'unraid sidebar theme', css: `
.Theme--sidebar button[type="button"]:where(:not(.unapi *)) { border: 1px solid var(--button-border); color: var(--button-text-color); background: none; background-color: var(--button-background); }
.Theme--sidebar button:hover[type="button"]:where(:not(.unapi *)) { border-color: var(--hover-button-border); color: var(--hover-button-text-color); background: none; background-color: var(--hover-button-background) !important; }
` };
const sheets = [SIDEBAR].concat(PAGES.settings);

for (const theme of ['Theme--azure', 'Theme--gray']) {
  console.log('\n' + theme);
  for (const [what, classes] of [['"Choose logo"', ['tt-btn', 'tt-set-xbtn']], ['"Open"', ['tt-btn']]]) {
    const el = { tag: 'button', classes, attrs: { type: 'button' }, states: {}, html: [theme, 'Theme--sidebar', 'tt-popups-on'], inside: ['#tt-settings'] };
    const top = (prop, states) => { const c = candidates(sheets, Object.assign({}, el, { states: states || {} }), prop); return c[c.length - 1]; };
    const bg = top('background-color'), fg = top('color'), bd = top('border');
    ok(what + ' rests on the control step', !!bg && bg.value === 'var(--tt-surface-3)', bg && bg.selector + ' => ' + bg.value);
    ok(what + ' takes the TowerTorch ink', !!fg && fg.value === 'var(--tt-text)', fg && fg.selector + ' => ' + fg.value);
    ok(what + ' draws no line', !!bd && bd.value === 'none', bd && bd.selector + ' => ' + bd.value);
    const hbg = top('background-color', { hover: true }), hfg = top('color', { hover: true });
    ok(what + ' lights in the colour mode under the pointer', !!hbg && /--tt-rb-c/.test(hbg.value) && hbg.important, hbg && hbg.selector + ' => ' + hbg.value);
    ok(what + ' and its words take the colour mode\'s ink', !!hfg && /--tt-rb-ct/.test(hfg.value), hfg && hfg.selector + ' => ' + hfg.value);
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
