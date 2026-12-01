// GlimStone's light, glyph style and layout are three global axes on <html>: data-tt-light,
// data-tt-glyphs and data-tt-layout, stamped from tt.light, tt.glyphs and tt.layout before the
// first paint and again by header.js, chosen in the Theming card. Stone, the hidden light level,
// is found by five more taps on glow.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const settings = fs.readFileSync(path.join(DIR, 'scripts/settings.js'), 'utf8');
const header = fs.readFileSync(path.join(DIR, 'scripts/header.js'), 'utf8');
const page = fs.readFileSync(path.join(DIR, 'TowerTorch.Header.page'), 'utf8');
const tokens = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grabFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}

// The first-paint script, run against a stand-in <html> for a given storage.
function firstPaint(store) {
  const script = /<script>\s*([\s\S]*?)<\/script>/.exec(page)[1];
  const attrs = {}, classes = new Set();
  const root = { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; }, classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null) };
  new Function('document', 'localStorage', 'location', 'window', script)({ documentElement: root }, localStorage, { pathname: '/Main' }, {});
  return attrs;
}

console.log('\nBefore the first paint the three axes are on <html>');
{
  const a = firstPaint({});
  ok('a fresh install gets the edge light, filled glyphs and cards', a['data-tt-light'] === 'edge' && a['data-tt-glyphs'] === 'filled' && a['data-tt-layout'] === 'cards', JSON.stringify(a));
  const b = firstPaint({ 'tt.light': 'stone', 'tt.glyphs': 'line', 'tt.layout': 'flat' });
  ok('a stored choice is stamped as it is, stone included', b['data-tt-light'] === 'stone' && b['data-tt-glyphs'] === 'line' && b['data-tt-layout'] === 'flat', JSON.stringify(b));
  const c = firstPaint({ 'tt.light': 'neon', 'tt.glyphs': 'dotted', 'tt.layout': 'grid' });
  ok('an unknown value reads as the default', c['data-tt-light'] === 'edge' && c['data-tt-glyphs'] === 'filled' && c['data-tt-layout'] === 'cards', JSON.stringify(c));
}

console.log('\nheader.js stamps them on every page the same way');
{
  ok('data-tt-light from tt.light, edge by default', /setAttribute\("data-tt-light", \/\^\(off\|edge\|glow\|stone\)\$\/\.test\(light\) \? light : "edge"\)/.test(header) && /g\("tt\.light", "edge"\)/.test(header));
  ok('data-tt-glyphs from tt.glyphs, filled by default', /setAttribute\("data-tt-glyphs", g\("tt\.glyphs", "filled"\) === "line" \? "line" : "filled"\)/.test(header));
  ok('data-tt-layout from tt.layout, cards by default', /setAttribute\("data-tt-layout", g\("tt\.layout", "cards"\) === "flat" \? "flat" : "cards"\)/.test(header));
}

// lightRow() with the settings page's helpers stood in: a row is a list of segment buttons
// that keep their click listeners, as modeSelector wires them.
function lightEnv(store) {
  const html = {};
  const rows = [];
  function segRow(label, opts, cur, onChange) {
    const btns = opts.map((o) => ({ value: o[0], listeners: [], capture: [], classList: { contains: () => false } }));
    const row = {
      label, opts, cur, btns,
      parentNode: { replaceChild: (next, old) => { rows.push({ replaced: old, by: next }); } },
      querySelectorAll: () => btns,
      querySelector: () => ({ focus() {} }),
    };
    btns.forEach((b) => { b.listeners.push(() => { if (b.value !== row.cur) { row.cur = b.value; onChange(b.value); } }); });
    btns.forEach((b) => { b.addEventListener = (type, fn, cap) => (cap ? b.capture : b.listeners).push(fn); });
    return row;
  }
  const click = (row, i) => { const b = row.btns[i]; b.capture.forEach((f) => f()); b.listeners.forEach((f) => f()); };
  const api = new Function('store', 'html', 'segRow',
    'function get(k, d) { return k in store ? store[k] : d; }\nfunction set(k, v) { store[k] = String(v); }\n' +
    'function T(de, en) { return en; }\nvar document = { documentElement: { setAttribute: function (k, v) { html[k] = v; } } };\n' +
    grabFn(settings, 'lightLevel') + '\nvar stoneFound = false, stoneTaps = 0;\n' + grabFn(settings, 'lightRow') +
    '\nreturn { lightRow: lightRow };')(store, html, segRow);
  return { api, store, html, rows, click };
}

