// ShipLog's changelog chip on /Plugins (div.sl-chiprow > a.sl-chip in the version cell) wears the
// badge it wears on the Docker tab: the wash of its state under the state's ink, the neutral wash
// while nothing waits, and no dot, since the colour carries the state. The list row and the tile
// draw it alike. What can quietly break it:
//   · ShipLog's grey 13px link staying under the version, because no rule reaches the plugin table
//   · the waiting update losing its warning colour, or the words their 4.5:1 on the light themes
//   · the tile view, the page's default, dropping the chip, or a tile chip that opens nothing
const fs = require('fs');
const path = require('path');
const { DIR, PAGES, candidates, tokens, resolve } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

// ShipLog's own chip rules, which load on /Plugins beside TowerTorch's.
const SHIPLOG = { name: 'shiplog/styles/docker.css', css:
  '.sl-chip{display:inline-flex;align-items:center;gap:6px;font:13px/1.5 inherit;color:#8a8a8a;cursor:pointer;text-decoration:none}' +
  '.sl-chip:hover{color:#3c8ac0}' +
  '.sl-amp{width:8px;height:8px;border-radius:50%;flex:none}' };
const PAGE = PAGES.every.concat(['sheets/TowerTorch.Plugins.css', 'styles/docker.css']).concat([SHIPLOG]);

const PLACES = { 'list row': { inside: ['#plugin_list'], ground: 'var(--tt-surface-base)', html: ['tt-on-plugins'] },
  tile: { inside: ['.tt-plt-card'], ground: 'var(--tt-surface-1)', html: ['tt-on-plugins', 'tt-plt-on'] } };
const STATES = { ok: 'neutral', grey: 'neutral', mid: 'warn' };
// The Docker tab's chip rules name its table, which /Plugins does not have.
const NOT_DOCKER = ['#docker_list', '.tt-enh', '.tt-grid-holder'];

function chip(place, dot, extra) {
  const p = PLACES[place];
  return Object.assign({ tag: 'a', classes: ['sl-chip'], attrs: { class: 'sl-chip', href: '#' }, states: {}, html: p.html, inside: p.inside, outside: NOT_DOCKER, has: ['.sl-' + dot] }, extra || {});
}
const win = (el, prop) => { const c = candidates(PAGE, el, prop); return c[c.length - 1]; };

console.log('\nEach state wears its wash under its ink, in the list and on a tile');
for (const [place, p] of Object.entries(PLACES)) for (const [dot, tone] of Object.entries(STATES)) {
  for (const [theme, light] of [['dark', false], ['light', true]]) {
    const map = tokens(light);
    const el = chip(place, dot, light ? { html: p.html.concat(['Theme--white']) } : {});
    const bg = win(el, 'background'), fg = win(el, 'color');
    const wantBg = `var(--tt-${tone}-wash)`, wantFg = `var(--tt-${tone}-ink)`;
    ok(`${place}, ${theme}: sl-${dot} rests on ${wantBg} under ${wantFg}`, !!bg && !!fg && bg.value === wantBg && fg.value === wantFg, (bg && bg.value) + ' / ' + (fg && fg.value));
    const r = bg && fg ? contrast(resolve(fg.value, map), resolve(bg.value, map), resolve(p.ground, map)) : 0;
    ok(`${place}, ${theme}: sl-${dot} reads at 4.5:1`, r >= 4.5, r.toFixed(2) + ':1');
  }
}

console.log('\nA badge, not a link');
{
  for (const place of Object.keys(PLACES)) {
    const el = chip(place, 'ok');
    const v = (prop) => { const w = win(el, prop); return w && w.value; };
    ok(`${place}: the pill shape and the small badge size`, v('border-radius') === 'var(--tt-radius-pill)' && v('padding') === 'var(--tt-sm-pad, 3px 11px)' && v('font-size') === 'var(--tt-sm-fs)', [v('border-radius'), v('padding'), v('font-size')].join(' | '));
    ok(`${place}: no underline`, v('text-decoration') === 'none');
    const amp = win({ tag: 'span', classes: ['sl-amp', 'sl-mid'], attrs: { class: 'sl-amp sl-mid' }, states: {}, html: PLACES[place].html, inside: PLACES[place].inside.concat(['.sl-chip']), outside: NOT_DOCKER }, 'display');
    ok(`${place}: the dot goes`, !!amp && amp.value === 'none', amp && amp.selector);
    const hov = win(chip(place, 'mid', { states: { hover: true } }), 'background');
    ok(`${place}: a waiting update hovers to its stronger wash`, !!hov && hov.value === 'var(--tt-warn-wash-hover)', hov && hov.value);
    const quiet = win(chip(place, 'ok', { states: { hover: true } }), 'color');
    ok(`${place}: ShipLog's blue hover does not come back`, !!quiet && quiet.value === 'var(--tt-neutral-ink)', quiet && quiet.selector + ' => ' + quiet.value);
    const ring = win(chip(place, 'ok', { states: { 'focus-visible': true } }), 'box-shadow');
    ok(`${place}: the keyboard focus draws the accent ring`, !!ring && /var\(--tt-focus-ring-width, 2px\) var\(--tt-accent-ink/.test(ring.value), ring && ring.value);
  }
  const off = candidates(PAGE, { tag: 'a', classes: ['sl-chip'], attrs: { class: 'sl-chip' }, states: {}, html: [], inside: ['#plugin_list'], outside: NOT_DOCKER, has: ['.sl-mid'] }, 'background');
  ok('with the Plugins area off no rule paints it', off.length === 0, off.map((c) => c.selector).join(' | '));
}

console.log('\nThe chip stays under the version, whoever draws first');
{
  // ShipLog and TowerTorch fill the cell independently, so the version column goes in before a
  // chip that is already there rather than after it.
  const src = fs.readFileSync(path.join(DIR, 'scripts/plugins.js'), 'utf8');
  ok('the version column goes in ahead of an existing chip row', src.includes('if (!col) { col = el("div", "tt-plugver"); vid.insertBefore(col, vid.querySelector(":scope > .sl-chiprow")); }'));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
