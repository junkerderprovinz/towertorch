// The hover bubble (#tt-tipfloat, header.js ttWireTips) follows GlimStone's "The tooltip and
// info bubble":
//   · hover opens it, and focus opens it only when the keyboard was used last, tracked for
//     the whole page; a click focuses its control as a side effect, and a bubble opened by
//     that would stand where the pointer no longer is
//   · it fades in over 110ms at the default level and closes at once
//   · its text sits on the type scale in the host's font, with no font stack of its own
//   · a press anywhere closes it, except a press on an (i), which opens that one's bubble: the
//     glyph has nothing to do but explain, and a pointer that never hovers has no other way in
//   · the tooltip and the info bubble part: a control's tooltip names it, small and inverted,
//     and waits 500ms for the pointer to rest unless another has just closed; an (i) explains,
//     so its bubble opens at once on the window's surface
//   · a touch screen has no hover: a tap runs a control without a tooltip turning up afterwards,
//     and holding the control shows it instead, swallowing the click the release brings
//   · with master theming off a raw title stays native, and TowerTorch's own texts, which have no
//     native balloon to fall back on, still open the bubble
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grabFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}

class El {
  constructor(attrs, cls) {
    this.cls = cls || []; this.attrs = Object.assign({}, attrs); this.style = { display: 'none', setProperty() {}, }; this.id = ''; this.textContent = '';
    this.classList = { toggle: (c, on) => { this.cls = this.cls.filter((x) => x !== c).concat(on ? [c] : []); }, contains: (c) => this.cls.includes(c) };
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  closest(sel) {
    if (/\[role="img"\]/.test(sel) && this.attrs.role === 'img' && this.cls.some((c) => c.endsWith('-info'))) return this;
    const want = sel.match(/\.[\w-]+/g);
    if (want) return want.some((c) => this.cls.includes(c.slice(1))) ? this : null;
    return this.attrs['data-tt-tip'] || this.attrs['data-tip'] || this.attrs.title ? this : null;
  }
  contains(o) { return o === this; }
  getBoundingClientRect() { return this.rect || { left: 100, top: 100, bottom: 120, width: 20, height: 20 }; }
  get isConnected() { return !this.gone; }
  get offsetWidth() { return 120; } get offsetHeight() { return 30; }
}
const listeners = {};
let bubble = null;
// Master theming, which decides whether a raw title becomes a bubble; the test turns it off below.
let theming = true;
const document = {
  documentElement: { classList: { contains: (c) => c === 'tt-popups-on' && theming }, clientWidth: 1200, clientHeight: 800 },
  body: { appendChild: (n) => { bubble = n; } },
  getElementById: (id) => (bubble && id === 'tt-tipfloat' ? bubble : null),
  createElement: () => new El(),
  addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
};
let frames = [];
// The clock and the timers are the test's own, so a wait can be run out or cut short.
let now = 10000, timers = [];
Date.now = () => now;
const window = { addEventListener() {}, innerWidth: 1200, innerHeight: 800, requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame: () => { frames = []; },
  setTimeout: (fn, ms) => { timers.push({ fn, at: now + ms }); return timers.length; }, clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].fn = null; } };
const tick = () => { const f = frames; frames = []; f.forEach((fn) => fn()); };
const later = (ms) => { now += ms; timers.forEach((t) => { if (t.fn && t.at <= now) { const f = t.fn; t.fn = null; f(); } }); };
window.TTTheme = require('./theme-place')(window, document);
const header = read('scripts/header.js');
const decl = (/var ttTipBound = false, ttTipCur = null, ttTipKeys = false;\n  var ttTipFrame = 0, ttTipAt = "";\n  var ttTipWait = 0, ttTipShut = 0;\n  var ttTipTouch = 0, ttTipHold = 0, ttTipHeld = null;/.exec(header) || [''])[0];
ok('the last-input flag is declared with the bubble state', !!decl);
const wire = new Function('document', 'window',
  decl + '\n' + ['ttTipEl', 'ttTipInfo', 'ttTipWarm', 'ttTipHide', 'ttTipFollow', 'ttTipShow', 'ttTipOpen', 'ttTipAnchor', 'ttWireTips'].map((f) => grabFn(header, f)).join('\n') + '\nttWireTips(); return { hide: ttTipHide };')(document, window);
const fire = (type, e) => (listeners[type] || []).forEach((fn) => fn(Object.assign({ type }, e)));
const open = () => !!bubble && bubble.style.display === 'block';

