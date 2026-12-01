// The settings sections stand in GlimStone's settings navigation, a column beside the cards. Every
// section has a glyph, filled and as a line drawing, its plain Unraid name and a stable id, the
// areas follow the main menu as it stands, and a section shows only while its area is on. How the
// column is drawn and ordered is settings-nav.test.js's part.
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

const settings = read('scripts/settings.js');
const secs = settings.slice(settings.indexOf('    var SECS = ['), settings.indexOf('    var SET_GROUPS = ['));

console.log('\nEvery section has a glyph, filled and as a line drawing');
{
  const table = settings.slice(settings.indexOf('var TAB_GLYPHS = {'), settings.indexOf('\n  };', settings.indexOf('var TAB_GLYPHS = {')));
  const glyphs = {};
  for (const m of table.matchAll(/^\s+(\w+): \["([^"]+)", '([^']+)'(?:, '([^']+)')?\]/gm)) glyphs[m[1]] = { vb: m[2], svg: m[3], line: m[4] };
  const ids = [...secs.matchAll(/\{ id: "(\w+)", t: T\(/g)].map((m) => m[1]);
  ok('the column has its sections', ids.length >= 10, ids.join(' '));
  const missing = ids.filter((id) => !glyphs[id]);
  ok('every section id has a glyph', missing.length === 0, missing.join(' '));
  const stroked = Object.keys(glyphs).filter((k) => /stroke=|fill="none"/.test(glyphs[k].svg));
  ok('no filled drawing is a stroked outline', stroked.length === 0, stroked.join(' '));
  const bare = Object.keys(glyphs).filter((k) => !glyphs[k].line || /stroke=/.test(glyphs[k].line));
  ok('every section has a line drawing in strokes, so the line style reaches the column', bare.length === 0, bare.join(' '));
  ok('every glyph names a four-number viewBox', Object.values(glyphs).every((g) => g.vb.split(' ').length === 4));
  ok('each tile is built with its glyph and its label', /b\.appendChild\(tabGlyph\(sc\.id\)\); b\.appendChild\(el\("span", "tt-set-tablbl", sc\.t\)\);/.test(settings));
  ok('the glyph inks on currentColor and hides from screen readers', /return glyphSvg\(TAB_GLYPHS\[id\], "tt-set-tabico"\);/.test(grabFn(settings, 'tabGlyph')) && /svg\.setAttribute\("aria-hidden", "true"\);/.test(grabFn(settings, 'glyphSvg')) && /svg\.setAttribute\("fill", "currentColor"\);/.test(grabFn(settings, 'glyphSvg')));
  ok('a tile keeps its name for a screen reader while only its glyph shows', /b\.setAttribute\("aria-label", sc\.t\);/.test(settings));
}

console.log('\nThe names');
{
  const labels = [...secs.matchAll(/\{ id: "(\w+)", t: T\("([^"]+)", "([^"]+)"\)/g)].map((m) => m[2] + '|' + m[3]);
  ok('every section carries the plain name of its Unraid tab', labels.length >= 10 && labels.every((l) => !/-Tab\b| tabs?\b/.test(l)), labels.join(' '));
  ok('no strip sizing is left', !/sizeSetTabs|tabsPerRow|TAB_GAP/.test(settings));
  ok('no height is stamped on the column, on a render or a scroll', !/--tt-set-tabs-h|tabsHeight|tabsFrame/.test(settings));
}

console.log('\nThe areas follow the main menu as it stands');
{
  ok('the live menu order is read from the page', /document\.querySelectorAll\("#menu \.nav-tile \.nav-item:not\(\.util\) > a\[href\]"\)/.test(settings));
  ok('General comes first', /var SECS = \[\s*\{ id: "general"/.test(settings));
  ok('Info comes last', /SECS\.push\(\{ id: "info"/.test(settings));
  ok('a reordered menu rebuilds the column', /if \(ord9 && ord9 !== lastOrd9\) \{ lastOrd9 = ord9; render\(\); \}/.test(settings));
}

console.log('\nA section shows only while its area is on');
{
  const off = (/  var OFF_BY_DEFAULT = [^;]+;/.exec(settings) || [''])[0];
  const areaOn = (store) => new Function('localStorage', off + '\n' + grabFn(settings, 'areaOn') + '\nreturn areaOn;')({ getItem: (k) => (k in store ? store[k] : null) });
  const fresh = areaOn({});
  ok('the start tab, the header and the shares are off until switched on', !fresh('tt.enable.main') && !fresh('tt.enable.header') && !fresh('tt.enable.shares'));
  ok('the other areas are on until switched off', fresh('tt.enable.docker') && fresh('tt.enable.plugins'));
  ok('General and Info have no switch and always show', fresh(null));
  const set = areaOn({ 'tt.enable.header': '1', 'tt.enable.docker': '0' });
  ok('a stored value wins either way', set('tt.enable.header') && !set('tt.enable.docker'));
  const defaults = [...settings.matchAll(/\["(tt\.enable\.\w+)", T\("[^"]+", "[^"]+"\), "0"[,\]]/g)].map((m) => m[1]).sort().join(' ');
  ok('the areas card agrees on which start off', defaults === 'tt.enable.header tt.enable.main tt.enable.shares', defaults);
  ok('a switched-off area\'s tile leaves the column', /tabBtns\[j\]\.hidden = !on;/.test(grabFn(settings, 'refreshTabs')));
}

console.log('\nThe painter');
{
  const paint = grabFn(settings, 'paintSetTabs');
  ok('only stamps vars, never an inline fill', !/"background"|"color"/.test(paint));
  ok('takes the positions from the shared rbColor, flag palette included', /window\.TTTheme\.rbColor/.test(paint));
  ok('counts the shown tiles, so each owns the place it stands at', /shownTiles\(\)\.forEach\(function \(b, i\)/.test(paint));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
