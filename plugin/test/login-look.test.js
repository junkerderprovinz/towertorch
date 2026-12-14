// The login page takes its look from the tt.* settings the engine keeps for every browser, so a
// browser that clears its storage or never opened the interface still sees the chosen accent,
// shape and colour mode; the browser's own keys only fill what the engine does not have.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

function run(server, stored) {
  const style = {}, attrs = {}, classes = new Set();
  const root = {
    style: { setProperty: (k, v) => { style[k] = v; } },
    setAttribute: (k, v) => { attrs[k] = v; },
    classList: { toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); } },
  };
  const window = { TT_LOGIN_UI: server };
  const localStorage = { getItem: (k) => (k in stored ? stored[k] : null) };
  const document = { documentElement: root, addEventListener() {}, getElementById: () => null };
  new Function('window', 'localStorage', 'document', read('scripts/login.js'))(window, localStorage, document);
  return { style, attrs, classes };
}

console.log('\nThe engine\'s settings win over an empty browser');
{
  const r = run({ 'tt.accent': '#fcef19', 'tt.badgeshape': 'soft', 'tt.rbmode': 'active' }, {});
  ok('the accent comes from the engine', r.style['--tt-accent'] === '#fcef19', r.style['--tt-accent']);
  ok('so does the shape', r.attrs['data-tt-shape'] === 'soft', r.attrs['data-tt-shape']);
  ok('the reactive mode rests the button grey', r.classes.has('tt-reactive'));
}

console.log('\nThe ground tone comes along');
{
  const r = run({ 'tt.tone': '#1d99f3', 'tt.tonestrength': 'strong' }, {});
  ok('a picked tone is set on the page', r.style['--tt-tone'] === '#1d99f3', r.style['--tt-tone']);
  ok('with its strength', r.attrs['data-tt-tone'] === 'strong', r.attrs['data-tt-tone']);
  const f = run({ 'tt.tone': '' }, {});
  ok('an empty tone leaves the stone on the accent, at the soft strength', !('--tt-tone' in f.style) && f.attrs['data-tt-tone'] === 'soft');
  const bad = run({ 'tt.tone': 'blue', 'tt.tonestrength': 'loud' }, {});
  ok('anything but a colour and a known strength reads as the default', !('--tt-tone' in bad.style) && bad.attrs['data-tt-tone'] === 'soft');
  const css = read('styles/login.css');
  ok('the sheet keys the strength off data-tt-tone', /html\[data-tt-tone="neutral"\] \{ --tt-tone-strength: 0; \}/.test(css) && /html\[data-tt-tone="strong"\] \{ --tt-tone-strength: 3; \}/.test(css));
}

console.log('\nThe browser fills what the engine lacks');
{
  const r = run({}, { 'tt.accent': '#1d99f3', 'tt.badgeshape': 'square' });
  ok('a stored accent still applies', r.style['--tt-accent'] === '#1d99f3');
  ok('a stored shape still applies', r.attrs['data-tt-shape'] === 'square');
  ok('the active colour mode is the default', !r.classes.has('tt-reactive'));
}

