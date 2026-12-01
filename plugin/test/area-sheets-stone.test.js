// The area sheets read GlimStone's stone: every transition takes the motion tokens, no surface,
// text or line is a fixed grey, capitals with tracking stay in the notch and the menu heads, a card
// reads by its step and its elevation, a disabled control is drawn rather than dimmed, and the
// light engine reaches the main action and what is chosen without taking the keyboard ring.
const fs = require('fs');
const path = require('path');
const { DIR, parseRules, candidates } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const SHEETS = ['styles/docker.css', 'sheets/TowerTorch.VmTab.css', 'sheets/TowerTorch.Disks.css', 'sheets/TowerTorch.Dashboard.css',
  'sheets/TowerTorch.Plugins.css', 'sheets/TowerTorch.SettingsGrid.css', 'sheets/TowerTorch.Pictures.css', 'sheets/TowerTorch.Labels.css', 'sheets/TowerTorch.Favorites.css'];
const rules = {};
for (const f of SHEETS) rules[f] = parseRules(fs.readFileSync(path.join(DIR, f), 'utf8'), f);
const all = (fn) => SHEETS.flatMap((f) => rules[f].flatMap((r) => r.decls.filter((d) => fn(d, r)).map((d) => ({ f, r, d }))));
const show = (hits) => hits.slice(0, 4).map((h) => path.basename(h.f) + ': ' + h.r.selector.replace(/\s+/g, ' ').slice(0, 70) + ' { ' + h.d.prop + ': ' + h.d.value.slice(0, 60) + ' }').join(' | ');

