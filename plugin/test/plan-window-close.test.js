// A row's start plan window writes its plan fields to the page's working plan as they change. When
// the window closes, a changed plan is saved, unless the window's own Save, which writes the plan
// too, already did. The gear menu carries no start plan buttons, and starting in the plan's order
// lives in the bar's Alle Container menu.
const fs = require('fs');
const path = require('path');
const { DIR } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const js = fs.readFileSync(path.join(DIR, 'scripts/docker.js'), 'utf8');
function grab(name) {
  const i = js.indexOf('function ' + name + '(');
  if (i < 0) return '';
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}') { d--; if (!d) return js.slice(i, k + 1); } }
  return '';
}

console.log('\nClosing a window runs what it asked for, once, after it is gone');
{
  const order = [];
  const pop = { remove() { order.push('removed'); }, _onClose() { order.push('saved'); } };
  const close = new Function('document', 'ttScrollLock', 'state',
    'var popRo = null, openPop = state.pop, openPopAnchor = {}, popModal = null;\n' + grab('closePop') + '\nreturn function () { closePop(); state.pop = openPop; };')(
    { querySelectorAll: () => [] }, () => {}, { pop });
  close();
  ok('the window goes first, then its close step runs', order.join(' ') === 'removed saved', order.join(' '));
  close();
  ok('a second close finds nothing to run', order.length === 2);
}

console.log('\nThe start plan window saves its plan on close');
{
  ok('a changed plan is saved when the window closes', /pop\._onClose = function \(\) \{ if \(JSON\.stringify\(workingPlan\[name\] \|\| null\) !== planAt\) savePlan\(false\); \};/.test(js));
  ok('the window\'s own Save counts as saved', /bSave\.addEventListener\("click", function \(\) \{ planAt = JSON\.stringify\(workingPlan\[name\] \|\| null\); saveEditor\(/.test(js));
  ok('the plan it opened with is the yardstick', /var planAt = JSON\.stringify\(workingPlan\[name\] \|\| null\);/.test(js));
}

console.log('\nWhere the start order runs from');
{
  const menu = grab('buildMenu');
  ok('the gear menu has no start plan buttons', !/t\("startorder"\)/.test(menu) && !/savePlan/.test(menu));
  ok('the bar\'s Alle Container menu starts in the plan\'s order', /items\.push\(\{ glyph: "Sort", label: t\("startorder"\), run: function \(\) \{ savePlan\(true\); \} \}\)/.test(grab('foldBar')));
  ok('but only while the engine runs', /if \(daemonUp !== false\) items\.push\(\{ glyph: "Sort"/.test(grab('foldBar')));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
