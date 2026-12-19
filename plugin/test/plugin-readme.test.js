// Unraid's Plugins tab renders the plugin's README.md as its entry, so the README opens with the
// name in bold like every other plugin there. A Markdown heading would turn the name into a page
// title in that list.
const fs = require('fs');
const path = require('path');
const { DIR } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const readme = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8');
const first = readme.split(/\r?\n/)[0];
ok('the Plugins tab entry opens with the name in bold', first === '**TowerTorch**', first);
ok('the entry has no Markdown heading', !/^#/m.test(readme));

console.log(fail ? '\nFAIL  ' + fail + ' failed, ' + pass + ' passed' : '\nOK  ' + pass + ' passed');
process.exit(fail ? 1 : 0);
