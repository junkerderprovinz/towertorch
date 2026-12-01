// The settings page adopts the engine's ui_settings after its first render and then renders again.
// The look on <html> (layout, light, glyphs, shape, motion) is stamped by header.js from this
// browser's copy of those settings, and the page reads it while it renders, the section column
// above all. So the adopt has to reach header.js before the page renders again, or a layout
// changed on another device draws the column in the old one.
const fs = require('fs');
const path = require('path');
const { DIR } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const src = fs.readFileSync(path.join(DIR, 'scripts', 'settings.js'), 'utf8');
const start = src.indexOf('apiRead("config").then(function (c) {');
let body = '';
if (start >= 0) {
  const open = src.indexOf('{', start);
  let d = 0;
  for (let k = open; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) { body = src.slice(open + 1, k); break; } } }
}

console.log('\nThe boot adopt reaches the look on <html> before the page renders again');
ok('the boot reads the engine config', !!body);
if (body) {
  const calls = [];
  const html = { layout: 'flat' };
  const store = { 'tt.layout': 'flat' };
  const window = { ttHeaderApply: () => { calls.push('apply'); html.layout = store['tt.layout']; } };
  const run = new Function('c', 'window', 'adoptUISettings', 'render', 'api', 'collectUISettings', 'pushUISettings', 'uiPending', 'bootBusy', 'shapeDirty', 'shapeIface', 'fullConfig',
    'var shapeIface = shapeIface, fullConfig = fullConfig;\n' + body);
  const adopt = (ui) => { calls.push('adopt'); Object.assign(store, ui); };
  adopt._migrated = false;
  let drawn = null;
  run({ ui_settings: { 'tt.layout': 'cards' } }, window, adopt, () => { calls.push('render'); drawn = html.layout; }, () => {}, () => ({}), () => {}, {}, false, false, '', {});
  ok('header.js applies the adopted look before the page renders', calls.join(' ') === 'adopt apply render', calls.join(' '));
  ok('so the render reads the layout the engine holds', drawn === 'cards', drawn);
  const quiet = [];
  run({ ui_settings: {} }, {}, () => quiet.push('adopt'), () => quiet.push('render'), () => {}, () => ({}), () => {}, {}, false, false, '', {});
  ok('a page without header.js still renders', quiet.join(' ') === 'adopt render', quiet.join(' '));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
