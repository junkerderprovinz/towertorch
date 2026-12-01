// The parts every page shares, from TowerTorch's windows and row menu to the colour picker, the
// section bars and the Apps tab, as GlimStone draws them on the stone:
//   · a field rests on a wash with a sunken top edge and lifts under the pointer and the focus
//   · a window's one filled answer catches the light, and its quiet buttons are lit too
//   · whatever is chosen catches the light under glow
//   · a disabled control keeps its shape in the disabled ink, never see-through
//   · letter-spaced capitals stay in the notch
//   · menus and popovers float, and a menu draws every entry alike
//   · a quiet button in a window rests on surface 3, which stands off the window
//   · every transition reads the motion tokens
const fs = require('fs');
const path = require('path');
const { candidates, parseRules, tokens, resolve, DIR } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const css = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Tokens.css'), 'utf8');
// The shared parts follow the token blocks.
const parts = parseRules(css.slice(css.indexOf('/* A TowerTorch window (GlimStone rule 15')), 'parts');
const val = (el, prop, html) => {
  const c = candidates('every', Object.assign({ attrs: {}, states: {}, html: html || ['tt-popups-on'] }, el), prop);
  return c.length ? c[c.length - 1].value : '';
};
const at = (el, states) => Object.assign({}, el, { states });
const dark = tokens(false), light = tokens(true);

console.log('\nFields rest on a wash and lift');
for (const [name, el] of [
  ['the field in a window', { tag: 'input', classes: ['tt-win-in'], inside: ['.tt-win'] }],
  ['the colour panel\'s hex field', { tag: 'input', classes: ['tt-set-hexin'], inside: ['.tt-cpop'] }],
  ['the Apps sidebar\'s search, folded', { tag: 'div', id: 'searchFilter', classes: [], inside: ['li.tt-ca-search-li', '.tt-ca-search-li'], outside: ['.tt-open'] }],
]) {
  ok(name + ' rests on the field wash, sunk at its top edge', val(el, 'background') === 'var(--tt-field-rest)' && val(el, 'box-shadow') === 'var(--tt-field-sink)', val(el, 'background') + ' / ' + val(el, 'box-shadow'));
  ok(name + ' lifts under the pointer', val(at(el, { hover: true }), 'background') === 'var(--tt-field-hover)', val(at(el, { hover: true }), 'background'));
}
for (const [name, el] of [
  ['the field in a window', { tag: 'input', classes: ['tt-win-in'], inside: ['.tt-win'] }],
  ['the colour panel\'s hex field', { tag: 'input', classes: ['tt-set-hexin'], inside: ['.tt-cpop'] }],
]) ok(name + ' is brightest with the focus, pointer or not', val(at(el, { focus: true, hover: true }), 'background') === 'var(--tt-field-focus)');
{
  const apps = { tag: 'div', id: 'searchFilter', classes: ['tt-open'], inside: ['.searchArea'], outside: ['.tt-ca-search-li'] };
  ok('the Apps search, open, is a field too', val(apps, 'background') === 'var(--tt-field-rest)' && val(at(apps, { 'focus-within': true }), 'background') === 'var(--tt-field-focus)');
  ok('the hex field keeps its capitals as a code, with no wide tracking', /\.tt-cpop \.tt-set-hexin \{[^}]*text-transform: uppercase; letter-spacing: \.02em;/.test(css));
  for (const [theme, m] of [['dark', dark], ['light', light]]) {
    const r = contrast(resolve('var(--tt-text)', m), resolve('var(--tt-field-rest)', m), resolve('var(--tt-surface-window)', m));
    ok(theme + ': a field\'s value reads at 4.5:1 on the wash over a window', r >= 4.5, r.toFixed(2));
  }
}

