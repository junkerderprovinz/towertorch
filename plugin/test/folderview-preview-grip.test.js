// FolderView Plus builds a folder's preview from copies of the containers' own name cells, so
// whatever TowerTorch adds to the logo tile there travels into the preview. The move grip belongs
// to the sortable list alone and stays hidden in every copy.
const { candidates } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const grip = (ctx) => Object.assign({ tag: 'span', classes: ['tt-grip'], attrs: { class: 'tt-grip' }, states: {}, html: ['tt-docker-on'] }, ctx);
const display = (el) => { const c = candidates('docker', el, 'display'); return c.length ? c[c.length - 1].value : null; };

const preview = display(grip({ inside: ['.folder-preview', '#docker_list', '.ui-sortable'], outside: ['.ct-name'] }));
ok('a grip copied into a FolderView Plus preview stays hidden', preview === 'none', preview);
const sortable = display(grip({ inside: ['.ct-name', '#docker_list', '.ui-sortable', '.tt-pick'] }));
ok('the grip still shows on the tile while the list is sortable', sortable === 'inline-flex', sortable);

console.log(fail ? '\nFAIL  ' + fail + ' failed, ' + pass + ' passed' : '\nOK  ' + pass + ' passed');
process.exit(fail ? 1 : 0);