// A disk's platter, a vessel's level and a caption's reveal keep their own dials.
const OWN_DIAL = /--tt-motion-(disk|vessel|label|ring)-/;
console.log('\nEvery transition reads the motion engine');
{
  const literal = all((d) => d.prop === 'transition' && !OWN_DIAL.test(d.value) && /(^|[\s,])\d*\.?\d+m?s\b/.test(d.value.replace(/var\([^()]*\)/g, '')));
  ok('no transition has a time of its own', literal.length === 0, show(literal));
  const noCurve = all((d) => d.prop === 'transition' && d.value !== 'none' && !OWN_DIAL.test(d.value) && !/var\(--tt-motion-(ease|spring)\)/.test(d.value));
  ok('every transition takes the ease or the spring', noCurve.length === 0, show(noCurve));
  const springs = all((d) => d.prop === 'transition' && /\b(transform|left|width|translate)\s+var\(--tt-motion-control-dur/.test(d.value));
  ok('what moves springs rather than eases', springs.length === 0, show(springs));
}

// The rainbow palette, the accent fallbacks, a disk's or a vessel's drawing, the ink computed on an
// accent fill and the arrows drawn into a data URI keep their colours.
console.log('\nNo surface, text or line is a fixed grey');
{
  const GREY = /#(?:([0-9a-f])\1\1|([0-9a-f]{2})\2\2)\b/i;
  const ALLOWED = /^--tt-(dk|neutral-ink)|^--tt-dk-/;
  const hits = all((d) => {
    if (ALLOWED.test(d.prop)) return false;
    const v = d.value.replace(/var\([^()]*\)/g, '').replace(/url\([^)]*\)/g, '').replace(/"data:[^"]*"/g, '');
    const m = v.match(/#[0-9a-f]{3,8}\b/gi) || [];
    return m.some((h) => GREY.test(h) && !/^#(fff|ffffff|161616)$/i.test(h) && !(d.prop === 'fill' && /^#fff$/i.test(h)));
  }).filter((h) => !/border-top: 5px solid #cfcfcf/.test(h.d.prop + ': ' + h.d.value));
  ok('every grey reads a token', hits.length === 0, show(hits));
}

// The notch keeps its capitals, and so do the menu heads and a colour's hex digits, as GlimStone's do.
console.log('\nCapitals with tracking stay in the notch');
{
  const KEEP = /\.tt-set-h\b|\.tt-card-head|\.tt-dash-h|\.tt-dk-pb|span\.left|\.tt-pagehead|tt-ctout-title|fieldset > legend|\.tt-menu-h|\.tt-dsel-group|\.tt-set-hexin|\.tt-set-hex\b/;
  const loud = all((d, r) => d.prop === 'text-transform' && d.value === 'uppercase' && !KEEP.test(r.selector));
  ok('no button, badge, tab or table head is in letter-spaced capitals', loud.length === 0, show(loud));
}

console.log('\nA card reads by its step, its edge light and its elevation');
for (const [f, sel] of [['styles/docker.css', '.tt-card'], ['styles/docker.css', '.tt-set-card'], ['sheets/TowerTorch.VmTab.css', 'html.tt-vms-on .tt-vmc'],
  ['sheets/TowerTorch.Plugins.css', 'html.tt-on-plugins.tt-plt-on .tt-plt-card'], ['sheets/TowerTorch.Dashboard.css', 'html.tt-dash-on table.dashboard > tbody'],
  ['sheets/TowerTorch.Disks.css', 'html.tt-dk-on.tt-on-main.tt-sections-main #displaybox section[role="tabpanel"].tt-dk-box']]) {
  const r = rules[f].filter((x) => x.selector.replace(/\s+/g, ' ').trim() === sel && x.decls.some((d) => d.prop === 'background')).pop();
  const bg = r && r.decls.find((d) => d.prop === 'background'), sh = r && r.decls.find((d) => d.prop === 'box-shadow');
  ok(sel.split(' ').pop() + ': on the card step', !!bg && /^var\(--tt-(surface-1|card-bg|bg2|dk-sec)\b/.test(bg.value), bg && bg.value);
  ok(sel.split(' ').pop() + ': with the resting elevation', !!sh && sh.value === 'var(--tt-elev-1)', sh && sh.value);
  ok(sel.split(' ').pop() + ': with no frame', !r.decls.some((d) => /^border(-(top|right|bottom|left))?(-width|-style)?$/.test(d.prop) && !/^(none|0)$/.test(d.value)));
}

console.log('\nA disabled control is drawn, not dimmed');
{
  const DISABLED = /:disabled|\.tt-actoff|is-disabled|tt-dsel-disabled|sl-upd-off|tt-dk-wait/;
  const dimmed = all((d, r) => d.prop === 'opacity' && DISABLED.test(r.selector) && parseFloat(d.value) < 1);
  ok('no disabled rule sets a see-through opacity', dimmed.length === 0, show(dimmed));
  const washed = all((d, r) => DISABLED.test(r.selector) && /--tt-disabled-(wash|ink)/.test(d.value));
  ok('they wear the disabled wash and ink', washed.length >= 10, washed.length + ' declarations');
}

// The halo is a box-shadow, as the keyboard ring is, so on focus the ring has to win.
console.log('\nThe light engine reaches the main action and what is chosen');
{
  const docker = candidates;
  const btn = (states) => ({ tag: 'button', classes: ['tt-btn', 'tt-btn-primary'], attrs: { class: 'tt-btn tt-btn-primary' }, states, html: ['tt-docker-on'], inside: ['.tt-pop'] });
  const top = (el, prop) => { const c = docker('docker', el, prop); return c.length ? c[c.length - 1].value : null; };
  ok('the main action in a window carries the sheen', /var\(--tt-light-sheen\)/.test(top(btn({}), 'background-image') || ''), top(btn({}), 'background-image'));
  ok('and the halo at rest', /var\(--tt-light-halo\)/.test(top(btn({}), 'box-shadow') || ''), top(btn({}), 'box-shadow'));
  ok('while focused it shows the keyboard ring instead', /^0 0 0 var\(--tt-focus-ring-width/.test(top(btn({ focus: true, 'focus-visible': true }), 'box-shadow') || ''), top(btn({ focus: true, 'focus-visible': true }), 'box-shadow'));
  const css = fs.readFileSync(path.join(DIR, 'styles/docker.css'), 'utf8');
  ok('a chosen segment glows', /\.tt-seg-btn\.tt-seg-on:not\(:focus-visible\) \{ background-image: var\(--tt-light-sheen\); box-shadow: var\(--tt-light-halo\); \}/.test(css));
  ok('a chosen settings section glows', /#tt-settings \.tt-set-tabs \.tt-set-tab\.tt-set-tab-on \{[^}]*background-image: var\(--tt-light-sheen\) !important;/.test(css) &&
    /#tt-settings \.tt-set-tabs \.tt-set-tab\.tt-set-tab-on:not\(:focus-visible\) \{ box-shadow: var\(--tt-elev-accent\), var\(--tt-light-halo\) !important; \}/.test(css));
  ok('the action bar\'s main button glows', /tt-bar-primary:not\(:disabled, :focus-visible\) \{ box-shadow: var\(--tt-elev-accent\), var\(--tt-light-halo\) !important; \}/.test(css));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
