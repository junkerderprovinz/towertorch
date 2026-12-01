// A state button, badge or pill is its state's wash under the state's ink, in the dark and the
// light themes and with the state colours off, and a stopped one the neutral wash under the
// neutral ink. Only a mark keeps the solid state colour: a container's or a VM's state dot. The
// rules are resolved across every sheet the page loads and measured against the page they stand on.
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const last = (page, el, prop) => { const c = candidates(page, el, prop); return c.length ? c[c.length - 1] : null; };

const ROW = ['.tt-enh', '#docker_list'];
const STATES = {
  'a running container\'s switch': [{ tag: 'span', classes: ['tt-badge', 'tt-badge-running', 'tt-badge-toggle'], inside: ['.tt-card-state'], outside: ['.tt-ct-dotrow', '.tt-tile-dot'] }, 'ok'],
  'a paused container\'s switch': [{ tag: 'span', classes: ['tt-badge', 'tt-badge-paused', 'tt-badge-toggle'], inside: ['.tt-card-state'], outside: ['.tt-ct-dotrow', '.tt-tile-dot'] }, 'warn'],
  'a dead container\'s badge': [{ tag: 'span', classes: ['tt-badge', 'tt-badge-dead'], inside: ['.tt-card-state'], outside: ['.tt-ct-dotrow', '.tt-tile-dot'] }, 'err'],
  'a stopped container\'s badge': [{ tag: 'span', classes: ['tt-badge', 'tt-badge-exited'], inside: ['.tt-card-state'], outside: ['.tt-ct-dotrow', '.tt-tile-dot'] }, 'neutral'],
  'the up-to-date badge': [{ tag: 'span', classes: ['green-text'], inside: ROW.concat(['td.updatecolumn', '.tt-c-update']) }, 'ok'],
  'the update-ready badge': [{ tag: 'span', classes: ['orange-text'], inside: ROW.concat(['td.updatecolumn', '.tt-c-update']), outside: ['.exec'] }, 'warn'],
  'the restart warning': [{ tag: 'span', classes: ['tt-b', 'tt-b-warn'] }, 'warn'],
  'a failed run': [{ tag: 'span', classes: ['tt-pill', 'tt-pill-failed'] }, 'err'],
  'a degraded run': [{ tag: 'span', classes: ['tt-pill', 'tt-pill-degraded'] }, 'warn'],
  'a skipped run': [{ tag: 'span', classes: ['tt-pill', 'tt-pill-skipped'] }, 'neutral'],
  'a ready start plan': [{ tag: 'a', classes: ['tt-b', 'tt-plan', 'tt-plan-ready'], attrs: { href: '#' } }, 'ok'],
  'a waiting start plan': [{ tag: 'a', classes: ['tt-b', 'tt-plan', 'tt-plan-pending'], attrs: { href: '#' } }, 'warn'],
  'a failed start plan': [{ tag: 'a', classes: ['tt-b', 'tt-plan', 'tt-plan-failed'], attrs: { href: '#' } }, 'err'],
  'a limit gear with a limit set': [{ tag: 'span', classes: ['tt-limbtn', 'tt-limbtn-set'], html: ['tt-docker-on', 'tt-state-native'] }, 'ok'],
};

console.log('\nOn the Docker page');
for (const [what, [desc, tone]] of Object.entries(STATES)) {
  const el = Object.assign({ attrs: {}, states: {}, html: ['tt-docker-on', 'tt-state-native'] }, desc);
  el.attrs = Object.assign({ class: el.classes.join(' ') }, el.attrs);
  const bg = last('docker', el, 'background'), fg = last('docker', el, 'color');
  ok(`${what}: the ${tone} wash`, !!bg && bg.value === `var(--tt-${tone}-wash)`, bg && bg.selector + ' => ' + bg.value);
  ok(`${what}: under the ${tone} ink`, !!fg && fg.value === `var(--tt-${tone}-ink)`, fg && fg.selector + ' => ' + fg.value);
  for (const light of [false, true]) {
    const map = tokens(light);
    for (const ground of ['--tt-surface-base', '--tt-surface-1']) {
      if (tone === 'neutral' && light) continue;
      const r = contrast(resolve(fg.value, map), resolve(bg.value, map), resolve(`var(${ground})`, map));
      ok(`${what}, ${light ? 'light' : 'dark'}, on ${ground.slice(5)}: reads at 4.5:1`, r >= 4.5, r.toFixed(2) + ':1');
    }
  }
}

// A state button steps to its deeper wash under the pointer, not to a lighter solid.
console.log('\nUnder the pointer');
for (const [what, tag, classes] of [['the start/stop switch of a running container', 'span', ['tt-badge', 'tt-badge-running', 'tt-badge-toggle']], ['a ready start plan', 'a', ['tt-b', 'tt-plan', 'tt-plan-ready']]]) {
  const el = { tag, classes, attrs: { class: classes.join(' '), href: '#' }, states: { hover: true }, html: ['tt-docker-on'], inside: ['.tt-card-state'], outside: ['.tt-ct-dotrow', '.tt-tile-dot'] };
  const bg = last('docker', el, 'background');
  ok(`${what} takes the ok wash's hover step`, !!bg && bg.value === 'var(--tt-ok-wash-hover)', bg && bg.selector + ' => ' + bg.value);
}
{
  const css = fs.readFileSync(path.join(DIR, 'styles/docker.css'), 'utf8');
  ok('the apply-update link steps to the deeper warning wash', /a\.exec:has\(span\.orange-text\):hover \{ background: var\(--tt-warn-wash-hover\); \}/.test(css));
}

