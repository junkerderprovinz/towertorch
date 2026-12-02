// Unraid's two quick-scroll arrows are small chips in the bottom right corner, standing on whatever
// is docked at the bottom edge, and show only while the page scrolls, so they never rest over a
// card.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { DIR, candidates } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
const header = read('scripts/header.js');
const tokens = read('sheets/TowerTorch.Tokens.css');
const body = (name) => { const i = header.indexOf('function ' + name + '('); return i < 0 ? '' : header.slice(i, header.indexOf('\n  }\n', i)); };
const all = (el, prop, html) => candidates('every', Object.assign({ states: {}, html: ['tt-popups-on'].concat(html || []) }, el), prop);
const val = (el, prop, html) => { const c = all(el, prop, html); return c.length ? c[c.length - 1].value : null; };
const up = { tag: 'a', classes: ['back_to_top'], attrs: { class: 'back_to_top' } };
const down = { tag: 'a', classes: ['move_to_end'], attrs: { class: 'move_to_end' } };

console.log('\nWhere they sit');
{
  ok('in the bottom corner, on whatever is docked there', val(down, 'bottom') === 'calc(var(--tt-arrows-floor, 0px) + 12px)' && val(up, 'bottom') === val(down, 'bottom'));
  ok('not lifted for an action bar the page may not have', all(down, 'transform').length === 0 && !/--tt-actbar-h, 44px/.test(tokens));
  ok('the down arrow at the content edge, the up arrow one chip to its left', /\+ var\(--tt-md-h, 30px\) \+ 6px\)$/.test(val(up, 'right')) && !/--tt-md-h/.test(val(down, 'right')));
  ok('a chip of the small control height', val(down, 'width') === 'var(--tt-md-h, 30px)' && val(down, 'height') === 'var(--tt-md-h, 30px)');
}

console.log('\nWhen they show');
{
  const hides = (el, html) => all(el, 'opacity', html).some((d) => d.value === '0' && d.selector.includes(':not(.tt-arrows-live)'));
  ok('at rest they are hidden', hides(down) && hides(up));
  ok('and cannot be hit', all(down, 'pointer-events').some((d) => d.value === 'none' && d.selector.includes(':not(.tt-arrows-live)')));
  ok('while the page scrolls they show', !hides(down, ['tt-arrows-live']) && !hides(up, ['tt-arrows-live']));
  ok('keyboard focus keeps one on screen', !hides(Object.assign({}, down, { states: { 'focus-visible': true } })));
  ok('a pointer keeps one on screen, except on a touch screen', /@media \(hover: hover\) \{\s*html\.tt-popups-on:not\(\.tt-arrows-live\) :is\(a\.back_to_top, a\.move_to_end\):not\(:hover\):not\(:focus-visible\)/.test(tokens) && /@media \(hover: none\) \{\s*html\.tt-popups-on:not\(\.tt-arrows-live\) :is\(a\.back_to_top, a\.move_to_end\):not\(:focus-visible\) \{/.test(tokens));
  ok('the fade runs only where motion is allowed, on the fade token', /@media \(prefers-reduced-motion: no-preference\) \{\s*html\.tt-popups-on:not\(\[data-tt-motion="off"\]\) :is\(a\.back_to_top, a\.move_to_end\) \{ transition: opacity var\(--tt-motion-fade-dur\) var\(--tt-motion-ease\)/.test(tokens));
  ok('and no rule outside that gate fades them', !all(down, 'transition').some((d) => /opacity/.test(d.value) && !d.selector.includes('data-tt-motion')));
  ok('the down arrow still goes at the bottom of the page', val(down, 'opacity', ['tt-arrows-live', 'tt-footer-at-bottom']) === '0');
}

// A minimal browser around the scroll handler: the timer runs by hand. A box described by its tag,
// id and classes is found only by a selector that names it.
const named = (list, el) => list.split(',').some((s) => {
  const m = /^(\w*)((?:[#.][-\w]+)*)$/.exec(s.trim());
  return !!m && (!m[1] || m[1] === el.tag) && (m[2].match(/[#.][-\w]+/g) || []).every((p) => (p[0] === '#' ? el.id === p.slice(1) : el.classes.includes(p.slice(1))));
});
function load(docked) {
  const cls = new Set(), vars = {}, timers = [];
  const root = { clientHeight: 800, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) }, style: { setProperty: (k, v) => { vars[k] = v; } } };
  const ctx = vm.createContext({
    document: { documentElement: root, querySelectorAll: (sel) => docked.filter((d) => !d.tag || named(sel, d)) },
    getComputedStyle: (el) => ({ position: el.position }),
    setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; },
    clearTimeout: () => {},
  });
  vm.runInContext('var ttArrowsIdle = 0, ttArrowsFloor = -1;\n' + ['ttArrowsFloorMeasure', 'ttArrowsWake'].map((n) => body(n) + '\n  }\n').join(''), ctx);
  return { ctx, cls, vars, timers };
}
const box = (position, top, height) => ({ position, getBoundingClientRect: () => ({ top, height }) });

console.log('\nThe scroll handler');
{
  const w = load([box('fixed', 744, 56)]);
  w.ctx.ttArrowsWake();
  ok('a scroll shows the arrows', w.cls.has('tt-arrows-live'));
  ok('standing on a docked bar', w.vars['--tt-arrows-floor'] === '56px', w.vars['--tt-arrows-floor']);
  const [f, ms] = w.timers[w.timers.length - 1];
  ok('after a short rest', ms > 500 && ms < 3000, ms);
  f();
  ok('they go again', !w.cls.has('tt-arrows-live'));
  const flow = load([box('relative', 744, 56), box('fixed', 820, 40)]);
  flow.ctx.ttArrowsWake();
  ok('a footer in the page flow or below the fold lifts nothing', flow.vars['--tt-arrows-floor'] === '0px', flow.vars['--tt-arrows-floor']);
  const tagged = (tag, id, classes, b) => Object.assign(b, { tag, id, classes });
  const bars = [['Docker', tagged('div', '', ['js-actions'], box('fixed', 724, 76))], ['Plugins', tagged('div', 'tt-plugbtns', ['tt-dock'], box('fixed', 744, 56))], ['VMs', tagged('div', '', ['js-actions', 'tt-dock'], box('fixed', 754, 46))]];
  for (const [tab, bar] of bars) {
    const w2 = load([tagged('div', 'footer', [], box('fixed', 800, 0)), tagged('div', '', ['tt-bulkbar'], box('fixed', 600, 40)), bar]);
    w2.ctx.ttArrowsWake();
    ok(`the docked bar of the ${tab} tab lifts them, a floating window does not`, w2.vars['--tt-arrows-floor'] === (800 - bar.getBoundingClientRect().top) + 'px', w2.vars['--tt-arrows-floor']);
  }
  ok('the scroll listener is passive', /window\.addEventListener\("scroll", ttArrowsWake, \{ passive: true \}\);/.test(header));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
