// A VM row keeps one action in view and puts the rest behind More, as a Docker row does
// (GlimStone rule 6): Start for a VM that is off, Resume for a paused one, and for a running one
// its console, else its log, else its stop. The row and the VM tile share the bar. What can
// quietly break it:
//   · an action that drops out on the way into the menu, or shows twice
//   · a running VM offering its removes, or one that is off offering its console
//   · the bar resting invisible until the pointer comes, which a touch screen never brings
//   · the VM icon swallowing the click Unraid's own menu needs
const fs = require('fs');
const path = require('path');
const { candidates } = require('./cascade');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const js = fs.readFileSync(path.join(DIR, 'scripts/vms.js'), 'utf8');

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
  constructor(tag) { this.tag = tag; this.cls = new Set(); this.attrs = {}; this.kids = []; this.css = {}; this.handlers = {}; this.innerHTML = ''; this.textContent = ''; const self = this; this.style = { setProperty: (k, v) => { self.css[k] = v; }, removeProperty: (k) => { delete self.css[k]; } }; }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get classList() { const c = this.cls; return { add: (x) => c.add(x), contains: (x) => c.has(x), remove: (x) => c.delete(x) }; }
  set title(v) { this.attrs.title = v; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { this.handlers[t] = f; }
  appendChild(c) { this.kids.push(c); return c; }
  querySelectorAll(sel) { if (sel === '.tt-actbtn') return this.kids.filter((k) => k.cls.has('tt-actbtn')); throw new Error(sel); }
  click() { this.handlers.click({ preventDefault() {}, stopPropagation() {} }); }
}
const calls = [];
let menu = null, ctx = null;
const window = {
  TTTheme: { menu: (a, items) => { menu = items; }, labelled: (b, name, text) => { b.innerHTML = name; b.textContent = text; return b; } },
  open: (u) => calls.push(['open', u]),
  openTerminal: (...a) => calls.push(['term'].concat(a)),
  ajaxVMDispatch: (o) => calls.push(['vm', o.action]),
  selectsnapshot: () => calls.push(['snapshot']),
  VMClone: () => calls.push(['clone']),
};
const store = {};
const api = new Function('document', 'window', 'location', 'getCtx', 'calls',
  'var LANG = "de", RB_OFFSET = 0;\n' +
  'function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }\n' +
  'function ls(k) { return null; } function ttAccent() { return "#FCC419"; } function ttIdeal() { return "#161616"; } function vmPalActive() { return ["#FCC419"]; }\n' +
  'function ttGlyph(n) { return n; } function ttLabelled(b, name, text) { return window.TTTheme.labelled(b, name, text); }\n' +
  'function vmCtxFor() { return getCtx(); } function vmRemove(u, n, disks) { calls.push(["remove", disks]); }\n' +
  [grab(js, 'actBtn'), grab(js, 'actMain'), grab(js, 'vmDisp'), grab(js, 'tintAct'), grab(js, 'vmActionBars')].join('\n') +
  '\nreturn { bars: vmActionBars };')({ createElement: (t) => new El(t) }, window, { pathname: '/VMs' }, () => ctx, calls);

const FULL = { uuid: 'u1', name: 'win', state: 'running', vmrcurl: 'http://vnc', proto: 'VNC', log: 'win.log', fstype: 'QEMU', webui: '', console: 'web' };
function row(over) {
  ctx = Object.assign({}, FULL, over);
  const bar = api.bars({}).bar, b = bar.querySelectorAll('.tt-actbtn');
  menu = null;
  if (b[1]) b[1].click();
  return { bar, main: b[0], more: b[1], count: b.length, items: menu || [] };
}
const labels = (items) => items.map((i) => i.label);
const pick = (items, label) => items.find((i) => i.label === label);

console.log('\nA running VM: its console in view, the rest behind More');
{
  const r = row({});
  ok('two buttons, the action and More', r.count === 2);
  ok('the action is the console, with its glyph and its words', r.main.cls.has('tt-actmain') && r.main.innerHTML === 'VM' && r.main.textContent === 'Konsole');
  ok('More is a glyph named "Mehr", which says it opens a menu', r.more.innerHTML === 'More' && r.more.attrs['aria-label'] === 'Mehr' && r.more.attrs['aria-haspopup'] === 'menu');
  r.main.click();
  ok('the action opens the console', JSON.stringify(calls.shift()) === JSON.stringify(['open', 'http://vnc']));
  const want = ['Log', 'Neustart', 'Pause', 'Stoppen', 'Ruhezustand', 'Stopp erzwingen', 'Bearbeiten', 'Snapshot erstellen'];
  ok('the menu holds every other action of a running VM', JSON.stringify(labels(r.items)) === JSON.stringify(want), labels(r.items).join(', '));
  ok('and no second console', !r.items.some((i) => /Konsole/.test(i.label)));
  pick(r.items, 'Stopp erzwingen').run();
  ok('Stopp erzwingen destroys the domain', JSON.stringify(calls.shift()) === JSON.stringify(['vm', 'domain-destroy']));
}