console.log('\nHover always opens, focus only after the keyboard');
{
  const icon = new El({ 'data-tip': 'Explains the field' });
  fire('mouseover', { target: icon });
  later(500);
  ok('hover opens the bubble', open() && bubble.textContent === 'Explains the field');
  fire('mouseout', { target: icon, relatedTarget: null });
  ok('leaving closes it', !open());

  fire('pointerdown', { target: icon });
  fire('focusin', { target: icon });
  ok('focus that follows a press does not open it', !open());

  fire('keydown', { key: 'Tab' });
  fire('focusin', { target: icon });
  ok('focus after a key does', open());
  fire('focusout', { target: icon, relatedTarget: null });

  const other = new El({ 'data-tip': 'Another field' });
  fire('keydown', { key: 'Tab' });
  fire('pointerdown', { target: icon });
  fire('focusin', { target: other });
  ok('the last input counts page-wide: a press on one control, focus on another', !open());

  fire('keydown', { key: 'Escape' });
  ok('Escape still closes it and counts as keyboard use', !open());
}

console.log('\nA press on an (i) opens its bubble');
{
  const info = new El({ 'data-tip': 'What the setting does' }, ['tt-info']);
  fire('pointerdown', { target: info });
  ok('a press on the glyph opens its bubble', open() && bubble.textContent === 'What the setting does');
  fire('focusin', { target: info });
  ok('the focus the press brings leaves it open', open());
  fire('pointerdown', { target: info });
  ok('a second press keeps it open', open());
  fire('pointerdown', { target: new El({}) });
  ok('a press elsewhere closes it', !open());

  const tools = new El({ 'data-tt-tip': 'Native help moved onto the label' }, ['tt-toolsinfo']);
  fire('mouseover', { target: tools });
  fire('pointerdown', { target: tools });
  ok('the (i) on a Settings label stays open when hovered and then clicked', open() && bubble.textContent === 'Native help moved onto the label');
  fire('pointerdown', { target: new El({}) });

  const button = new El({ 'data-tip': 'Undo' });
  fire('mouseover', { target: button });
  fire('pointerdown', { target: button });
  ok('a press on a button with a tooltip still closes it', !open());
}

console.log('\nTowerTorch\'s own texts still show with master theming off');
{
  theming = false;
  const info = new El({ 'data-tip': 'What the plan does' }, ['tt-info']);
  fire('mouseover', { target: info });
  ok('hovering an (i) opens its bubble', open() && bubble.textContent === 'What the plan does');
  fire('mouseout', { target: info, relatedTarget: null });
  fire('pointerdown', { target: info });
  ok('a press on an (i) opens its bubble', open() && bubble.textContent === 'What the plan does');
  fire('pointerdown', { target: new El({}) });
  ok('a press elsewhere closes it', !open());

  const badge = new El({ 'data-tip': 'Stop' }, ['tt-badge']);
  fire('mouseover', { target: badge });
  later(500);
  ok('a TowerTorch badge names its action', open() && bubble.textContent === 'Stop');
  fire('mouseout', { target: badge, relatedTarget: null });

  const native = new El({ title: 'Unraid help' });
  fire('mouseover', { target: native });
  later(500);
  ok('a raw title stays native', !open() && native.getAttribute('title') === 'Unraid help');
  fire('mouseout', { target: native, relatedTarget: null });
  theming = true;
}

console.log('\nThe bubble stays with its anchor');
{
  const icon = new El({ 'data-tip': 'In a window' });
  icon.rect = { left: 100, top: 100, bottom: 120, width: 20, height: 20 };
  fire('mouseover', { target: icon });
  later(500);
  const at = bubble.style.top;
  icon.rect = { left: 100, top: 40, bottom: 60, width: 20, height: 20 };
  tick();
  ok('a window that slides up takes the bubble along', open() && at === '128px' && bubble.style.top === '68px', at + ' ' + bubble.style.top);
  tick();
  ok('it keeps checking while the bubble stands', frames.length === 1);
  icon.gone = true;
  tick();
  ok('an anchor that leaves the page takes its bubble away', !open());
  ok('and the frame loop stops with it', frames.length === 0);
  const hidden = new El({ 'data-tip': 'Hidden' });
  fire('mouseover', { target: hidden });
  later(500);
  hidden.rect = { left: 0, top: 0, bottom: 0, width: 0, height: 0 };
  tick();
  ok('so does one that is hidden in place', !open());
}

