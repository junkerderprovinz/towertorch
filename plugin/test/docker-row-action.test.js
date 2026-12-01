// A Docker row keeps one action in view and puts the rest behind More (GlimStone rule 6): Start
// for a stopped container, Resume for a paused one, and for a running one its WebUI, else its log.
// The list row and the card share the bar. What can quietly break it:
//   · an action that drops out on the way into the menu, or shows twice
//   · a stopped container offering its WebUI or console
//   · Entfernen going red, or losing the delete mark that keeps it off the rainbow's red
//   · the bar resting invisible until the pointer comes, which a touch screen never brings
//   · a bar that keeps its old action after a start or stop, or drops the keyboard focus
const fs = require('fs');
const path = require('path');
const { candidates } = require('./cascade');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const js = fs.readFileSync(path.join(DIR, 'scripts/docker.js'), 'utf8');
const theme = fs.readFileSync(path.join(DIR, 'scripts/tt-theme.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grab(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}

class El {
  constructor(tag, cls) { this.tag = tag; this.cls = new Set((cls || '').split(/\s+/).filter(Boolean)); this.attrs = {}; this.kids = []; this.parentNode = null; this.css = {}; this.dataset = {}; this.handlers = {}; this.innerHTML = ''; this.textContent = ''; const self = this; this.style = { setProperty: (k, v) => { self.css[k] = v; }, removeProperty: (k) => { delete self.css[k]; } }; }
  get classList() { const c = this.cls; return { add: (x) => c.add(x), contains: (x) => c.has(x), remove: (x) => c.delete(x) }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { this.handlers[t] = f; }
  appendChild(c) { this.kids.push(c); c.parentNode = this; return c; }
  replaceChild(n, o) { const i = this.kids.indexOf(o); this.kids[i] = n; n.parentNode = this; o.parentNode = null; return o; }
  all() { return this.kids.flatMap((k) => [k].concat(k.all())); }
  querySelectorAll(sel) { if (sel === '.tt-actbtn') return this.all().filter((k) => k.cls.has('tt-actbtn')); throw new Error(sel); }
  focus() { env.document.activeElement = this; }
  click() { this.handlers.click({ preventDefault() {}, stopPropagation() {} }); }
}
const store = { 'tt.rainbow': '0' };
const calls = [];
let menu = null;
const env = {
  document: { createElement: (t) => new El(t), activeElement: null },
  window: {
    TTTheme: {
      menu: (a, items) => { menu = items; },
      labelled: (b, name, text) => { b.innerHTML = name; b.textContent = text; b.cls.add('tt-lb'); return b; },
    },
    open: (u) => calls.push(['open', u]),
    openTerminal: (...a) => calls.push(['term'].concat(a)),
    updateContainer: (n) => calls.push(['update', n]),
    rmContainer: (n, img, id) => calls.push(['rm', n, id]),
  },
  localStorage: { getItem: (k) => (k in store ? store[k] : null) },
};
const FULL = { webui: 'http://x', xml: '/t.xml', tswebui: 'http://ts', shell: 'bash', id: 'abc', image: 'img', links: [{ url: 'http://s', tip: 'Support', glyph: 'Help' }] };
let ctx = FULL;
let containers = {};
const RB = JSON.parse(/var RB = (\[[^\]]+\]);/.exec(theme)[1]);
let resOn = true;
const api = new Function('document', 'window', 'localStorage', 'getCtx', 'getC', 'RB', 'calls', 'getRes',
  'var LANG = "de", MARK = "data-tt", RB_PAL = RB, RB_OFFSET = 0, pendingAction = {};\n' +
  'function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls, n.cls = new Set(cls.split(" ")); if (txt != null) n.textContent = txt; return n; }\n' +
  'function t(k) { return { restart: "Neustart", pause: "Pause", resume: "Fortsetzen", stop: "Stoppen", start: "Starten", updateCt: "Aktualisieren", cpuLimit: "CPU-Limit", ramLimit: "RAM-Limit", bandwidth: "Bandbreite" }[k]; }\n' +
  'function openLimits(a, n, w) { calls.push(["limits", n, w]); } function openBandwidth(a, n) { calls.push(["bandwidth", n]); }\n' +
  'function ttGlyph(n) { return n; } function themingOn() { return true; } function effc() { return "#FCC419"; } function ttPalActive(p) { return p; }\n' +
  'function idealText(c) { return "#161616"; } function ctxFor() { return getCtx(); } function containerByName(n) { return getC()[n]; }\n' +
  'function glyphState() { return ""; } function doAction(n, a) { calls.push(["action", n, a]); } function editTemplate(x) { calls.push(["edit", x]); }\n' +
  'function findRows() { return getC().__rows || []; } function rowName(tr) { return tr.name; } function colOn(k) { return k === "res" && getRes(); }\n' +
  'function ttLabelled(b, name, text) { return window.TTTheme.labelled(b, name, text); }\n' +
  [grab(js, 'actBtn'), grab(js, 'actMain'), grab(js, 'limitItems'), grab(js, 'tintAct'), grab(js, 'actionBars'), grab(js, 'syncActionBars')].join('\n') +
  '\nreturn { bars: actionBars, sync: syncActionBars };')(env.document, env.window, env.localStorage, () => ctx, () => containers, RB, calls, () => resOn);

const btns = (bar) => bar.querySelectorAll('.tt-actbtn');
function row(state, tr) {
  const bar = api.bars('web', { state }, tr || null).bar;
  const b = btns(bar);
  menu = null;
  if (b[1]) b[1].click();
  return { bar, main: b[0], more: b[1], count: b.length, items: menu || [] };
}
const labels = (items) => items.map((i) => i.label);
const pick = (items, label) => items.find((i) => i.label === label);

console.log('\nA running container: its WebUI in view, the rest behind More');
{
  const r = row('running');
  ok('two buttons, the action and More', r.count === 2);
  ok('the action carries its glyph and its words', r.main.cls.has('tt-actmain') && r.main.innerHTML === 'ExternalLink' && r.main.textContent === 'WebUI');
  ok('More is a glyph named "Mehr", which says it opens a menu', r.more.innerHTML === 'More' && r.more.attrs['aria-label'] === 'Mehr' && r.more.attrs['data-tip'] === 'Mehr' && r.more.attrs['aria-haspopup'] === 'menu' && !r.more.cls.has('tt-actmain'));
  ok('the bar knows the state it was drawn for', r.bar.dataset.ttState === 'running');
  r.main.click();
  ok('the action opens the WebUI', JSON.stringify(calls.shift()) === JSON.stringify(['open', 'http://x']));
  const want = ['Tailscale WebUI', 'Konsole', 'Log', 'Neustart', 'Pause', 'Stoppen', 'Aktualisieren', 'Bearbeiten', 'Support', 'Entfernen'];
  ok('the menu holds every other action, opening first and removing last', JSON.stringify(labels(r.items)) === JSON.stringify(want), labels(r.items).join(', '));
  ok('each item has a glyph', r.items.every((i) => !!i.glyph));
  pick(r.items, 'Konsole').run(); pick(r.items, 'Aktualisieren').run(); pick(r.items, 'Entfernen').run(); pick(r.items, 'Stoppen').run(); pick(r.items, 'Bearbeiten').run();
  ok('Konsole opens the container\'s shell', JSON.stringify(calls.shift()) === JSON.stringify(['term', 'docker', 'web', 'bash']));
  ok('Aktualisieren hands the container to Unraid\'s own update, which asks first', JSON.stringify(calls.shift()) === JSON.stringify(['update', 'web']));
  ok('Entfernen goes through Unraid\'s own remove dialog', JSON.stringify(calls.shift()) === JSON.stringify(['rm', 'web', 'abc']));
  ok('Stoppen stops it', JSON.stringify(calls.shift()) === JSON.stringify(['action', 'web', 'stop']));
  ok('Bearbeiten opens the template', JSON.stringify(calls.shift()) === JSON.stringify(['edit', '/t.xml']));
  ok('only Entfernen is marked as a delete, so it keeps off the rainbow\'s red', r.items.filter((i) => i.del).map((i) => i.label).join() === 'Entfernen');
}

console.log('\nThe limit editors join More only where no gear stands for them');
{
  const lim = (items) => ['CPU-Limit', 'RAM-Limit', 'Bandbreite'].filter((l) => pick(items, l));
  ok('a list row has its gears in the resources column, so More leaves them out', lim(row('running', {}).items).length === 0 && lim(row('exited', {}).items).length === 0, lim(row('exited', {}).items).join());
  ok('so does the card of a running container', lim(row('running').items).length === 0);
  ok('the card of a stopped container shows no gear, so More offers all three', lim(row('exited').items).length === 3);
  resOn = false;
  ok('with the resources column off, a list row offers them in More', lim(row('running', {}).items).length === 3);
  resOn = true;
  const s = row('exited');
  pick(s.items, 'CPU-Limit').run(); pick(s.items, 'Bandbreite').run();
  ok('and they open the editors', JSON.stringify(calls.splice(0)) === JSON.stringify([['limits', 'web', 'cpu'], ['bandwidth', 'web']]));
}

console.log('\nThe action follows the state');
{
  const s = row('exited');
  ok('a stopped container starts from its action', s.main.textContent === 'Starten' && s.main.innerHTML === 'Play');
  s.main.click();
  ok('which starts it', JSON.stringify(calls.shift()) === JSON.stringify(['action', 'web', 'start']));
  ok('its menu offers no WebUI, console, pause, stop or second start', !['WebUI', 'Tailscale WebUI', 'Konsole', 'Pause', 'Stoppen', 'Starten'].some((l) => pick(s.items, l)), labels(s.items).join(', '));
  ok('and keeps log, restart, update, edit, the limits and remove', ['Log', 'Neustart', 'Aktualisieren', 'Bearbeiten', 'CPU-Limit', 'Entfernen'].every((l) => pick(s.items, l)));
  const p = row('paused');
  ok('a paused one resumes from its action', p.main.textContent === 'Fortsetzen');
  p.main.click();
  ok('which unpauses it', JSON.stringify(calls.shift()) === JSON.stringify(['action', 'web', 'unpause']));
  ok('and its menu stops it, without a second resume', !!pick(p.items, 'Stoppen') && !pick(p.items, 'Fortsetzen') && !pick(p.items, 'Pause'));
  ctx = Object.assign({}, FULL, { webui: '' });
  const noweb = row('running');
  ok('a running one without a WebUI shows its log', noweb.main.textContent === 'Log' && !pick(noweb.items, 'Log') && !pick(noweb.items, 'WebUI'));
  noweb.main.click();
  ok('which opens the log', JSON.stringify(calls.shift()) === JSON.stringify(['term', 'docker', 'web', '.log']));
  const term = env.window.openTerminal; delete env.window.openTerminal;
  const bare = row('running');
  ok('and without a terminal its stop', bare.main.textContent === 'Stoppen' && !pick(bare.items, 'Stoppen') && !pick(bare.items, 'Konsole'));
  env.window.openTerminal = term;
  ctx = { webui: '', xml: '', tswebui: '', shell: '', id: '', image: '', links: [] };
  const none = row('running');
  ok('no template, no id and no links: no edit, no remove, nothing to open', !pick(none.items, 'Bearbeiten') && !pick(none.items, 'Entfernen') && !pick(none.items, 'Support') && !pick(none.items, 'Tailscale WebUI'));
  ctx = FULL;
  const web = row('running');
  ok('a running container\'s WebUI is never offered twice', !pick(web.items, 'WebUI'));
  const stopped = row('exited');
  ok('a stopped one\'s menu has no WebUI', !pick(stopped.items, 'WebUI'));
}

console.log('\nQuiet at rest, the accent under the pointer');
{
  const bar = api.bars('web', { state: 'running' }, null).bar;
  ok('neither is painted inline, so the sheet rests them quiet', btns(bar).every((b) => !('background' in b.css) && !('color' in b.css)));
  ok('both carry the accent and its ink for the pointer', btns(bar).every((b) => b.css['--tt-rb-c'] === '#FCC419' && b.css['--tt-rb-ct'] === '#161616'));
  store['tt.rainbow'] = '1'; store['tt.rainbowrot'] = '0';
  const rb = btns(api.bars('web', { state: 'running' }, null).bar);
  ok('under the rainbow each carries its slot', rb[0].css['--tt-rb-c'] === RB[0] && rb[1].css['--tt-rb-c'] === RB[1]);
  store['tt.rainbow'] = '0'; store['tt.actcolors'] = '0';
  const grey = btns(api.bars('web', { state: 'running' }, null).bar);
  ok('with the action colours off they stay grey under the pointer too', grey.every((b) => /^var\(--tt-surface-3/.test(b.css.background) && !('--tt-rb-c' in b.css)));
  delete store['tt.actcolors'];
  const css = (ctx) => candidates('docker', Object.assign({ tag: 'span', classes: ['tt-actbtn', 'tt-actmain'], attrs: {}, html: ['tt-docker-on'], inside: ['.tt-actbar'] }, ctx), 'background');
  const rest = css({ states: {} }), hover = css({ states: { hover: true } }), focus = css({ states: { 'focus-visible': true } });
  const lit = rest.filter((c) => /:is\(:hover, :focus-within\)/.test(c.selector));
  ok('the sheet rests the action on the quiet surface', rest.filter((c) => !lit.includes(c)).pop().value === 'var(--tt-surface-3, #2e2e2e)');
  ok('on the lit row, card too, it steps up to the raised hover', lit.length === 1 && lit[0].value === 'var(--tt-hover-raised)' && /:is\(#docker_list tr, \.tt-card\)/.test(lit[0].selector) && /:not\(:hover, :focus-visible\)$/.test(lit[0].selector), lit.map((c) => c.selector).join(' | '));
  const fill = 'var(--tt-rb-c, var(--tt-rbaccent, var(--tt-accent-raised, var(--tt-accent, #FCC419))))';
  ok('under the pointer and the keyboard focus it fills with its stamped colour, else the raised accent', [hover, focus].every((c) => c[c.length - 1].value === fill), hover[hover.length - 1].value);
  const ink = candidates('docker', { tag: 'span', classes: ['tt-actbtn', 'tt-actmain'], attrs: {}, html: ['tt-docker-on'], inside: ['.tt-actbar'], states: { hover: true } }, 'color').pop();
  ok('with the stamped ink', ink.value === 'var(--tt-rb-ct, var(--tt-rbaccent-text, var(--tt-accent-text, #161616)))', ink.value);
}

console.log('\nA start or stop redraws the bar');
{
  const tr = { name: 'web', cell: new El('td') };
  tr.querySelector = (sel) => (sel === '.tt-actbar' ? tr.cell.kids[0] || null : null);
  const first = api.bars('web', { state: 'running' }, tr).bar;
  tr.cell.appendChild(first);
  containers = { web: { state: 'running' }, __rows: [tr] };
  api.sync();
  ok('an unchanged state leaves the bar alone', tr.cell.kids[0] === first);
  btns(first)[1].focus();
  containers.web.state = 'exited';
  api.sync();
  const now = tr.cell.kids[0];
  ok('a stopped container gets a fresh bar with Starten', now !== first && now.dataset.ttState === 'exited' && btns(now)[0].textContent === 'Starten');
  ok('the keyboard focus stays on More', env.document.activeElement === btns(now)[1]);
}

console.log('\nBoth stay in view, in one line');
{
  const css = fs.readFileSync(path.join(DIR, 'styles/docker.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const win = (cls, prop, extra) => { const c = candidates('docker', Object.assign({ tag: 'div', classes: cls, attrs: {}, states: {}, html: ['tt-docker-on'], inside: ['.tt-enh'] }, extra || {}), prop); return c[c.length - 1]; };
  const op = candidates('docker', { tag: 'div', classes: ['tt-actbar'], attrs: {}, states: {}, html: ['tt-docker-on'] }, 'opacity');
  ok('nothing rests the bar invisible', op.every((c) => c.value === '1'), op.map((c) => c.selector + ' ' + c.value).join(' | '));
  const dir = win(['tt-actbar'], 'flex-direction');
  ok('the action and More stand side by side', !dir || dir.value === 'row', dir && dir.value);
  ok('the bar does not wrap More under the action', (win(['tt-actbar'], 'flex-wrap') || { value: 'nowrap' }).value === 'nowrap');
  const gap = win(['tt-actbar'], 'gap');
  ok('the gap is the badges\' gap', !!gap && gap.value === 'var(--tt-badge-gap, 5px)', gap && gap.value);
  const w = win(['tt-actbtn', 'tt-actmain'], 'width');
  ok('the action is as wide as its words', !!w && w.value === 'auto', w && w.selector + ' => ' + w.value);
  const h = win(['tt-actbtn', 'tt-actmain'], 'height'), gear = win(['tt-limbtn'], 'height');
  ok('and as tall as every icon badge in the row', !!h && !!gear && h.value === gear.value, (h && h.value) + ' vs ' + (gear && gear.value));
  ok('the column is as wide as its widest bar, not four badges', !/4 \* var\(--tt-icon-badge/.test(css));
  ok('no three-row block is left', !/\.tt-actrow/.test(css) && js.indexOf('tt-actrow') < 0);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
