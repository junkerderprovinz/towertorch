// Every choice of a selector on the settings page carries a small glyph before its label, as the
// settings of the other apps in the family do: GlimStone's drawings for that choice, named as in
// its glyphs.json, filled and as a line drawing, and Glyphs.css shows the style data-tt-glyphs asks
// for. The temperature threshold and the server name size offer a value of their own beside their
// presets.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const settings = fs.readFileSync(path.join(DIR, 'scripts/settings.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grabFn(name) {
  const i = settings.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = settings.indexOf('{', i); k < settings.length; k++) { if (settings[k] === '{') d++; else if (settings[k] === '}') { d--; if (!d) return settings.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
// The bracketed option list that starts at `from`, as text.
function listAt(from) {
  let d = 0;
  for (let k = from; k < settings.length; k++) { if (settings[k] === '[') d++; else if (settings[k] === ']') { d--; if (!d) return settings.slice(from, k + 1); } }
  return '';
}

const table = settings.slice(settings.indexOf('var SEG_GLYPHS = {'), settings.indexOf('\n  };', settings.indexOf('var SEG_GLYPHS = {')));
const glyphs = {};
for (const m of table.matchAll(/^\s+(Icon[A-Za-z]+): \["([^"]+)", '([^']+)'(?:, '([^']+)')?\]/gm)) glyphs[m[1]] = { box: m[2], svg: m[3], line: m[4] };
// A glyph built by the page's own helper, on a document that only records what it is given.
const doc = { createElementNS: (ns, tag) => { const attrs = {}; return { tag, attrs, innerHTML: '', setAttribute: (k, v) => { attrs[k] = v; } }; } };
const glyphSvg = new Function('document', grabFn('glyphSvg') + '\nreturn glyphSvg;')(doc);
const segGlyph = new Function('glyphSvg', 'SEG_GLYPHS', grabFn('segGlyph') + '\nreturn segGlyph;')(glyphSvg, Object.fromEntries(Object.entries(glyphs).map(([k, g]) => [k, [g.box, g.svg, g.line]])));

console.log('\nThe glyph set');
ok('it has glyphs', Object.keys(glyphs).length >= 30, Object.keys(glyphs).length);
const stroked = Object.keys(glyphs).filter((k) => /stroke|fill="none"/.test(glyphs[k].svg));
ok('every glyph is a filled shape', stroked.length === 0, stroked.join(' '));
const unsquare = Object.keys(glyphs).filter((k) => { const b = glyphs[k].box.split(' ').map(Number); return b.length !== 4 || b[2] !== b[3]; });
ok('every glyph keeps the square viewBox GlimStone crops to its ink', unsquare.length === 0, unsquare.join(' '));
ok('motion and shape wear the Look settings glyphs the family shares', ['IconMotionOff', 'IconMotionSubtle', 'IconMotionWild', 'IconCornerRound', 'IconCornerSoft', 'IconCornerSquare'].every((n) => glyphs[n]));
ok('so do light, glyph style and layout', ['IconLightOff', 'IconLightEdge', 'IconLightGlow', 'IconLightStone', 'IconGlyphsFilled', 'IconGlyphsLine', 'IconLayoutCards', 'IconLayoutFlat'].every((n) => glyphs[n]));

console.log('\nEvery glyph comes in both styles');
{
  const bare = Object.keys(glyphs).filter((k) => k !== 'IconGlyphsFilled' && !glyphs[k].line);
  ok('every glyph has a line drawing', bare.length === 0, bare.join(' '));
  const odd = Object.keys(glyphs).filter((k) => glyphs[k].line && (!/^<(path|circle|rect|line|polyline|polygon|ellipse|g)\b/.test(glyphs[k].line) || /stroke=|fill="(?!currentColor")/.test(glyphs[k].line)));
  ok('drawn in strokes the group sets', odd.length === 0, odd.join(' '));
  ok('but Filled keeps its solid drop under the line style, or the two tiles of the glyph style would look alike', !glyphs.IconGlyphsFilled.line && !!glyphs.IconGlyphsLine.line);
  const widths = ['Thin', 'Regular', 'Medium', 'Semibold', 'Bold'].map((w) => +(/stroke-width="([\d.]+)"/.exec(glyphs['IconWeight' + w].line || '') || [])[1]);
  ok('the five weights step up in the line style too', widths.every((w, i) => w > 0 && (!i || w > widths[i - 1])), widths.join(' '));
  const s = segGlyph('IconMotionOff');
  ok('a glyph is an <svg> on currentColor, hidden from a screen reader', s.tag === 'svg' && s.attrs.class === 'tt-seg-ico' && s.attrs.fill === 'currentColor' && s.attrs['aria-hidden'] === 'true');
  ok('it carries both drawings on the line set\'s grid, so a change of style needs no redraw', s.attrs.viewBox === '0 0 24 24' &&
    s.innerHTML === '<g class="tt-glyph-filled" transform="matrix(1.7143 0 0 1.7143 0 0)">' + glyphs.IconMotionOff.svg + '</g>' +
      '<g class="tt-glyph-line" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + glyphs.IconMotionOff.line + '</g>', s.innerHTML.slice(0, 120));
  const off = [];
  for (const k of Object.keys(glyphs).filter((n) => glyphs[n].line)) {
    const m = /matrix\(([^)]+)\)/.exec(segGlyph(k).innerHTML), [a, , , d, e, f] = m[1].split(' ').map(Number), [x, y, w] = glyphs[k].box.split(' ').map(Number);
    const near = (u, v) => Math.abs(u - v) < 1e-3;
    if (!(near(a, d) && near(a * x + e, 0) && near(d * y + f, 0) && near(a * (x + w) + e, 24))) off.push(k);
  }
  ok('each filled drawing is scaled from its own viewBox onto that grid', off.length === 0, off.join(' '));
  const solid = segGlyph('IconGlyphsFilled');
  ok('a glyph without a line drawing keeps its own viewBox and its filled drawing alone', solid.attrs.viewBox === glyphs.IconGlyphsFilled.box && solid.innerHTML === glyphs.IconGlyphsFilled.svg);
}

console.log('\nEvery selector on the page names a glyph for each choice');
{
  const lists = [];
  // a row whose options live in a variable is picked up below
  for (const m of settings.matchAll(/(?:segRow|dropRow)\(T\("([^"]+)", "[^"]+"\),\s*\[\[/g)) lists.push({ name: m[1], text: listAt(m.index + m[0].length - 2) });
  for (const v of ['var modes = ', 'var opts = [["list"', 'var presets = ']) {
    const at = settings.indexOf(v);
    lists.push({ name: v, text: listAt(settings.indexOf('[[', at)) });
  }
  for (const p of ['modes.push(["flag"', 'opts.push(["folder"']) lists.push({ name: p, text: '[' + listAt(settings.indexOf('push(', settings.indexOf(p)) + 5) + ']' });
  const tuples = (txt) => [...txt.slice(1, -1).matchAll(/\[("[^"]*"), (?:T\([^)]*\)|"[^"]*")(?:, "(Icon[A-Za-z]+)")?\]/g)];
  const selectors = lists.filter((l) => tuples(l.text).length && tuples(l.text).length <= 6);
  ok('the selectors are found', selectors.length >= 12, selectors.map((l) => l.name).join(' | '));
  const bare = [];
  selectors.forEach((l) => tuples(l.text).forEach((t) => { if (!t[2] || !glyphs[t[2]]) bare.push(l.name + ' ' + t[1]); }));
  ok('every choice names a glyph the set has', bare.length === 0, bare.join(', '));
  const alike = [];
  selectors.forEach((l) => { const lines = tuples(l.text).map((t) => t[2] && glyphs[t[2]] && glyphs[t[2]].line).filter(Boolean); if (new Set(lines).size !== lines.length) alike.push(l.name); });
  ok('the choices of one selector never share a line drawing', alike.length === 0, alike.join(' | '));
  const long = lists.filter((l) => tuples(l.text).length > 6);
  ok('a long list stays a dropdown without glyphs', long.every((l) => tuples(l.text).every((t) => !t[2])), long.map((l) => l.name).join(' '));
}

console.log('\nA preset row takes a value of its own');
{
  const valid = new Function(grabFn('ownValueValid') + '\nreturn ownValueValid;')();
  ok('a value inside the range is taken', valid('65', 30, 110) && valid('30', 30, 110) && valid('110', 30, 110));
  ok('one outside it is not', !valid('29', 30, 110) && !valid('111', 30, 110) && !valid('0', 30, 110) && !valid('1000', 30, 110));
  ok('nor is anything but a whole number', !valid('6.5', 30, 110) && !valid('', 30, 110) && !valid('abc', 30, 110) && !valid('-60', 30, 110));
  const row = grabFn('ownValueRow');
  ok('Eigene is the last choice, after the presets', /o\.presets\.concat\(\[own\]\)/.test(row) && /var own = \["custom", T\("Eigene", "Custom"\)\];/.test(row));
  ok('it wears its glyph only in a selector, not in a dropdown that reads the third entry as a face', /if \(o\.presets\.length < SEG_MAX\) own\.push\("IconCustomValue"\);/.test(row));
  ok('a stored value that is no preset opens on Eigene with its field', /field\.hidden = isPreset\(stored\(\)\);/.test(row) && /field\.hidden \? stored\(\) : "custom"/.test(row));
  ok('a preset hides the field and stores the preset', /field\.hidden = v !== "custom";/.test(row) && /set\(o\.key, v\); onChange\(\);/.test(row));
  ok('only a valid value is stored', /if \(ok\) \{ set\(o\.key, String\(\+num\.value\)\); onChange\(\); \}/.test(row));
  ok('an invalid one says why and goes back to the stored value', /if \(ownValueValid\(num\.value, o\.min, o\.max\)\) return;\s*failed\(num,/.test(row) && /num\.value = stored\(\);/.test(row));
  ok('the selector keeps the row\'s end and the field takes a line of its own under it', /field\.classList\.add\("tt-set-ownline"\);\s*row\.classList\.add\("tt-set-ownrow"\);\s*row\.appendChild\(field\);/.test(row) && /"#tt-settings \.tt-set-row\.tt-set-ownrow\{flex-wrap:wrap;row-gap:8px\}"/.test(settings) && /"#tt-settings \.tt-set-ownline\{flex:0 0 100%;justify-content:flex-end\}"/.test(settings));  const temp = grabFn('tempWarnRow');
  ok('the temperature threshold is one, from 30 to 110 °C', /ownValueRow\(\{\s*key: "tt\.tempwarn", def: "60", min: 30, max: 110, unit: "°C"/.test(temp));
  ok('the status island card uses it', /cI\.appendChild\(tempWarnRow\(syncHeaderBar\)\)/.test(settings));
  ok('the server name size is one, from 10 to 120 px, and the header follows', /cB\.appendChild\(ownValueRow\(\{\s*key: "tt\.brand\.size", def: "30", min: 10, max: 120, unit: "px", presets: SZ,[\s\S]*?\}, syncHeaderBar\)\);/.test(settings));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