console.log('\nA window\'s buttons are lit');
{
  const btn = { tag: 'span', classes: ['tt-win-btn'], inside: ['.tt-win', '.tt-win-act'], outside: ['.sweet-alert'] };
  const go = { tag: 'span', classes: ['tt-win-btn', 'tt-win-go'], inside: ['.tt-win', '.tt-win-act'], outside: ['.sweet-alert', '.tt-win-reactive'] };
  ok('a quiet button rests on surface 3 with the control\'s light edge', val(btn, 'background') === 'var(--tt-surface-3)' && val(btn, 'box-shadow') === 'var(--tt-elev-control)');
  ok('the filled answer catches the light under glow', val(go, 'background-image') === 'var(--tt-light-sheen)' && val(go, 'box-shadow') === 'var(--tt-elev-accent), var(--tt-light-halo)', val(go, 'box-shadow'));
  ok('its hover steps the fill and keeps the sheen', /^color-mix\(in srgb, var\(--tt-rb-c/.test(val(at(go, { hover: true }), 'background-color')) && val(at(go, { hover: true }), 'background-image') === 'var(--tt-light-sheen)');
  ok('the keyboard ring still wins on focus', /--tt-focus-ring-width/.test(val(at(go, { 'focus-visible': true }), 'box-shadow')));
  ok('in the reactive mode the answer rests quiet, fill and glow alike', /\.tt-win\.tt-win-reactive \.tt-win-btn\.tt-win-go:not\(:hover\) \{ background: var\(--tt-surface-3\); color: var\(--tt-text\); box-shadow: var\(--tt-elev-control\); \}/.test(css));
}

console.log('\nWhat is chosen catches the light');
for (const [name, el, html] of [
  ['the chosen tab on Unraid\'s pages', { tag: 'button', classes: [], attrs: { role: 'tab', 'aria-selected': 'true' }, inside: ['nav.tabs', '.tabs-container'], outside: ['.unapi'] }, ['tt-popups-on', 'tt-page-on']],
  ['the open entry of the Apps sidebar', { tag: 'li', classes: ['caMenuItem', 'selectedMenu'], inside: ['.menuItems', 'ul.caMenu'], has: [] }],
  ['the page the pager is on', { tag: 'a', classes: ['pageNumber', 'pageSelected'], inside: ['.pageNavigation'] }],
  ['the active sort', { tag: 'a', classes: ['sortIcons', 'enabledIcon'] }],
]) ok(name, val(el, 'background-image', html) === 'var(--tt-light-sheen)' && /var\(--tt-light-halo\)/.test(val(el, 'box-shadow', html)), val(el, 'background-image', html) + ' / ' + val(el, 'box-shadow', html));
{
  const tab = { tag: 'button', classes: [], attrs: { role: 'tab' }, inside: ['nav.tabs', '.tabs-container'] };
  ok('Unraid\'s tabs drop its letter-spaced capitals', val(tab, 'text-transform', ['tt-popups-on', 'tt-page-on']) === 'none' && val(tab, 'letter-spacing', ['tt-popups-on', 'tt-page-on']) === 'normal');
}

console.log('\nThe Apps tab\'s main actions catch the light, and rest quiet in the reactive mode');
for (const [name, el] of [
  ['Install on a card', { tag: 'div', classes: ['actionsButton'], inside: ['.tt-castats'] }],
  ['Update on a card', { tag: 'span', classes: ['tt-cs-cta', 'tt-cs-cta-update'], inside: ['.tt-castats'] }],
  ['Install in the info drawer', { tag: 'div', classes: ['caButton', 'actionsPopup'], inside: ['.popupInfo'] }],
]) {
  ok(name, val(el, 'background-image') === 'var(--tt-light-sheen)' && val(el, 'box-shadow') === 'var(--tt-elev-accent), var(--tt-light-halo)', val(el, 'box-shadow'));
  ok(name + ', reactive', val(el, 'box-shadow', ['tt-popups-on', 'tt-apps-rbneutral']) === 'none', val(el, 'box-shadow', ['tt-popups-on', 'tt-apps-rbneutral']));
}
{
  const submit = { tag: 'input', classes: [], attrs: { type: 'submit' }, inside: ['#displaybox'] };
  ok('the Apps settings page\'s Apply', val(submit, 'box-shadow', ['tt-popups-on', 'tt-ca-settings']) === 'var(--tt-elev-accent), var(--tt-light-halo)');
}

console.log('\nA disabled control keeps its shape in the disabled ink');
{
  const del = { tag: 'input', classes: ['tt-prevapps-delbtn'], attrs: { type: 'button' }, inside: ['.multi_installDiv'], states: { disabled: true } };
  ok('the Previous Apps delete, before a card is checked', val(del, 'background') === 'var(--tt-disabled-wash)' && val(del, 'color') === 'var(--tt-disabled-ink)', val(del, 'background'));
  ok('and in the reactive mode too', val(del, 'background', ['tt-popups-on', 'tt-apps-rbneutral']) === 'var(--tt-disabled-wash)');
  const off = { tag: 'input', classes: [], attrs: { type: 'button' }, inside: ['#displaybox'], states: { disabled: true } };
  ok('a button on the Apps settings page', val(off, 'background', ['tt-popups-on', 'tt-ca-settings']) === 'var(--tt-disabled-wash)' && val(at(off, { disabled: true, hover: true }), 'background', ['tt-popups-on', 'tt-ca-settings']) === 'var(--tt-disabled-wash)');
  ok('a number field\'s step at its end', val({ tag: 'span', classes: ['tt-num-step', 'tt-num-off'] }, 'color') === 'var(--tt-disabled-ink)');
  ok('a sidebar entry CA switches off', val({ tag: 'li', classes: ['caMenuItem', 'caMenuDisabled'], inside: ['.menuItems', 'ul.caMenu'] }, 'color') === 'var(--tt-disabled-ink)');
  const faded = parts.filter((r) => /disabled|NoClick|num-off/i.test(r.selector) && r.decls.some((d) => d.prop === 'opacity' && parseFloat(d.value) < 1));
  ok('nothing disabled turns see-through', !faded.length, faded.map((r) => r.selector).join(' | '));
}

console.log('\nLetter-spaced capitals stay in the notch');
{
  const NOTCH = /tt-win-title|tt-sechead-badge|tt-ca-eyebrow > span|tt-av-title|tt-ca-settings #displaybox div\.title|tt-ic-legend|tt-set-hexin|::first-letter/;
  const caps = parts.filter((r) => r.decls.some((d) => d.prop === 'text-transform' && /uppercase/.test(d.value)) && !NOTCH.test(r.selector));
  ok('no other part sets its words in capitals', !caps.length, caps.map((r) => r.selector.replace(/\s+/g, ' ').slice(0, 70)).join(' | '));
  const bar = { tag: 'span', classes: ['left'], inside: ['div.title', '.title'] };
  ok('a section bar on Unraid\'s pages is a group title, 15px and 600', val(bar, 'font-size', ['tt-popups-on', 'tt-page-on']) === 'var(--tt-text-section)' && val(bar, 'font-weight', ['tt-popups-on', 'tt-page-on']) === '600' && val(bar, 'text-transform', ['tt-popups-on', 'tt-page-on']) === 'none');
  ok('a data badge\'s key keeps the case it is written in', !/(^|\})\s*\.tt-b-k \{[^}]*uppercase/.test(css));
}

console.log('\nMenus and popovers float, and a menu draws every entry alike');
{
  ok('the row menu floats', val({ tag: 'div', classes: ['tt-rowmenu'] }, 'box-shadow') === 'var(--tt-elev-2)');
  ok('the colour panel floats', val({ tag: 'div', classes: ['tt-cpop'] }, 'box-shadow') === 'var(--tt-elev-2)');
  const caMenu = { tag: 'div', classes: ['tt-ca-menu'] };
  ok('an app card\'s menu floats on the window\'s surface', val(caMenu, 'background') === 'var(--tt-surface-window)' && val(caMenu, 'box-shadow') === 'var(--tt-elev-2)');
  ok('and leaves CA\'s dividers out', val({ tag: 'hr', classes: [], inside: ['.tt-ca-menu'] }, 'display') === 'none');
  ok('the info drawer floats', val({ tag: 'div', classes: ['sidenav', 'sidenavShow'] }, 'box-shadow') === 'var(--tt-elev-2)');
  ok('a row menu\'s glyph rests grey and lights up with its entry', /\n\.tt-rowmenu-it \.tt-glyph \{ font-size: var\(--tt-text-body\); color: var\(--tt-text-dim\); \}\n\.tt-rowmenu-it:is\(:hover, :focus-visible\) \.tt-glyph \{ color: inherit; \}/.test(css));
}

console.log('\nA quiet button in the info drawer rests on surface 3');
for (const [name, el] of [
  ['Close', { tag: 'span', classes: ['popUpClose'], inside: ['.popupCloseArea'] }],
  ['Support and Pin', { tag: 'div', classes: ['caButton', 'supportPopup'], inside: ['.popupInfo'] }],
  ['the maintainer\'s links', { tag: 'a', classes: ['popupProfile'] }],
  ['the spotlight star', { tag: 'span', classes: ['tt-ic-spot'] }],
  ['Read more', { tag: 'i', classes: ['ca_readmore'], inside: ['#sidenavContent', '.tt-ic-card'] }],
  ['Donate', { tag: 'div', classes: ['caButton', 'donate'], inside: ['#sidenavContent', '.tt-ic-card', '.donateDiv'] }],
]) ok(name, val(el, 'background') === 'var(--tt-surface-3)', val(el, 'background'));
for (const [theme, m] of [['dark', dark], ['light', light]]) {
  const r = contrast(resolve('var(--tt-text-chip)', m), resolve('var(--tt-surface-3)', m));
  ok(theme + ': its words read at 4.5:1', r >= 4.5, r.toFixed(2));
}

console.log('\nEvery transition reads the motion tokens');
{
  const literal = parts.filter((r) => r.decls.some((d) => d.prop === 'transition' && /(^|[\s,(])\.?\d+(\.\d+)?m?s\b/.test(d.value.replace(/var\([^)]*\)/g, ''))));
  ok('no part names a time of its own', !literal.length, literal.map((r) => r.selector.replace(/\s+/g, ' ').slice(0, 70)).join(' | '));
  const eased = parts.filter((r) => r.decls.some((d) => d.prop === 'transition' && /var\(--tt-motion-(control|fade)-dur[^)]*\)(?! var\(--tt-motion-ease\))/.test(d.value)));
  ok('and every colour change takes the one ease', !eased.length, eased.map((r) => r.selector.replace(/\s+/g, ' ').slice(0, 70)).join(' | '));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
