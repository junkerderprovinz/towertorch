// A quiet button that rests on the raised hover step fills with the accent under the pointer.
// Where the accent stands within 1.08:1 of that step, TTTheme.accentRaised moves
// it in OKLab the way the ramp goes, deeper on light and lighter on dark, just far enough, and
// leaves every other accent as it is. The token sheet reads the result per ramp.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const { contrast, oklabL } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
global.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.document = { documentElement: { classList: { contains: () => false } }, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }), querySelectorAll: () => [], querySelector: () => null, addEventListener() {} };
global.window = { localStorage: global.localStorage, document: global.document, setTimeout, clearTimeout };
global.location = { pathname: '/Settings/TowerTorch', search: '' };
global.navigator = { language: 'en' };
global.fetch = () => new Promise(() => {});
require(path.join(DIR, 'scripts', 'tt-theme.js'));
const T = global.window.TTTheme;

// The raised hover step of each ramp, as Tokens.css draws it for an accent.
const step = (hex, l) => `oklab(from ${hex} ${l} calc(a * 0.22) calc(b * 0.22))`;
const PRESETS = ['#FCC419', '#1D99F3', '#6FDC8C', '#FF8389', '#BE95FF', '#FF832B', '#3DDBD9', '#FF7EB6'];
const sweep = [];
for (let h = 0; h < 360; h += 15) for (const l of [0.25, 0.45, 0.65, 0.85, 0.95]) {
  const c = require('./colour').rgba(`oklch(${l} 0.12 ${h})`);
  sweep.push('#' + c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase());
}

console.log('\nEvery accent stands 1.08:1 off the step it rests on');
{
  const low = [];
  for (const hex of PRESETS.concat(sweep)) {
    const r = T.accentRaised(hex);
    const light = r.light || hex, dark = r.dark || hex;
    if (contrast(light, step(hex, 0.86)) < 1.079) low.push(hex + ' light ' + contrast(light, step(hex, 0.86)).toFixed(3));
    for (const l of [0.41, 0.405]) if (contrast(dark, step(hex, l)) < 1.079) low.push(hex + ' dark ' + contrast(dark, step(hex, l)).toFixed(3));
  }
  ok('on the light, dark and OLED ramps', low.length === 0, low.slice(0, 6).join(', '));
}

console.log('\nOnly the accents that stand too close move, and only a little');
{
  const sun = T.accentRaised('#FCC419');
  ok('Sunflower moves on the light ramp', !!sun.light, JSON.stringify(sun));
  ok('by about 0.009 in OKLab lightness', !!sun.light && Math.abs((oklabL('#FCC419') - oklabL(sun.light)) - 0.009) < 0.003, sun.light && (oklabL('#FCC419') - oklabL(sun.light)).toFixed(4));
  ok('and stays itself on the dark ramp', !sun.dark);
  const moved = PRESETS.slice(1).filter((h) => { const r = T.accentRaised(h); return r.light || r.dark; });
  ok('no other preset moves', moved.length === 0, moved.join(', '));
  const r = T.accentRaised('#FCC419');
  ok('the ink stays the accent\'s own', T.idealText(r.light) === T.idealText('#FCC419'), T.idealText(r.light));
}

console.log('\nThe page carries it per ramp');
{
  const props = {};
  const style = { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } };
  T.paintAccentInks(style, '#FCC419');
  ok('paintAccentInks stamps the light ramp\'s raised fill', props['--tt-accent-raised-light'] === T.accentRaised('#FCC419').light, JSON.stringify(props));
  T.paintAccentInks(style, '#1D99F3');
  ok('and takes it away for an accent that needs none', !('--tt-accent-raised-light' in props) && !('--tt-accent-raised-dark' in props));
  const css = fs.readFileSync(path.join(DIR, 'sheets', 'TowerTorch.Tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok('the dark ramp reads the dark value, falling back to the accent', /html \{[^}]*--tt-accent-raised: var\(--tt-accent-raised-dark, var\(--tt-accent\)\);/.test(css));
  ok('the light themes read the light value', /html\.Theme--white,\s*html\.Theme--azure \{[^}]*--tt-accent-raised: var\(--tt-accent-raised-light, var\(--tt-accent\)\);/.test(css));
  ok('TowerTorch\'s dark windows read the dark value again', /\.tt-pop, \.tt-menu, \.tt-win, [^{]*\{[^}]*--tt-accent-raised: var\(--tt-accent-raised-dark, var\(--tt-accent\)\);/.test(css));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