console.log('\nA tooltip names a control and waits, an info bubble explains at once');
{
  later(1000);
  const save = new El({ 'data-tip': 'Save' }), undo = new El({ 'data-tip': 'Undo' });
  fire('mouseover', { target: save });
  ok('a control\'s tooltip waits while the pointer settles', !open());
  later(499);
  ok('and still waits just short of 500ms', !open());
  later(1);
  ok('it opens once the pointer has rested 500ms', open() && bubble.textContent === 'Save');
  ok('as the small inverted tooltip', bubble.classList.contains('tt-tip-name') && !bubble.classList.contains('tt-tip-info'));
  fire('mouseout', { target: save, relatedTarget: undo });
  later(100);
  fire('mouseover', { target: undo });
  ok('the next control along the row answers at once', open() && bubble.textContent === 'Undo');
  fire('mouseout', { target: undo, relatedTarget: null });
  later(1000);
  fire('mouseover', { target: save });
  ok('after a pause the wait comes back', !open());
  fire('mouseout', { target: save, relatedTarget: null });
  later(1000);
  ok('a pointer that moves on before the wait ends opens nothing', !open());

  const info = new El({ 'data-tip': 'What the setting does' }, ['tt-info']);
  fire('mouseover', { target: info });
  ok('an (i) opens its bubble at once', open() && bubble.textContent === 'What the setting does');
  ok('as the info bubble', bubble.classList.contains('tt-tip-info') && !bubble.classList.contains('tt-tip-name'));
  fire('mouseout', { target: info, relatedTarget: null });
  later(1000);
  const help = new El({ 'data-tt-tip': 'Native help' }, ['tt-toolsinfo']);
  fire('mouseover', { target: help });
  ok('so does the help glyph on a settings label', open() && bubble.classList.contains('tt-tip-info'));
  fire('mouseout', { target: help, relatedTarget: null });
  later(1000);
  fire('keydown', { key: 'Tab' });
  fire('focusin', { target: save });
  ok('a control reached by the keyboard shows its tooltip at once', open() && bubble.classList.contains('tt-tip-name'));
  fire('focusout', { target: save, relatedTarget: null });
}

