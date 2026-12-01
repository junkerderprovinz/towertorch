// A row is quiet at rest (GlimStone rules 6 and 33), and quiet means few buttons, not hidden ones:
// a list row's action and its More stay in view, since a touch screen has no hover and a button
// that waits for the pointer cannot be found. A folder tile, which keeps its menu on its logo,
// brings its buttons in with the pointer or the focus. A running container or VM shows no state,
// since running is the normal case. What can quietly break it:
//   · a rule that rests the row's bar invisible again
//   · hiding the tile's buttons with visibility or display, which takes them out of the Tab order,
//     so the keyboard can never bring them in
//   · buttons that are not focusable, so :focus-within never fires
//   · the quiet rule catching the plan chip's readiness dot or an unhealthy container
const fs = require('fs');
const path = require('path');
const { DIR, candidates } = require('./cascade');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const clean = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const flat = (css) => clean(css).replace(/\s+/g, ' ');
const docker = flat(read('styles/docker.css')), vm = flat(read('sheets/TowerTorch.VmTab.css'));

console.log('\nA row\'s buttons stay in view, a tile\'s come in on hover and on focus');
{
  for (const [page, html] of [['docker', ['tt-docker-on']], ['every', ['tt-vms-on']]]) {
    const el = { tag: 'div', classes: ['tt-actbar'], attrs: {}, states: {}, html };
    const op = candidates(page, el, 'opacity').filter((c) => c.value.trim() !== '1');
    ok('tt-actbar (' + page + '): no rule rests it invisible', op.length === 0, op.map((c) => c.selector).join(' | '));
    const hide = candidates(page, el, 'visibility').concat(candidates(page, el, 'display').filter((c) => /none/.test(c.value)));
    ok('tt-actbar (' + page + '): and nothing hides it', hide.length === 0, hide.map((c) => c.selector + ' ' + c.value).join(' | '));
  }
  ok('Docker: a folder tile\'s buttons rest invisible, by opacity', docker.includes('html.tt-docker-on .tt-mrow-act { opacity: 0; transition: opacity var(--tt-motion-fade-dur, 0s) var(--tt-motion-ease); }'));
  ok('Docker: the tile brings them in on hover or focus', docker.includes('html.tt-docker-on .tt-card:is(:hover, :focus-within) .tt-mrow-act { opacity: 1; }'));
  ok('Docker: a touch screen keeps them', docker.includes('@media (hover: none) { html.tt-docker-on .tt-mrow-act { opacity: 1; } }'));
  // Every rule that can reach the tile's opacity or visibility is one of the above, so nothing
  // heavier keeps them on screen or takes them off the Tab order.
  const tile = { tag: 'div', classes: ['tt-mrow-act'], attrs: {}, states: {}, html: ['tt-docker-on'] };
  const op = candidates('docker', tile, 'opacity').map((c) => c.selector);
  ok('tt-mrow-act: only the reveal rules set its opacity', op.length === 3 && op.every((s) => /^html\.tt-docker-on (\.tt-card:is\(:hover, :focus-within\) )?\.tt-mrow-act$/.test(s)), op.join(' | '));
  const hide = candidates('docker', tile, 'visibility').concat(candidates('docker', tile, 'display').filter((c) => /none/.test(c.value)));
  ok('tt-mrow-act: and nothing hides it from the keyboard', hide.length === 0, hide.map((c) => c.selector + ' ' + c.value).join(' | '));
  for (const f of ['scripts/docker.js', 'scripts/vms.js']) {
    const src = read(f);
    const fn = /function actBtn\(icon, tip, fn\) \{[\s\S]*?\n  \}/.exec(src);
    ok(path.basename(f) + ': each live button is reachable by Tab and keyed like a button', !!fn && /window\.TTTheme\.pressable\(b\)/.test(fn[0]) && /aria-label/.test(fn[0]));
  }
  const theme = read('scripts/tt-theme.js');
  ok('pressable() gives the role, a tab stop and Enter and Space', /function pressable\(el\) \{[\s\S]*?setAttribute\("role", "button"\)[\s\S]*?setAttribute\("tabindex", "0"\)[\s\S]*?e\.key === "Enter" \|\| e\.key === " "/.test(theme));
}

console.log('\nA running container shows no state');
{
  const rule = /(html\.tt-docker-on \.tt-enh \.tt-ct-dotrow:has[^{]*)\{ display: none !important; \}/.exec(docker);
  ok('one rule hides the running state in every Docker view', !!rule);
  const sels = rule ? rule[1].split(/,(?![^(]*\))/).map((s) => s.trim()) : [];
  ok('list: the dot row under the name, while its dot says running', sels.includes('html.tt-docker-on .tt-enh .tt-ct-dotrow:has(> .tt-ct-statedot[data-name].tt-badge-running:not(.tt-badge-alert))'));
  ok('card: the state badge', sels.includes('html.tt-docker-on .tt-grid-holder .tt-card-state > .tt-badge-running:not(.tt-badge-alert)'));
  ok('tile: the dot and the word beside it', sels.includes('html.tt-docker-on .tt-grid-holder .tt-tile-dot.tt-badge-running:not(.tt-badge-alert)') && sels.includes('html.tt-docker-on .tt-grid-holder .tt-tile-dot.tt-badge-running:not(.tt-badge-alert) + .tt-tile-status'));
  ok('an unhealthy container keeps its state, every selector excludes the alert', sels.length === 4 && sels.every((s) => s.includes(':not(.tt-badge-alert)')));
  ok('the plan badge carries its dependency state itself, so no dot beside it competes with the reveal', !/depStateDot/.test(read('scripts/docker.js')) && sels[0].includes('[data-name]'));
  ok('VMs: a running VM\'s state badge goes', vm.includes('html.tt-vms-on #kvm_list td.vm-name .inner > span.state.tt-badge-running { display: none !important; }'));
  ok('a stopped one keeps it', !/span\.state\.tt-badge-(exited|paused)\s*\{[^}]*display: none/.test(vm));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
