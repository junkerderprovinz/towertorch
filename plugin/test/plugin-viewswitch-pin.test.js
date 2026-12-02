// The Plugins tab's view switch is pinned to the right end of the tab row, flush with the rightmost
// icon of Unraid's menu bar. A sidebar theme keeps those icons in its menu at the page's left, which
// is no edge for the tab row, so there the switch lines up with the plugin table's right edge.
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

const rect = (left, right, top, height) => ({ left, right, top, height, width: right - left, bottom: top + height });
function el(r, extra) {
  const style = {};
  return Object.assign({ offsetHeight: r.height, getBoundingClientRect: () => r, style: { setProperty: (k, v) => { style[k] = v; }, removeProperty: (k) => { delete style[k]; } }, set: style, querySelectorAll: () => [] }, extra || {});
}
function place(icons, headerIcons) {
  const db = el(rect(8, 1893, 131, 2000));
  const tab = el(rect(16, 200, 143, 30));
  const btn = el(rect(1700, 1866, 143, 30));
  const host = el(rect(1700, 1866, 143, 30), { querySelectorAll: (sel) => (sel === 'input, button' ? [btn] : []) });
  const table = el(rect(16, 1880, 200, 800));
  const document = {
    documentElement: { classList: { contains: (c) => c === 'tt-header-on' } },
    querySelectorAll: (sel) => (/usage-bar/.test(sel) ? icons.map((r) => el(r)) : /data-tt-trig/.test(sel) ? headerIcons.map((r) => el(r)) : []),
    querySelector: (sel) => (/plugin_table/.test(sel) ? table : null),
  };
  const run = new Function('document', 'getComputedStyle', grab('pinTop') + '\nreturn pinTop;')(document, () => ({ paddingRight: '16px' }));
  run(host, tab, db, false);
  return host.set.right;
}

console.log('\nThe view switch keeps the right end of the tab row');
{
  ok('the function is there', !!grab('pinTop'));
  const top = place([rect(1462, 1498, 93, 36), rect(1756, 1792, 93, 36)], [rect(1840, 1876, 93, 36)]);
  ok('top navigation: flush with the rightmost menu icon', top === '17px', top);
  const side = place([rect(20, 56, 400, 36), rect(20, 56, 440, 36)], [rect(64, 100, 480, 36)]);
  ok('sidebar theme: the icons on the left are no edge, the table\'s right edge is', side === '13px', side);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