console.log('\nThe action follows the state');
{
  const off = row({ state: 'shutoff' });
  ok('a VM that is off starts from its action', off.main.textContent === 'Starten' && off.main.innerHTML === 'Play');
  off.main.click();
  ok('which starts it', JSON.stringify(calls.shift()) === JSON.stringify(['vm', 'domain-start']));
  ok('its menu: log, edit, snapshot, clone and both removes', JSON.stringify(labels(off.items)) === JSON.stringify(['Log', 'Bearbeiten', 'Snapshot erstellen', 'Klonen', 'VM entfernen', 'VM + Disks entfernen']), labels(off.items).join(', '));
  ok('both removes are delete items', off.items.filter((i) => i.del).length === 2);
  pick(off.items, 'VM + Disks entfernen').run();
  ok('the remove with its disks asks first', JSON.stringify(calls.shift()) === JSON.stringify(['remove', true]));
  const paused = row({ state: 'paused' });
  ok('a paused VM resumes from its action', paused.main.textContent === 'Fortsetzen');
  paused.main.click();
  ok('which resumes the domain', JSON.stringify(calls.shift()) === JSON.stringify(['vm', 'domain-resume']));
  const slept = row({ state: 'pmsuspended' });
  slept.main.click();
  ok('a hibernated one wakes from it', JSON.stringify(calls.shift()) === JSON.stringify(['vm', 'domain-pmwakeup']));
  ok('the menu of a paused VM stops it, without a second resume', !!pick(paused.items, 'Stoppen') && !pick(paused.items, 'Fortsetzen'));
  const nocon = row({ vmrcurl: '' });
  ok('a running VM without a console shows its log', nocon.main.textContent === 'Log' && !pick(nocon.items, 'Log'));
  const bare = row({ vmrcurl: '', log: '' });
  ok('and without a log its stop', bare.main.textContent === 'Stoppen' && !pick(bare.items, 'Stoppen'));
}

console.log('\nQuiet at rest, the accent under the pointer');
{
  const r = row({});
  ok('neither is painted inline, so the sheet rests them quiet', [r.main, r.more].every((b) => !('background' in b.css)));
  ok('both carry the accent and its ink for the pointer', [r.main, r.more].every((b) => b.css['--tt-rb-c'] === '#FCC419' && b.css['--tt-rb-ct'] === '#161616'));
  const hover = candidates('every', { tag: 'span', classes: ['tt-actbtn', 'tt-actmain'], attrs: {}, states: { hover: true }, html: ['tt-vms-on'], inside: ['.tt-actbar'] }, 'background');
  ok('the sheet fills them with that colour, else the raised accent, under the pointer', hover[hover.length - 1].value === 'var(--tt-rb-c, var(--tt-rbaccent, var(--tt-accent-raised, var(--tt-accent, #FCC419))))', hover[hover.length - 1].value);
  const rest = candidates('every', { tag: 'span', classes: ['tt-actbtn', 'tt-actmain'], attrs: {}, states: {}, html: ['tt-vms-on'], inside: ['.tt-actbar'] }, 'background');
  const lit = rest.filter((c) => /:is\(:hover, :focus-within\)/.test(c.selector));
  ok('on the lit row or tile they step up to the raised hover', lit.length === 1 && lit[0].value === 'var(--tt-hover-raised)' && /:is\(#kvm_list tr, \.tt-vmc\)/.test(lit[0].selector), lit.map((c) => c.selector).join(' | '));
}

console.log('\nBoth stay in view, and the icon keeps Unraid\'s menu');
{
  const op = candidates('every', { tag: 'div', classes: ['tt-actbar'], attrs: {}, states: {}, html: ['tt-vms-on'] }, 'opacity');
  ok('nothing rests the bar invisible', op.every((c) => c.value === '1'), op.map((c) => c.selector + ' ' + c.value).join(' | '));
  const w = candidates('every', { tag: 'span', classes: ['tt-actbtn', 'tt-actmain'], attrs: {}, states: {}, html: ['tt-vms-on'] }, 'width');
  ok('the action is as wide as its words', w.length && w[w.length - 1].value === 'auto', w.length && w[w.length - 1].selector);
  const vm = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.VmTab.css'), 'utf8');
  ok('no three-row block is left', !/\.tt-actrow/.test(vm) && js.indexOf('tt-actrow') < 0);
  ok('a click on the VM icon is not taken from Unraid', !/__ttVmLogoFlash/.test(js));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
