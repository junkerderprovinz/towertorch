// A native select wrapped into TowerTorch's dropdown stays hidden when the page shows it again
// itself, as the Dashboard's CPU chart toggle does with $('#cpuline').show(), so the tile never
// carries the native control beside TowerTorch's.
const { candidates } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const win = (html, el) => { const c = candidates('every', Object.assign({ states: {}, html }, el), 'display'); return c.length ? c[c.length - 1] : null; };

console.log('\nThe wrapped native select');
{
  const sel = { tag: 'select', classes: ['auto'], id: 'cpuline', attrs: { 'data-tt-tsel': '1' }, inside: ['#displaybox', '.tt-tsel'] };
  const w = win(['tt-popups-on'], sel);
  ok('is hidden by the sheet', !!w && w.value === 'none', w && w.value);
  ok('over an inline display the page writes', !!w && w.important);
  const t = win(['tt-tools-on'], sel);
  ok('under the Tools area as well', !!t && t.value === 'none' && t.important);
  const plain = win(['tt-popups-on'], { tag: 'select', classes: ['auto'], attrs: {}, inside: ['#displaybox'] });
  ok('a select TowerTorch left native is untouched', !plain || plain.value !== 'none');
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
