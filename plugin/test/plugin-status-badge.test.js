// Every state in the Plugins tab's status column is a badge: up to date in the ok wash, a waiting
// update in the warning's wash and named for what a click does, and an unknown state or a check that
// is due in the neutral grey. The cells are Unraid's own markup. A row that carries ShipLog's chip,
// which opens the changelog, shows no second changelog link of TowerTorch's.
const fs = require('fs');
const path = require('path');
const { DIR } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const js = fs.readFileSync(path.join(DIR, 'scripts/plugins.js'), 'utf8');
function grab(name) {
  const i = js.indexOf('function ' + name + '(');
  if (i < 0) return '';
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}') { d--; if (!d) return js.slice(i, k + 1); } }
  return '';
}

function node(tag, opts) {
  const n = Object.assign({ tag, attrs: {}, props: {}, children: [], text: '', value: undefined }, opts || {});
  n.style = { setProperty: (k, v) => { n.props[k] = v; } };
  n.setAttribute = (k, v) => { n.attrs[k] = String(v); };
  n.getAttribute = (k) => (k in n.attrs ? n.attrs[k] : null);
  Object.defineProperty(n, 'textContent', { get: () => n.text + n.children.map((c) => c.textContent).join(''), set: (v) => { n.text = v; n.children = []; } });
  Object.defineProperty(n, 'firstChild', { get: () => n.children[0] || null });
  n.appendChild = (c) => { n.children.push(c); return c; };
  n.querySelector = (sel) => {
    const kids = n.children;
    if (sel === 'span, a') return kids.find((c) => c.tag === 'span' || c.tag === 'a') || null;
    if (sel === 'a') return kids.find((c) => c.tag === 'a') || null;
    if (/^a:not\(\[data-ttp\]\), input\[type=button\]:not\(\[data-ttp\]\)$/.test(sel)) return kids.find((c) => (c.tag === 'a' || (c.tag === 'input' && c.type === 'button')) && !('data-ttp' in c.attrs)) || null;
    throw new Error('selector not in the stand-in: ' + sel);
  };
  return n;
}
const cell = (child) => { const td = node('td'); td.appendChild(child); return td; };
const updateInput = () => node('input', { type: 'button', value: 'Aktualisierung', className: 'update' });
const span = (text, cls) => node('span', { text, className: cls });

const body = grab('paintStatus');
ok('the status cell is painted by a function of its own', !!body);
function run(td, lang, native) {
  const store = { 'tt.statenative': native ? '1' : '0' };
  const f = new Function('ls', 'LANG', 'MARK', 'document', 'getComputedStyle', 'el', 'idealText',
    grab('pill') + '\n' + body + '\nreturn paintStatus;');
  const paint = f((k) => store[k], lang, 'data-ttp', { documentElement: {} }, () => ({ getPropertyValue: () => '' }), (t) => node(t), () => '#161616');
  paint(td);
  return td;
}

if (body) {
  console.log('\nEvery state is a badge');
  const up = run(cell(updateInput()), 'de', true).children[0];
  ok('a waiting update wears the warning\'s wash under its ink', up.props.background === 'var(--tt-warn-wash)' && up.props.color === 'var(--tt-warn-ink)', JSON.stringify(up.props));
  ok('and says what a click does', up.value === 'Aktualisieren', up.value);
  ok('in English too', run(cell(updateInput()), 'en', true).children[0].value === 'Update');
  const cur = run(cell(span(' Auf dem neusten Stand', 'green-text')), 'de', true).children[0];
  ok('up to date wears the ok wash', cur.props.background === 'var(--tt-ok-wash)' && cur.props.color === 'var(--tt-ok-ink)');
  const unknown = run(cell(span(' unbekannt')), 'de', true).children[0];
  ok('an unknown state is a neutral badge', unknown.props.background === 'var(--tt-neutral-wash)' && unknown.props.color === 'var(--tt-neutral-ink)', JSON.stringify(unknown.props));
  const due = run(cell(span(' Benötigt Prüfung', 'orange-text')), 'de', true).children[0];
  ok('so is a check that is due', due.props.background === 'var(--tt-neutral-wash)' && due.props.color === 'var(--tt-neutral-ink)', JSON.stringify(due.props));
  ok('every badge has the pill\'s shape', [up, cur, unknown, due].every((b) => b.props['border-radius'] === 'var(--tt-radius-pill)' && b.props.display === 'inline-block'));
  const plain = run(cell(span(' unbekannt')), 'de', false).children[0];
  ok('the neutral grey stays grey without native state colours', plain.props.background === 'var(--tt-neutral-wash)');
  const mode = run(cell(span(' Auf dem neusten Stand', 'green-text')), 'de', false).children[0];
  ok('where up to date takes the colour mode', mode.props.background === '#FCC419', mode.props.background);
}

console.log('\nOne changelog per row');
{
  const css = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Plugins.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok('a row or tile with ShipLog\'s chip hides TowerTorch\'s changelog link',
    /html\.tt-on-plugins :is\(#plugin_list > tr, \.tt-plt-card\):has\(\.sl-chip\) \.tt-plugchg \{ display: none !important; \}/.test(css));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
