// Every empty card of TowerTorch's areas shows a house picture over its title, from pictures.js:
// the unassigned disks on Main, the shares, the plugins, the Docker and VM grids and a settings
// search that finds nothing.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const made = [];
const document = { createElement: (tag) => { const n = { tagName: tag, children: [], attrs: {}, appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; } }; made.push(n); return n; } };
const window = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
vm.runInNewContext(read('scripts/pictures.js'), { window, document, MutationObserver: function () { this.observe = () => {}; }, Intl });
const P = window.TTPictures;

console.log('\nThe pictures');
ok('the kit draws the empty pictures', typeof P.empty === 'function' && ['disks', 'shares', 'plugins', 'search', 'docker', 'vms'].every((k) => k in P.emptyArt));
for (const [kind, svg] of Object.entries(P.emptyArt)) {
  const parts = [...svg.matchAll(/<g data-part="([\w-]+)"( class="([^"]*)")?>/g)];
  ok(`${kind} comes together on the motion engine`, /^<svg viewBox="[\d. ]+" class="glim-art glim-art-scene" focusable="false">/.test(svg) && parts.length > 1);
  ok(`${kind} stands on nothing and is drawn in flat fills`, !parts.some((m) => m[1] === 'plinth') && !/stroke/.test(svg), parts.map((m) => m[1]).join(','));
  ok(`${kind}: every part carries only its layer`, parts.every((m) => !m[3] || /^glim-art-l[1-7]$/.test(m[3])));
  ok(`${kind} keeps moving once it has landed, with no stray spark`, /glim-art-pop glim-art-idle/.test(svg) && !/data-part="mote/.test(svg));
}
const ids = Object.values(P.emptyArt).flatMap((s) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
ok('no two pictures share a clip id', new Set(ids).size === ids.length);
const box = P.empty('shares', 'Keine Freigaben');
ok('an empty card is its picture over one title', box.className === 'glim-empty' && box.children.map((n) => n.className).join(' ') === 'glim-empty-art glim-empty-title' && box.children[0].attrs['aria-hidden'] === 'true' && box.children[1].textContent === 'Keine Freigaben');

console.log('\nThe areas');
ok('Main without unassigned disks shows the empty bay over the notice', /el\("div", "tt-dk-empty"\)\.appendChild\(window\.TTPictures\.empty\("disks", data\.notice\)\)/.test(read('scripts/disks.js')) || /tt-dk-empty[^\n]*TTPictures\.empty\("disks", data\.notice\)/.test(read('scripts/disks.js')));
ok('Shares without a share show the folder over the notice', /TTPictures\.empty\("shares", data\.notice\)/.test(read('scripts/sharetiles.js')));
ok('Plugins without a plugin show the puzzle piece over the notice', /TTPictures\.empty\("plugins", data\.notice\)/.test(read('scripts/plugintiles.js')));
ok('the Docker grid without a container shows the shipping container, once the engine has answered', /if \(!containers\.length && daemonUp === true && window\.TTPictures\)[\s\S]{0,120}TTPictures\.empty\("docker", t\("noContainers"\)\)/.test(read('scripts/docker.js')));
ok('the VM grid without a VM shows the computer, once Unraid has filled its list', /var none = !Object\.keys\(seen\)\.length && !!document\.querySelector\("#kvm_list tr"\)/.test(read('scripts/vms.js')) && /TTPictures\.empty\("vms", /.test(read('scripts/vms.js')));
const settings = read('scripts/settings.js');
ok('a settings search that finds nothing shows the magnifier and keeps naming the query', /searchEmpty\.innerHTML = '<span class="glim-empty-art" aria-hidden="true">' \+ window\.TTPictures\.emptyArt\.search \+ '<\/span>';/.test(settings) && /emptyHint\.textContent = T\("Keine Einstellung enthält/.test(settings));
ok('it is a flat card like the other empty cards, with no edge or ring around it', /#tt-settings \.tt-set-empty\{[^}]*\}/.test(settings) && !/box-shadow/.test(/#tt-settings \.tt-set-empty\{[^}]*\}/.exec(settings)[0]));
ok('it stands as a column, the picture over its words', /#tt-settings \.tt-set-empty\{display:flex;flex-direction:column;align-items:center;/.test(settings) && !/#tt-settings \.tt-set-empty svg\{/.test(settings));
for (const [sheet, cls] of [['sheets/TowerTorch.Disks.css', 'tt-dk-empty'], ['sheets/TowerTorch.Shares.css', 'tt-sht-empty'], ['sheets/TowerTorch.Plugins.css', 'tt-plt-empty'], ['styles/docker.css', 'tt-grid-empty'], ['sheets/TowerTorch.VmTab.css', 'tt-vm-grid-empty']]) {
  ok(`.${cls} is a card that centres its picture`, new RegExp('\\.' + cls + ' \\{[^}]*flex-direction: column;[^}]*align-items: center;').test(read(sheet)));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