console.log('\nA touch screen holds a control to read it, a mouse hovers');
{
  later(1000);
  const touch = (type, target) => fire(type, { target, pointerType: 'touch' });
  const info = new El({ 'data-tip': 'What the setting does' }, ['tt-info']);
  touch('pointerdown', info);
  touch('pointerup', info);
  fire('mouseover', { target: info });
  ok('a tap on an (i) opens its bubble', open() && bubble.textContent === 'What the setting does');
  touch('pointerdown', new El({}));
  ok('a tap elsewhere closes it', !open());

  const stop = new El({ 'data-tip': 'Stop' });
  touch('pointerdown', stop);
  touch('pointerup', stop);
  fire('mouseover', { target: stop });
  later(1000);
  ok('a tap on a control runs it without a tooltip turning up afterwards', !open());

  touch('pointerdown', stop);
  later(449);
  ok('a hold shorter than the long press shows nothing yet', !open());
  later(1);
  ok('holding a control shows its tooltip', open() && bubble.textContent === 'Stop');
  let menu = false;
  fire('contextmenu', { target: stop, preventDefault() { menu = true; } });
  ok('the long press opens no context menu over it', menu);
  let stopped = false, prevented = false;
  touch('pointerup', stop);
  fire('click', { target: stop, preventDefault() { prevented = true; }, stopPropagation() { stopped = true; } });
  ok('the click that ends the hold does not run the control', prevented && stopped);
  ok('and the tooltip stays to be read', open());
  touch('pointerdown', new El({}));
  ok('a tap elsewhere closes it again', !open());

  let ran = true;
  touch('pointerdown', stop);
  touch('pointerup', stop);
  fire('click', { target: stop, preventDefault() { ran = false; }, stopPropagation() { ran = false; } });
  ok('the next tap on it runs the control as usual', ran);

  touch('pointerdown', stop);
  later(200);
  touch('pointercancel', stop);
  later(1000);
  ok('a finger that starts to scroll shows nothing', !open());

  const shared = new El({ 'data-tip': 'Where the notice goes', role: 'img' }, ['glim-nc-info']);
  touch('pointerdown', shared);
  touch('pointerup', shared);
  fire('mouseover', { target: shared });
  ok('a tap opens the (i) of a shared card as well', open() && bubble.textContent === 'Where the notice goes');
  touch('pointerdown', new El({}));
  const foreign = new El({ title: 'Updates this container by itself', role: 'img' }, ['sl-au-info']);
  touch('pointerdown', foreign);
  ok('and the (i) another plugin puts on the page', open() && bubble.textContent === 'Updates this container by itself');
  touch('pointerup', foreign);
  touch('pointerdown', new El({}));

  const tab = new El({ 'data-tt-tip': 'Docker' }, ['tt-navdrag']);
  touch('pointerdown', tab);
  later(1000);
  ok('a long press on a tab is left to arranging the tabs', !open());
  touch('pointerup', tab);

  const raw = new El({ title: 'Unraid help' });
  touch('pointerdown', raw);
  later(450);
  ok('a raw title shows on a hold as well', open() && bubble.textContent === 'Unraid help' && raw.getAttribute('title') === null);
  touch('pointerup', raw);
  touch('pointerdown', new El({}));

  later(1000);
  fire('pointerdown', { target: new El({}), pointerType: 'mouse' });
  fire('mouseover', { target: stop });
  later(500);
  ok('a mouse still opens the tooltip by hovering', open() && bubble.textContent === 'Stop');
  fire('mouseout', { target: stop, relatedTarget: null });

  const css = read('sheets/TowerTorch.Header.css').replace(/\/\*[\s\S]*?\*\//g, '');
  ok('a held control selects no text and opens no callout on a touch screen',
    /@media \(hover: none\) \{\s*:is\(\[data-tip\], \[data-tt-tip\]\) \{[^}]*-webkit-touch-callout: none;[^}]*user-select: none;/.test(css));
}

console.log('\nThe two looks');
{
  const { candidates, tokens, resolve } = require('./cascade');
  const { contrast } = require('./colour');
  const tip = (kind, prop) => { const c = candidates('every', { tag: 'div', id: 'tt-tipfloat', classes: [kind], attrs: {}, states: {}, html: ['tt-popups-on'] }, prop); return c.length ? c[c.length - 1].value : ''; };
  ok('the tooltip is inverted: the text colour under the ground\'s', tip('tt-tip-name', 'background') === 'var(--tt-text)' && tip('tt-tip-name', 'color') === 'var(--tt-surface-base)', tip('tt-tip-name', 'background'));
  ok('the info bubble floats on the window\'s surface in the text colour', tip('tt-tip-info', 'background') === 'var(--tt-surface-window)' && tip('tt-tip-info', 'color') === 'var(--tt-text)', tip('tt-tip-info', 'background'));
  ok('the info bubble reads at the sub-line size and the tooltip stays at the meta size', tip('tt-tip-info', 'font-size') === 'var(--tt-text-subline)' && tip('tt-tip-name', 'font-size') === 'var(--tt-text-meta)');
  const tokenCss = read('sheets/TowerTorch.Tokens.css');
  ok('the tooltip has no arrow, the info bubble\'s arrow takes its surface on both sides',
    /#tt-tipfloat\.tt-tip-name::before \{ display: none; \}/.test(tokenCss) &&
    /#tt-tipfloat\.tt-tip-info::before \{ border-bottom-color: var\(--tt-surface-window\); \}/.test(tokenCss) &&
    /#tt-tipfloat\.tt-tip-info\.tt-tip-above::before \{ border-top-color: var\(--tt-surface-window\); border-bottom-color: transparent; \}/.test(tokenCss));
  for (const [theme, m] of [['dark', tokens(false)], ['light', tokens(true)]]) {
    const r1 = contrast(resolve('var(--tt-surface-base)', m), resolve('var(--tt-text)', m));
    ok(theme + ': the tooltip\'s words read at 4.5:1', r1 >= 4.5, r1.toFixed(2));
    const r2 = contrast(resolve('var(--tt-text)', m), resolve('var(--tt-surface-window)', m));
    ok(theme + ': the info bubble\'s words read at 4.5:1', r2 >= 4.5, r2.toFixed(2));
  }
}

console.log('\nA Dashboard tile keeps its title');
{
  const js = read('scripts/header.js');
  ok('the hover bubble leaves a tbody title alone, Unraid keys the tile by it', /el\.closest\("\[data-tt-tip\], \[data-tip\], \[title\]"\) : null;[\s\S]{0,300}if \(!t \|\| t\.tagName === "TBODY"\) return null;/.test(js));
}

console.log('\nThe sheet');
{
  const css = read('sheets/TowerTorch.Header.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const box = (/(?:^|\n)#tt-tipfloat \{([^}]*)\}/.exec(css) || [])[1] || '';
  ok('the bubble keeps its look with master theming off', !!box && !/tt-popups-on[^{]*#tt-tipfloat/.test(css + read('sheets/TowerTorch.Tokens.css')));
  ok('the bubble text is on the type scale', /font-size: var\(--tt-text-meta\);/.test(box));
  ok('the bubble sets no font stack of its own', !/font-family|font:/.test(box));
  const pinned = (/html\.tt-popups-on #tt-acctinfo-pop \{([^}]*)\}/.exec(css) || [])[1] || '';
  ok('the pinned bubble the account (i) opens matches it', /font-size: var\(--tt-text-meta\);/.test(pinned) && !/font-family/.test(pinned));
  const fade = /@media \(prefers-reduced-motion: no-preference\) \{\s*#tt-tipfloat \{ animation: tt-fade-in var\(--tt-motion-fade-dur, 110ms\) ease both; \}\s*\}/.test(css);
  ok('it fades in from the level token, inside the reduced-motion gate', fade);
  ok('closing has no transition', !/#tt-tipfloat[^{]*\{[^}]*transition/.test(css));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