console.log('\nThe light selector offers off, edge and glow, and stone only once it is found');
{
  const e = lightEnv({});
  const row = e.api.lightRow();
  ok('three levels in GlimStone\'s order, edge chosen on a fresh install', row.opts.map((o) => o[0]).join(',') === 'off,edge,glow' && row.cur === 'edge');
  ok('each level wears GlimStone\'s glyph', row.opts.map((o) => o[2]).join(',') === 'IconLightOff,IconLightEdge,IconLightGlow');
  e.click(row, 2);
  ok('a tap on glow chooses it and stamps it at once', e.store['tt.light'] === 'glow' && e.html['data-tt-light'] === 'glow');
  for (let i = 0; i < 4; i++) e.click(row, 2);
  ok('four more taps leave it at glow', e.store['tt.light'] === 'glow' && e.rows.length === 0);
  e.click(row, 2);
  ok('the fifth finds the stone and the row is drawn again with it', e.store['tt.light'] === 'stone' && e.html['data-tt-light'] === 'stone' && e.rows.length === 1 && e.rows[0].by.opts.length === 4 && e.rows[0].by.cur === 'stone');
}
{
  const e = lightEnv({ 'tt.light': 'stone' });
  const row = e.api.lightRow();
  ok('a stored stone is offered while it is chosen', row.opts.map((o) => o[0]).join(',') === 'off,edge,glow,stone' && row.cur === 'stone');
}
{
  const e = lightEnv({ 'tt.light': 'glow' });
  const row = e.api.lightRow();
  for (let i = 0; i < 3; i++) e.click(row, 2);
  e.click(row, 0);
  e.click(row, 2);
  for (let i = 0; i < 4; i++) e.click(row, 2);
  ok('choosing another level starts the count again', e.store['tt.light'] === 'glow' && e.rows.length === 0);
}

console.log('\nThe Theming card carries the glyph and layout selectors');
{
  ok('Glyphs: filled and line with their glyphs, stored in tt.glyphs', /segRow\(T\("Symbole", "Glyphs"\), \[\["filled", [^\]]*"IconGlyphsFilled"\], \["line", [^\]]*"IconGlyphsLine"\]\][^;]*set\("tt\.glyphs", v\); document\.documentElement\.setAttribute\("data-tt-glyphs", v\)/.test(settings));
  ok('Layout: with and without cards, stored in tt.layout', /segRow\("Layout", \[\["cards", [^\]]*"IconLayoutCards"\], \["flat", [^\]]*"IconLayoutFlat"\]\][^;]*set\("tt\.layout", v\); document\.documentElement\.setAttribute\("data-tt-layout", v\)/.test(settings));
  ok('and the light row', /themingCard\.appendChild\(lightRow\(\)\)/.test(settings));
}

console.log('\nThe light engine in the sheet');
{
  ok('off flattens the dark ramp\'s edge', /html\[data-tt-light="off"\] \{[^}]*--tt-dark-light-edge:\s+inset 0 0 0 0 transparent;/.test(tokens));
  ok('and the light ramp\'s', /html\[data-tt-light="off"\]:is\(\.Theme--white, \.Theme--azure\) \{[^}]*--tt-light-edge:\s+inset 0 0 0 0 transparent;/.test(tokens));
  ok('glow and stone light the accent with a sheen and a halo', /html:is\(\[data-tt-light="glow"\], \[data-tt-light="stone"\]\) \{[^}]*--tt-light-sheen:\s+linear-gradient[^}]*--tt-light-halo:\s+0 0 16px -3px/.test(tokens));
  ok('stone lays its grain only while theming is on', /html\.tt-popups-on\[data-tt-light="stone"\] body::after \{[^}]*pointer-events: none;[^}]*mix-blend-mode: overlay;/.test(tokens));
}

console.log('\nWithout cards a group lies flat on what holds it');
{
  const { candidates, PAGES } = require('./cascade');
  const GROUPS = {
    'a maintenance plan block': { tag: 'div', classes: ['tt-mw-block'], attrs: {}, states: {} },
    'a step group in a progress window': { tag: 'fieldset', classes: [], attrs: {}, states: {}, inside: ['.sweet-alert', '.nchan'] },
    'the parity card on Main': { tag: 'div', classes: ['tt-aop-pcard'], attrs: {}, states: {}, inside: ['#displaybox'] },
  };
  for (const [what, el] of Object.entries(GROUPS)) {
    const html = ['tt-popups-on', 'tt-shares-on', 'tt-on-main', 'tt-sections-main'];
    const sheets = PAGES.every.concat(['styles/maintenance.css']);
    const top = (htmlAttrs) => { const c = candidates(sheets, Object.assign({ html, htmlAttrs }, el), 'background'); return c[c.length - 1]; };
    const flat = top({ 'data-tt-layout': 'flat' }), cards = top({ 'data-tt-layout': 'cards' });
    ok(what + ' is filled with cards and clear without', !!cards && cards.value !== 'transparent' && !!flat && flat.value === 'transparent', (cards && cards.value) + ' / ' + (flat && flat.value));
  }
}

console.log(fail ? '\nFAIL  ' + fail + ' failed, ' + pass + ' passed' : '\nOK  ' + pass + ' passed');
process.exit(fail ? 1 : 0);