console.log('\nThe page carries the engine\'s settings');
{
  const php = read('include/login-head.php');
  ok('login-head.php reads ui_settings from config.json', /config\.json/.test(php) && /\['ui_settings'\]/.test(php));
  ok('and writes them as TT_LOGIN_UI before the script', php.indexOf('TT_LOGIN_UI') > 0 && php.indexOf('TT_LOGIN_UI') < php.indexOf('scripts/login.js'));
  ok('only the look and the label mode, no other setting', /tt\\\.\(theming\|accent\|tone\|tonestrength\|badgeshape\|rbmode\|labels\\\.buttons\|brand\\\.\[a-z\]\+\)/.test(php));
  const js = read('scripts/login.js');
  ok('signing in wears the sign-in glyph and setting the password the key', /"login": "SignIn"/.test(js) && /"anmelden": "SignIn"/.test(js) && /"set password": "Key"/.test(js) && /GLYPHS = \{ SignIn: \["0 0 14 14"/.test(js));
  ok('the label mode decides what the button shows', /root\.setAttribute\("data-tt-labels"/.test(js) && /html\[data-tt-labels="text"\] body #login \.tt-lb-g \{ display: none; \}/.test(read('styles/login.css')));
  const css = read('styles/login.css');
  ok('the sheet rests the reactive button on the raised step', /html\.tt-reactive body #login \.form button:not\(:hover\):not\(:focus-visible\) \{ background: var\(--tt-raised\); color: var\(--tt-text\); \}/.test(css));
  // As everywhere else, a reactive button keeps its width and its words open inside it. The login
  // button fills the form in every mode, so only its words and glyph move.
  ok('the button fills the form in every label mode', /html body #login \.form button \{[^}]*display: block;[^}]*width: 100%;/.test(css));
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const onButton = [...plain.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /:hover|data-tt-labels/.test(sel) && /#login/.test(sel) && !/\.tt-lb-[gl]\b[^,]*$/.test(sel.trim()));
  const sized = onButton.filter(([, , body]) => /(?<![-\w])(min-|max-)?width:/.test(body)).map(([, sel]) => sel.trim());
  ok('and nothing changes its width under the pointer or by mode', onButton.length > 0 && sized.length === 0, sized.join(' | '));
}

console.log('\nThe page writes out GlimStone\'s stone, since Tokens.css is not served before the login');
{
  const { contrast } = require('./colour');
  const plain = read('styles/login.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (sel) => {
    const m = new RegExp('(^|\\})\\s*' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(plain);
    const out = {};
    if (m) for (const d of m[2].split(';')) { const i = d.indexOf(':'); if (i > 0) out[d.slice(0, i).trim()] = d.slice(i + 1).trim(); }
    return out;
  };
  const dark = block('html'), light = Object.assign({}, dark, block('html.Theme--white,\nhtml.Theme--azure'));
  // The accent the page starts with, before login.js writes the chosen one, as the tone at its
  // usual strength.
  const res = (t, name) => t[name].replace(/var\(--tt-tone\)/g, t['--tt-accent']).replace(/var\(--tt-tone-strength\)/g, '1');
  for (const [name, t] of [['dark', dark], ['light', light]]) {
    const card = res(t, '--tt-card');
    ok('the ' + name + ' card is a stone step of the tone, which is the accent unless one is picked', /^oklch\(from var\(--tt-tone\)/.test(t['--tt-card']) && /^oklch\(from var\(--tt-tone\)/.test(t['--tt-base']) && dark['--tt-tone'] === 'var(--tt-accent)');
    const reads = [['--tt-text', null], ['--tt-muted', null], ['--tt-field-placeholder', '--tt-field'], ['--tt-err-ink', '--tt-err-wash'], ['--tt-ok-ink', '--tt-ok-wash']]
      .map(([ink, under]) => [ink, under ? contrast(res(t, ink), res(t, under), card) : contrast(res(t, ink), card)]).filter(([, r]) => r < 4.5);
    ok('on the ' + name + ' card every word reads at 4.5:1, the states on their wash', reads.length === 0, reads.map(([n, r]) => n + ' ' + r.toFixed(2)).join(', '));
    const off = contrast(res(t, '--tt-raised'), card);
    ok('the reactive button\'s raised step stands off the ' + name + ' card', off >= (name === 'dark' ? 1.36 : 1.14), off.toFixed(2));
  }
  const motion = /html \{ --tt-motion-control-dur: 0s; --tt-motion-shape-dur: 0s; --tt-motion-ease: linear; --tt-motion-spring: linear; \}/.test(plain) &&
    /@media \(prefers-reduced-motion: no-preference\) \{\s*html \{[^}]*--tt-motion-control-dur: 80ms;[^}]*--tt-motion-spring: linear\(/.test(plain);
  ok('the motion tokens the transitions read are declared, still under reduced motion', motion);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