// A dot carries no words, so its colour is all it has: it stays solid in the state's colour.
console.log('\nThe state dots stay marks');
const DOTS = [
  ['docker', 'a running container\'s dot in the list', { tag: 'span', classes: ['tt-badge', 'tt-badge-running', 'tt-ct-statedot'], inside: ['.tt-enh', '.tt-ct-dotrow'] }, 'var(--tt-ok)'],
  ['docker', 'a paused container\'s dot in the list', { tag: 'span', classes: ['tt-badge', 'tt-badge-paused', 'tt-ct-statedot'], inside: ['.tt-enh', '.tt-ct-dotrow'] }, 'var(--tt-warn)'],
  ['docker', 'a dead container\'s dot on a tile', { tag: 'span', classes: ['tt-badge', 'tt-badge-dead', 'tt-tile-dot'] }, 'var(--tt-err)'],
  ['docker', 'a stopped container\'s dot on a tile', { tag: 'span', classes: ['tt-badge', 'tt-badge-exited', 'tt-tile-dot'] }, 'var(--tt-badge-neutral)'],
  ['every', 'a paused VM\'s dot', { tag: 'span', classes: ['state', 'tt-badge', 'tt-badge-paused'], inside: ['#kvm_list', 'td.vm-name', '.inner'], html: ['tt-vms-on'] }, 'var(--tt-warn)'],
  ['every', 'a stopped VM\'s dot', { tag: 'span', classes: ['state', 'tt-badge', 'tt-badge-exited'], inside: ['#kvm_list', 'td.vm-name', '.inner'], html: ['tt-vms-on'] }, 'var(--tt-badge-neutral)'],
];
for (const [page, what, desc, want] of DOTS) {
  const el = Object.assign({ attrs: { class: desc.classes.join(' ') }, states: {}, html: ['tt-docker-on'] }, desc);
  const bg = last(page, el, 'background');
  ok(what, !!bg && bg.value === want, bg && bg.selector + ' => ' + bg.value);
}

// The VM tab and the disk tiles wear the same washes, and the scripts paint them inline the same.
console.log('\nThe VM tab, the disk tiles and the Plugins page');
{
  const vm = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.VmTab.css'), 'utf8');
  for (const [cls, tone] of [['running', 'ok'], ['paused', 'warn'], ['dead', 'err']]) {
    ok(`a ${cls} VM badge wears the ${tone} wash`, new RegExp(`#kvm_list \\.tt-badge-${cls}\\s*\\{ background: var\\(--tt-${tone}-wash\\); color: var\\(--tt-${tone}-ink\\); \\}`).test(vm));
  }
  const disks = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Disks.css'), 'utf8');
  ok('a SMART warning chip wears the warning wash', /\.tt-dk-chip\.tt-dk-warn \{ background: var\(--tt-warn-wash\); color: var\(--tt-warn-ink\); \}/.test(disks));
  ok('a disk error chip wears the error wash', /\.tt-dk-chip\.tt-dk-err \{ background: var\(--tt-err-wash\); color: var\(--tt-err-ink\); \}/.test(disks));
  ok('a fill level stays a solid bar', /\.tt-dk-fill\.tt-dk-warn \{ background: var\(--tt-warn\); \}/.test(disks));
  const plugins = fs.readFileSync(path.join(DIR, 'scripts/plugins.js'), 'utf8');
  ok('no plugin pill is painted in a solid state colour', !/"var\(--tt-(ok|warn|err), #[0-9a-f]+\)"/i.test(plugins));
  const docker = fs.readFileSync(path.join(DIR, 'scripts/docker.js'), 'utf8');
  ok('the apply-update link is painted in the warning wash with the native state colours on', /ttUpBg = upNative \? "var\(--tt-warn-wash\)"/.test(docker) && /ttUpFg = upNative \? "var\(--tt-warn-ink\)"/.test(docker));
}

console.log('\nA stopped badge\'s words read on its wash wherever it stands');
{
  const { over, rgba } = require('./colour');
  for (const [theme, map] of [['dark', tokens(false)], ['light', tokens(true)]]) {
    const ink = resolve('var(--tt-neutral-ink)', map), wash = rgba(resolve('var(--tt-neutral-wash)', map)), low = [];
    for (const g of ['--tt-surface-base', '--tt-surface-1', '--tt-surface-2']) {
      const r = contrast(ink, over(wash, rgba(resolve('var(' + g + ')', map))));
      if (r < 4.5) low.push(`${g} ${r.toFixed(2)}:1`);
    }
    ok(`${theme}: 4.5:1 on the ground, a card and a well`, low.length === 0, low.join(', '));
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
