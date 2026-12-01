// The settings page's section column is GlimStone's SettingsNav. With cards it is a column of card
// tiles in the person's own order, which a drag or Alt and an arrow key changes and "Reset tile
// order" puts back; without cards it is a light list of the rail's rows in titled groups in the
// menu's order. On a phone the list and the page take turns. The order helpers and the column's
// handlers run here against a small stand-in DOM, and the rules are resolved across every sheet the
// settings page loads and measured on the ground they stand on.
const fs = require('fs');
const path = require('path');
const { DIR, PAGES, candidates, tokens, resolve, parseRules, cmp } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
const settings = read('scripts/settings.js');
function grab(name) {
  const i = settings.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = settings.indexOf('{', i); k < settings.length; k++) { if (settings[k] === '{') d++; else if (settings[k] === '}') { d--; if (!d) return settings.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The colour helpers the page takes from tt-theme.js: the ink for a fill, the accent's hover step
// and the rainbow palette.
const ttTheme = read('scripts/tt-theme.js');
const grabIn = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const theme = new Function(grabIn(ttTheme, 'idealText') + '\n' + grabIn(ttTheme, 'accentHovers') +
  '\nreturn { idealText: idealText, accentHovers: accentHovers, RB: ' + /var RB = (\[[^\]]*\]);/.exec(ttTheme)[1] + ' };')();

// The page's module-level helpers over a storage of the test's own, in either language.
function helpers(store, lang) {
  return new Function('store', 'lang',
    'var de = lang === "de"; function T(d, e) { return de ? d : e; }\n' +
    'function get(k, d) { return k in store ? store[k] : d; } function set(k, v) { store[k] = String(v); } function del(k) { delete store[k]; }\n' +
    ['setNavOrder', 'setNavReordered', 'storedSetOrder', 'saveSetOrder', 'moveSetTile', 'reorderStep', 'setNavMoved', 'dragPlace', 'dragShift'].map(grab).join('\n') +
    '\nreturn { setNavOrder, setNavReordered, storedSetOrder, saveSetOrder, moveSetTile, reorderStep, setNavMoved, dragPlace, dragShift, T };')(store, lang || 'en');
}

const OWN = ['general', 'header', 'main', 'docker', 'plugins', 'vms', 'fortress', 'info'];

console.log('\nThe order is the person\'s, and the menu\'s until there is one');
{
  const store = {};
  const h = helpers(store);
  ok('without a stored order the tiles follow the menu', same(h.setNavOrder(OWN, null), OWN) && same(h.setNavOrder(OWN, h.storedSetOrder()), OWN));
  const mine = ['docker', 'general', 'header', 'main', 'plugins', 'vms', 'fortress', 'info'];
  ok('a stored order is followed', same(h.setNavOrder(OWN, mine), mine));
  ok('an id that is gone and a repeated one are dropped', same(h.setNavOrder(OWN, ['gone', 'docker', 'docker'].concat(mine.slice(1))), mine));
  ok('a section the order does not know yet stands after the one before it in the menu',
    same(h.setNavOrder(OWN, ['docker', 'general', 'header', 'main', 'plugins', 'fortress', 'info']), mine));
  ok('and a new first section goes first', same(h.setNavOrder(OWN, ['header', 'main', 'docker', 'plugins', 'vms', 'fortress', 'info']), OWN));
  ok('the menu\'s own order counts as no order of its own', !h.setNavReordered(OWN, null) && !h.setNavReordered(OWN, OWN) && h.setNavReordered(OWN, mine));
  store['tt.setorder'] = '{"a":1}';
  ok('a stored value that is no list reads as none', h.storedSetOrder() === null);
  store['tt.setorder'] = 'not json';
  ok('nor does broken JSON', h.storedSetOrder() === null);
  h.saveSetOrder(OWN, mine);
  ok('a new order is kept under tt.setorder', same(JSON.parse(store['tt.setorder']), mine) && same(h.storedSetOrder(), mine));
  h.saveSetOrder(OWN, OWN.slice());
  ok('one that matches the menu clears the key, so the column follows the menu again', !('tt.setorder' in store));
  const sync = /if \(!same && \/(\^tt\[a-z\]\*\\\.)\/\.test\(String\(k\)\)/.exec(settings);
  ok('the key reaches the engine like every tt.* key', !!sync && new RegExp(sync[1]).test('tt.setorder'));
}

console.log('\nA tile moves among the shown ones');
{
  const h = helpers({});
  const order = ['a', 'b', 'c', 'd'], shown = ['a', 'c', 'd'];
  ok('up one place passes over a hidden section', same(h.moveSetTile(order, shown, 'c', 0), ['c', 'a', 'b', 'd']));
  ok('down one place as well', same(h.moveSetTile(order, shown, 'a', 1), ['b', 'c', 'a', 'd']));
  ok('a long way down lands on the place it was dropped on', same(h.moveSetTile(order, order, 'a', 3), ['b', 'c', 'd', 'a']));
  ok('and up', same(h.moveSetTile(order, order, 'd', 1), ['a', 'd', 'b', 'c']));
  ok('the ends hold', h.moveSetTile(order, shown, 'a', -1) === null && h.moveSetTile(order, shown, 'd', 3) === null);
  ok('a move to its own place or of a hidden tile does nothing', h.moveSetTile(order, shown, 'c', 1) === null && h.moveSetTile(order, shown, 'b', 0) === null);
  const key = (key, mods) => Object.assign({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false }, mods);
  ok('Alt and the up arrow move one place up', h.reorderStep(key('ArrowUp', { altKey: true })) === -1);
  ok('Alt and the down arrow one place down', h.reorderStep(key('ArrowDown', { altKey: true })) === 1);
  ok('a plain arrow or another chord moves nothing', h.reorderStep(key('ArrowDown')) === 0 && h.reorderStep(key('ArrowDown', { altKey: true, shiftKey: true })) === 0 && h.reorderStep(key('ArrowLeft', { altKey: true })) === 0);
  // Three tiles 48px high, 8px apart.
  const boxes = [{ top: 0, h: 48 }, { top: 56, h: 48 }, { top: 112, h: 48 }];
  ok('a held tile passes a neighbour once its leading edge crosses the neighbour\'s middle', h.dragPlace(boxes, 0, 0) === 0 && h.dragPlace(boxes, 0, 40) === 1 && h.dragPlace(boxes, 0, 100) === 2 && h.dragPlace(boxes, 2, -60) === 1);
  ok('the tiles it passes slide one step against it', h.dragShift(1, 0, 2, 56) === -56 && h.dragShift(2, 0, 2, 56) === -56 && h.dragShift(1, 2, 0, 56) === 56 && h.dragShift(0, 1, 2, 56) === 0);
}

console.log('\nA screen reader hears the new place in GlimStone\'s words');
{
  ok('in German', helpers({}, 'de').setNavMoved('Docker', 2, 9) === 'Docker, Platz 2 von 9');
  ok('and in English', helpers({}, 'en').setNavMoved('Docker', 2, 9) === 'Docker, place 2 of 9');
  ok('the reset carries GlimStone\'s words in both languages', /T\("Reihenfolge der Kacheln zurücksetzen", "Reset tile order"\)/.test(settings));
}

// A stand-in for the few DOM calls the column makes.
const doc = { activeElement: null };
class Node {
  constructor(tag, cls, txt) { this.tagName = tag.toUpperCase(); this.className = cls || ''; this.text = txt == null ? '' : String(txt); this.children = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.style = {}; }
  get classList() {
    const s = this, list = () => s.className.split(/\s+/).filter(Boolean);
    return {
      contains: (c) => list().includes(c),
      add: (...c) => { s.className = [...new Set(list().concat(c))].join(' '); },
      remove: (...c) => { s.className = list().filter((x) => !c.includes(x)).join(' '); },
      toggle: (c, on) => { const want = on === undefined ? !list().includes(c) : !!on; if (want) s.classList.add(c); else s.classList.remove(c); return want; },
    };
  }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c; }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this.text = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelectorAll(sel) {
    const m = /^\.([\w-]+)(:not\(\[hidden\]\))?$/.exec(sel), out = [];
    const walk = (n) => n.children.forEach((c) => { if (c.classList.contains(m[1]) && !(m[2] && c.hidden)) out.push(c); walk(c); });
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  focus() { doc.activeElement = this; }
}
const el = (tag, cls, txt) => new Node(tag, cls, txt);
const groupsSrc = /    var SET_GROUPS = \[[\s\S]*?\n    \];/.exec(settings);

function column(layout, store, hiddenIds) {
  const h = helpers(store);
  const SECS = OWN.map((id) => ({ id, t: id[0].toUpperCase() + id.slice(1) }));
  const tabRow = el('nav', 'tt-set-tabs');
  const tabBtns = SECS.map((sc) => { const b = el('button', 'tt-set-tab', sc.t); b.hidden = (hiddenIds || []).includes(sc.id); return b; });
  const env = Object.assign({}, h, {
    tabRow, SECS, tabBtns, el, resetOrderRow: el('div', 'tt-set-row'), refreshed: 0, said: [], built: 0, moved: [],
    document: { documentElement: { getAttribute: (k) => (k === 'data-tt-layout' ? layout : null) }, get activeElement() { return doc.activeElement; } },
  });
  env.refreshTabs = () => { env.refreshed++; };
  env.say = (t) => { env.said.push(t); };
  env.slideTiles = (change) => change();
  env.shownTiles = () => tabRow.querySelectorAll('.tt-set-tab').filter((b) => !b.hidden);
  env.navCards = () => tabRow.classList.contains('tt-set-tiles');
  const fns = new Function('env', 'with (env) { ' + groupsSrc[0] + '\n' + ['groupOf', 'buildNav', 'navKey', 'moveTile'].map(grab).join('\n') +
    '\nreturn { SET_GROUPS: SET_GROUPS, buildNav: buildNav, navKey: navKey, moveTile: moveTile }; }')(env);
  Object.assign(env, fns);
  return env;
}

console.log('\nWithout cards the sections stand in titled groups');
{
  ok('the groups are declared in the page', !!groupsSrc);
  const c = column('flat', {});
  ok('TowerTorch, the areas and the rest, named in both languages', c.SET_GROUPS.map((g) => g.t).join('|') === 'TowerTorch|Areas|More' &&
    /\{ id: "areas", t: T\("Bereiche", "Areas"\) \}/.test(groupsSrc[0]) && /t: T\("Mehr", "More"\)/.test(groupsSrc[0]));
  c.buildNav();
  const groups = c.tabRow.children;
  ok('the column is the light list', c.tabRow.classList.contains('tt-set-list') && !c.tabRow.classList.contains('tt-set-tiles'));
  ok('three groups, each a group named by its title', groups.length === 3 && groups.every((g) => g.classList.contains('tt-set-group') && g.getAttribute('role') === 'group' && g.getAttribute('aria-labelledby') === g.children[0].id && !!g.children[0].id && g.children[0].classList.contains('tt-set-group-t')));
  const ids = (g) => g.children.slice(1).map((b) => c.SECS[c.tabBtns.indexOf(b)].id);
  ok('General and the header area under TowerTorch', same(ids(groups[0]), ['general', 'header']));
  ok('the menu areas under Areas, in the menu\'s order', same(ids(groups[1]), ['main', 'docker', 'plugins', 'vms']));
  ok('and the fortress just above Info at the end', same(ids(groups[2]), ['fortress', 'info']));
  const s = column('flat', { 'tt.setorder': JSON.stringify(['info', 'docker', 'general', 'header', 'main', 'plugins', 'vms', 'fortress']) });
  s.buildNav();
  ok('a stored order waits while the list is without cards', same(s.tabRow.children[1].children.slice(1).map((b) => s.SECS[s.tabBtns.indexOf(b)].id), ['main', 'docker', 'plugins', 'vms']));
  ok('a row there offers no reordering keys', s.tabBtns.every((b) => b.getAttribute('aria-keyshortcuts') === null));
  ok('the switched-off sections and the empty groups are hidden by the refresh', s.refreshed === 1 && /\.tt-set-group"\), function \(g9\) \{ g9\.hidden = !g9\.querySelector\("\.tt-set-tab:not\(\[hidden\]\)"\); \}/.test(grab('refreshTabs')));
}

console.log('\nWith cards the tiles stand in one column in the person\'s order');
{
  const mine = ['docker', 'general', 'header', 'main', 'plugins', 'vms', 'fortress', 'info'];
  const c = column('cards', { 'tt.setorder': JSON.stringify(mine) });
  c.buildNav();
  ok('the column is the tile column with no group titles', c.tabRow.classList.contains('tt-set-tiles') && c.tabRow.children.every((b) => b.classList.contains('tt-set-tab')));
  ok('in the stored order', same(c.tabRow.children.map((b) => c.SECS[c.tabBtns.indexOf(b)].id), mine));
  ok('every tile names its reordering keys', c.tabBtns.every((b) => b.getAttribute('aria-keyshortcuts') === 'Alt+ArrowUp Alt+ArrowDown'));
  ok('the reset shows while the order is the person\'s', c.resetOrderRow.hidden === false);
  const f = column('cards', {});
  f.buildNav();
  ok('without one they follow the menu', same(f.tabRow.children.map((b) => f.SECS[f.tabBtns.indexOf(b)].id), OWN));
  ok('and the reset stays out of the way', f.resetOrderRow.hidden === true);
  ok('the reset clears the order and builds the column again', /del\("tt\.setorder"\); buildNav\(\);/.test(settings));
  ok('a change of layout builds the column again', /set\("tt\.layout", v\); document\.documentElement\.setAttribute\("data-tt-layout", v\); buildNav\(\);/.test(settings));
}

console.log('\nThe keyboard: the arrows walk the column, Alt and an arrow move a tile');
{
  const store = {};
  const c = column('cards', store, ['header']);
  c.buildNav();
  const tiles = c.shownTiles();
  const press = (key, mods) => { let prevented = false; c.navKey(Object.assign({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, preventDefault: () => { prevented = true; } }, mods)); return prevented; };
  tiles[0].focus();
  press('ArrowDown');
  ok('down moves the focus to the next shown tile, past a hidden one', doc.activeElement === tiles[1] && c.SECS[c.tabBtns.indexOf(tiles[1])].id === 'main' && tiles[1].attrs.tabindex === '0' && tiles[0].attrs.tabindex === '-1');
  press('End');
  ok('End goes to the last tile', doc.activeElement === tiles[tiles.length - 1]);
  press('Home');
  ok('Home to the first', doc.activeElement === tiles[0]);
  ok('a key the column does not use passes through', press('a') === false);
  doc.activeElement = tiles[1];
  ok('Alt and down is taken', press('ArrowDown', { altKey: true }) === true);
  const order = JSON.parse(store['tt.setorder'] || 'null');
  ok('and moves the tile one shown place down', !!order && same(order.slice(0, 4), ['general', 'header', 'docker', 'main']), store['tt.setorder']);
  ok('the column is built in the new order', same(c.shownTiles().map((b) => c.SECS[c.tabBtns.indexOf(b)].id).slice(0, 3), ['general', 'docker', 'main']));
  ok('the focus stays on the moved tile', doc.activeElement === tiles[1]);
  ok('and a screen reader hears its new place', c.said[c.said.length - 1] === 'Main, place 3 of 7', c.said.join(' / '));
  doc.activeElement = c.shownTiles()[0];
  press('ArrowUp', { altKey: true });
  ok('the first tile goes no higher', JSON.parse(store['tt.setorder'])[0] === 'general' && c.said.length === 1);
  const f = column('flat', {});
  f.buildNav();
  const ft = f.shownTiles();
  ft[0].focus();
  let taken = false;
  f.navKey({ key: 'ArrowDown', altKey: true, ctrlKey: false, metaKey: false, shiftKey: false, preventDefault: () => { taken = true; } });
  ok('without cards Alt and an arrow move nothing and leave the focus', !taken && doc.activeElement === ft[0] && !f.said.length);
}

console.log('\nA tile opens its section, and on a phone the page then takes the list\'s place');
{
  const calls = [];
  const env = { phoneStep: (v) => calls.push('step ' + v), showSec: (i) => calls.push('show ' + i), phoneNow: () => true, window: { scrollTo: () => calls.push('top') } };
  new Function('env', 'with (env) { ' + grab('openSec') + '\nreturn openSec; }')(env)(3);
  ok('a press leaves the list and shows the section', calls.join(',') === 'step false,show 3,top', calls.join(','));
  const back = /back\.addEventListener\("click", function \(\) \{([\s\S]*?)\}\);/.exec(settings);
  ok('the back link returns to the list and puts the focus on the chosen tile', !!back && /phoneStep\(true\)/.test(back[1]) && /\.tt-set-tab-on/.test(back[1]) && /\.focus\(/.test(back[1]));
  ok('the back link carries the column\'s name', /back\.appendChild\(el\("span", null, NAV_NAME\)\)/.test(settings) && /tabRow\.setAttribute\("aria-label", NAV_NAME\)/.test(settings));
  ok('on a phone the page opens on the list, and a render keeps the step that shows', /if \(setRoot === null\) setRoot = phoneNow\(\);\s*phoneStep\(setRoot\);/.test(settings));
  ok('the chosen section is the current page for a screen reader', /tabBtns\[j\]\.setAttribute\("aria-current", "page"\); else tabBtns\[j\]\.removeAttribute\("aria-current"\)/.test(grab('showSec')));
  ok('and its tile the column\'s one tab stop', /tabBtns\[j\]\.setAttribute\("tabindex", on \? "0" : "-1"\);/.test(grab('showSec')));
}

// The sheets as a window of the given width applies them.
function atWidth(css, width) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '', i = 0;
  while (i < src.length) {
    const at = src.indexOf('@media', i);
    if (at < 0) { out += src.slice(i); break; }
    out += src.slice(i, at);
    const open = src.indexOf('{', at);
    let d = 0, k = open;
    for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } }
    const cond = src.slice(at, open);
    if ([...cond.matchAll(/(min|max)-width:\s*(\d+)px/g)].every(([, m, n]) => (m === 'max' ? width <= +n : width >= +n))) out += src.slice(at, k + 1);
    i = k + 1;
  }
  return out;
}
const DOCKER = read('styles/docker.css');
const sheets = (width) => PAGES.settings.map((f) => (f === 'styles/docker.css' ? { name: f + ' @' + width, css: atWidth(DOCKER, width) } : f));
const WIDE = sheets(1280), MID = sheets(800), PHONE = sheets(400);
const order = (a, b) => (a.important - b.important) || cmp(a.spec, b.spec) || (a.order - b.order);
function win(page, e, prop) {
  const props = prop === 'background-color' ? ['background', 'background-color'] : [prop];
  const c = [].concat(...props.map((p) => candidates(page, e, p))).sort(order);
  return c.length ? c[c.length - 1] : null;
}
const val = (page, e, prop) => { const w = win(page, e, prop); return w ? w.value : null; };
// The cascade takes every ancestor a selector names as present, so a rule that waits for the
// pointer on the tile reaches its glyph at rest too; the glyph at rest leaves those rules out.
const still = (page, e, prop) => { const c = candidates(page, e, prop).filter((x) => !/:hover|:focus-visible/.test(x.selector)); return c.length ? c[c.length - 1].value : null; };
const TILE = (o) => Object.assign({ tag: 'button', classes: ['tt-set-tab'], attrs: { type: 'button' }, states: {}, html: [], inside: ['#tt-settings', '.tt-set-tabs', '.tt-set-tiles'], outside: ['.tt-set-list', '.tt-set-card', '.tt-set-group'] }, o);
const ROW = (o) => Object.assign({ tag: 'button', classes: ['tt-set-tab'], attrs: { type: 'button' }, states: {}, html: [], inside: ['#tt-settings', '.tt-set-tabs', '.tt-set-list', '.tt-set-group'], outside: ['.tt-set-tiles', '.tt-set-card'] }, o);
const CHOSEN = ['tt-set-tab', 'tt-set-tab-on'];
const GLYPH = (inside, outside, states) => ({ tag: 'svg', classes: ['tt-set-tabico'], attrs: {}, states: states || {}, html: [], inside, outside: outside.concat(['.tt-set-chev', '.tt-set-back', '.tt-set-empty', '.tt-set-vp']) });
const COL = (cls, outside) => ({ tag: 'nav', classes: ['tt-set-tabs'].concat(cls), attrs: {}, states: {}, html: [], inside: ['#tt-settings', '.tt-set-body'], outside });

// The dark theme's tokens, and the light theme's with the island the tiles take on it.
const DARK = tokens(false);
const islandRule = parseRules(atWidth(DOCKER, 1280)).find((r) => /Theme--white/.test(r.selector) && /\.tt-set-tiles/.test(r.selector));
const LIGHT_PAGE = tokens(true);
const LIGHT_TILES = Object.assign({}, LIGHT_PAGE, islandRule ? Object.fromEntries(islandRule.decls.map((d) => [d.prop, d.value])) : {});
const ink = (fg, bg, map, ground) => contrast(resolve(fg, map), resolve(bg, map), resolve(ground || 'var(--tt-surface-base)', map));

console.log('\nWith cards: GlimStone 5\'s tile column');
{
  const col = COL(['tt-set-tiles'], ['.tt-set-list']);
  ok('the column keeps 12px inside its scroll edge for the lift and gives it back',
    val(WIDE, col, 'margin') === '-12px' && val(WIDE, col, 'padding') === '12px' && val(WIDE, col, 'width') === '232px', [val(WIDE, col, 'margin'), val(WIDE, col, 'padding'), val(WIDE, col, 'width')].join(' '));
  ok('the tiles stand 8px apart', val(WIDE, col, 'gap') === '8px');
  ok('the column stays in view while the cards scroll, and scrolls on its own when taller than the window',
    val(WIDE, col, 'position') === 'sticky' && val(WIDE, col, 'top') === '0' && val(WIDE, col, 'overflow-y') === 'auto' && val(WIDE, col, 'max-height') === '100vh');
  const t = TILE();
  ok('a tile is a card: the card\'s surface', val(WIDE, t, 'background-color') === 'var(--tt-surface-1)', val(WIDE, t, 'background-color'));
  ok('with the card\'s lift and light edge', val(WIDE, t, 'box-shadow') === 'var(--tt-elev-1)', val(WIDE, t, 'box-shadow'));
  ok('48px high with 16px inside its ends', val(WIDE, t, 'min-height') === '48px' && val(WIDE, t, 'height') === 'auto' && val(WIDE, t, 'padding') === '4px 16px', [val(WIDE, t, 'min-height'), val(WIDE, t, 'height'), val(WIDE, t, 'padding')].join(' '));
  ok('in the pill shape, its glyph 12px before its name', val(WIDE, t, 'border-radius') === 'var(--tt-radius-pill)' && val(WIDE, t, 'gap') === '12px');
  const tlbl = { tag: 'span', classes: ['tt-set-tablbl'], attrs: {}, states: {}, html: [], inside: ['#tt-settings', '.tt-set-tiles', '.tt-set-tab'], outside: ['.tt-set-list'] };
  ok('its words start beside the glyph, though a button would centre them', val(WIDE, t, 'justify-content') === 'flex-start' && val(WIDE, t, 'text-align') === 'start' &&
    val(WIDE, TILE({ classes: CHOSEN }), 'justify-content') === 'flex-start' && val(WIDE, tlbl, 'text-align') === null && val(WIDE, tlbl, 'flex') === '1 1 auto',
  [val(WIDE, t, 'justify-content'), val(WIDE, t, 'text-align'), val(WIDE, tlbl, 'text-align')].join(' '));
  ok('on a phone too, where the tiles stand across the width', val(PHONE, t, 'justify-content') === 'flex-start' && val(PHONE, t, 'text-align') === 'start');
  ok('words at the body size, 500, in the sub step', val(WIDE, t, 'font-size') === 'var(--tt-text-body)' && val(WIDE, t, 'font-weight') === '500' && val(WIDE, t, 'color') === 'var(--tt-text-chip)');
  const g = GLYPH(['#tt-settings', '.tt-set-tiles', '.tt-set-tab'], ['.tt-set-list', '.tt-set-tab-on']);
  ok('a 20px glyph, muted at rest', val(WIDE, g, 'width') === '20px' && still(WIDE, g, 'color') === 'var(--tt-text-dim)', val(WIDE, g, 'width') + ' ' + still(WIDE, g, 'color'));
  ok('a long name takes a second line and no more', /-webkit-line-clamp:\s*2/.test(atWidth(DOCKER, 1280).match(/#tt-settings \.tt-set-tiles \.tt-set-tablbl \{[^}]*\}/)[0]));
  for (const [what, map] of [['dark', DARK], ['light', LIGHT_TILES]]) {
    const r = ink(val(WIDE, t, 'color'), val(WIDE, t, 'background-color'), map, 'var(--tt-surface-base)');
    ok(`${what}: the name reads at 4.5:1 on the tile`, r >= 4.5, r.toFixed(2) + ':1');
    const rg = ink(still(WIDE, g, 'color'), val(WIDE, t, 'background-color'), map);
    ok(`${what}: the resting glyph stands at 3:1`, rg >= 3, rg.toFixed(2) + ':1');
  }
  ok('on the light themes the tiles take the cards\' dark surface', !!islandRule && resolve('var(--tt-surface-1)', LIGHT_TILES) === resolve('var(--tt-dark-1)', LIGHT_TILES) && resolve('var(--tt-elev-1)', LIGHT_TILES) === resolve('var(--tt-dark-elev-1)', LIGHT_TILES));
  ok('and keep the page\'s accent ink for the focus ring outside them', !!islandRule && !islandRule.decls.some((d) => d.prop === '--tt-accent-ink'));
  const hov = TILE({ states: { hover: true } });
  ok('under the pointer an idle tile takes the hover ground and the full text', val(WIDE, hov, 'background-color') === 'var(--tt-hover)' && val(WIDE, hov, 'color') === 'var(--tt-text)');
  for (const [what, map] of [['dark', DARK], ['light', LIGHT_TILES]]) {
    const r = ink('var(--tt-text)', 'var(--tt-hover)', map);
    ok(`${what}: and reads at 4.5:1 there`, r >= 4.5, r.toFixed(2) + ':1');
  }
  const gh = GLYPH(['#tt-settings', '.tt-set-tiles', '.tt-set-tab'], ['.tt-set-list', '.tt-set-tab-on'], { hover: true });
  const ghc = candidates(WIDE, gh, 'color').filter((c) => /:hover/.test(c.selector)).pop();
  ok('its glyph takes its colour then, its rainbow place or the accent\'s ink', !!ghc && ghc.value === 'var(--tt-rb-c, var(--tt-set-glyph))', ghc && ghc.value);
  const on = TILE({ classes: CHOSEN });
  ok('the chosen tile is filled with its colour', /^var\(--tt-rb-c, var\(--tt-accent/.test(val(WIDE, on, 'background-color')), val(WIDE, on, 'background-color'));
  ok('and carries the fill\'s ink at 600', /^var\(--tt-rb-ct, var\(--tt-accent-text/.test(val(WIDE, on, 'color')) && val(WIDE, on, 'font-weight') === '600');
  ok('the light reaches it: the sheen', val(WIDE, on, 'background-image') === 'var(--tt-light-sheen)');
  ok('and it keeps the card\'s lift under the accent\'s and the halo', val(WIDE, on, 'box-shadow') === 'var(--tt-elev-1), var(--tt-elev-accent), var(--tt-light-halo)', val(WIDE, on, 'box-shadow'));
  ok('its glyph takes the ink too', still(WIDE, GLYPH(['#tt-settings', '.tt-set-tiles', '.tt-set-tab-on'], ['.tt-set-list']), 'color') === 'inherit');
  const onHover = TILE({ classes: CHOSEN, states: { hover: true } });
  ok('under the pointer the fill takes its hover step and keeps the ink', val(WIDE, onHover, 'background-color') === 'var(--tt-rb-ch, var(--tt-accent-hover))' && /^var\(--tt-rb-ct/.test(val(WIDE, onHover, 'color')), val(WIDE, onHover, 'background-color'));
  const STEP = (ramp, text) => `var(--tt-accent-hover-${ramp}, color-mix(in srgb, var(--tt-accent) 85%, var(${text})))`;
  ok('the accent\'s hover step is the one the dark ramp stamps', DARK['--tt-accent-hover'] === STEP('dark', '--tt-text'));
  ok('the list on the light themes takes the light ramp\'s', LIGHT_PAGE['--tt-accent-hover'] === STEP('light', '--tt-text'));
  ok('and the tiles there the dark ramp\'s, toward their own text', LIGHT_TILES['--tt-accent-hover'] === STEP('dark', '--tt-dark-text'), LIGHT_TILES['--tt-accent-hover']);
  for (const accent of ['#FCC419', '#1D99F3', '#BE95FF', '#FF8389', '#6FDC8C', '#3b82d0', '#7c3aed', '#e11d48']) {
    const words = theme.idealText(accent) === '#fff' ? '#ffffff' : theme.idealText(accent), h = theme.accentHovers(accent);
    const r = contrast(words, accent);
    ok(`the chosen tile's words read at 4.5:1 on ${accent}`, r >= 4.5, r.toFixed(2) + ':1');
    for (const [what, map, step, text] of [['dark', DARK, h.dark, 'var(--tt-text)'], ['light tiles', LIGHT_TILES, h.dark, 'var(--tt-dark-text)'], ['light list', LIGHT_PAGE, h.light, 'var(--tt-text)']]) {
      const rh = contrast(words, step || `color-mix(in srgb, ${accent} 85%, ${resolve(text, Object.assign({}, map, { '--tt-accent': accent }))})`);
      ok(`and on its hover step, ${what}`, rh >= 4.5, rh.toFixed(2) + ':1');
    }
  }
  const paint = grab('paintSetTabs');
  ok('a rainbow tile brings its own hover step', /b\.style\.setProperty\("--tt-rb-ch", h \|\| "color-mix\(in srgb, " \+ c \+ " 85%, var\(--tt-text\)\)"\)/.test(paint) && /hovers\(c\)\[ramp\]/.test(paint));
  for (const c of theme.RB) {
    const words = theme.idealText(c) === '#fff' ? '#ffffff' : theme.idealText(c), h = theme.accentHovers(c);
    for (const [ramp, map] of [['dark', DARK], ['light', LIGHT_PAGE]]) {
      const rh = contrast(words, resolve(h[ramp] || `color-mix(in srgb, ${c} 85%, var(--tt-text))`, map));
      ok(`the rainbow's ${c} keeps its words at 4.5:1 under the pointer, ${ramp}`, rh >= 4.5, rh.toFixed(2) + ':1');
    }
  }
  const focus = TILE({ classes: CHOSEN, states: { focus: true, 'focus-visible': true } });
  ok('the keyboard ring wins over the lift', /^0 0 0 var\(--tt-focus-ring-width/.test(val(WIDE, focus, 'box-shadow') || ''), val(WIDE, focus, 'box-shadow'));
  ok('on an idle tile too', /^0 0 0 var\(--tt-focus-ring-width/.test(val(WIDE, TILE({ states: { focus: true, 'focus-visible': true } }), 'box-shadow') || ''));
}

console.log('\nWithout cards: the rail\'s rows in a light list');
{
  const col = COL(['tt-set-list'], ['.tt-set-tiles']);
  ok('the column is GlimStone\'s 13.5rem with 4px for the ring and the nudge, given back',
    val(WIDE, col, 'width') === '216px' && val(WIDE, col, 'margin') === '-4px' && val(WIDE, col, 'padding') === '4px', [val(WIDE, col, 'width'), val(WIDE, col, 'margin'), val(WIDE, col, 'padding')].join(' '));
  const r = ROW();
  ok('a row lies on the page with no surface or lift', val(WIDE, r, 'background-color') === 'transparent' && val(WIDE, r, 'box-shadow') === null);
  ok('36px high, 10px inside its ends and between glyph and name', val(WIDE, r, 'height') === '36px' && val(WIDE, r, 'padding') === '0 10px' && val(WIDE, r, 'gap') === '10px');
  ok('in the control\'s radius', val(WIDE, r, 'border-radius') === 'var(--tt-radius-control)');
  ok('its words start beside the glyph', val(WIDE, r, 'justify-content') === 'flex-start' && val(WIDE, r, 'text-align') === 'start');
  const g = GLYPH(['#tt-settings', '.tt-set-list', '.tt-set-tab'], ['.tt-set-tiles', '.tt-set-tab-on']);
  ok('a 16px glyph, muted at rest', val(WIDE, g, 'width') === '16px' && still(WIDE, g, 'color') === 'var(--tt-text-dim)');
  const lbl = { tag: 'span', classes: ['tt-set-tablbl'], attrs: {}, states: {}, html: [], inside: ['#tt-settings', '.tt-set-list'], outside: ['.tt-set-tiles'] };
  ok('a long name is cut short on one line', val(WIDE, lbl, 'white-space') === 'nowrap' && val(WIDE, lbl, 'text-overflow') === 'ellipsis');
  const title = { tag: 'div', classes: ['tt-set-group-t'], attrs: {}, states: {}, html: [], inside: ['#tt-settings', '.tt-set-group'] };
  ok('a group title is small, strong and muted', val(WIDE, title, 'font-size') === 'var(--tt-text-meta)' && val(WIDE, title, 'font-weight') === '600' && val(WIDE, title, 'color') === 'var(--tt-text-dim)' && val(WIDE, title, 'padding') === '14px 10px 4px');
  ok('the first group\'s title starts on the column\'s top line', /\.tt-set-group:first-child > \.tt-set-group-t \{ padding-top: 0; \}/.test(DOCKER));
  for (const [what, map] of [['dark', DARK], ['light', LIGHT_PAGE]]) {
    const rr = ink(val(WIDE, r, 'color'), 'transparent', map);
    ok(`${what}: a row's name reads at 4.5:1 on the page`, rr >= 4.5, rr.toFixed(2) + ':1');
    const rt = ink(val(WIDE, title, 'color'), 'transparent', map);
    ok(`${what}: and a group's title`, rt >= 4.5, rt.toFixed(2) + ':1');
    const rh = ink('var(--tt-text)', 'var(--tt-hover)', map);
    ok(`${what}: a row under the pointer`, rh >= 4.5, rh.toFixed(2) + ':1');
    const rg = ink(still(WIDE, g, 'color'), 'transparent', map);
    ok(`${what}: a resting glyph stands at 3:1`, rg >= 3, rg.toFixed(2) + ':1');
  }
  const on = ROW({ classes: CHOSEN });
  ok('the chosen row wears the rail\'s chosen look', /^var\(--tt-rb-c, var\(--tt-accent/.test(val(WIDE, on, 'background-color')) && /^var\(--tt-rb-ct/.test(val(WIDE, on, 'color')) && val(WIDE, on, 'box-shadow') === 'var(--tt-elev-accent), var(--tt-light-halo)', val(WIDE, on, 'box-shadow'));
  ok('a quiet row nudges aside under the pointer while motion is on', /@media \(prefers-reduced-motion: no-preference\) \{\s*html:not\(\[data-tt-motion="off"\]\) #tt-settings \.tt-set-list \.tt-set-tab:not\(\.tt-set-tab-on\):hover \{ translate: 2px 0; \}/.test(DOCKER));
}

console.log('\nUnraid\'s sidebar themes do not reach the column');
{
  const SIDEBAR = { name: 'unraid sidebar theme', css: `
.Theme--sidebar button[type="button"]:where(:not(.unapi *)) { border: 1px solid var(--button-border); color: var(--button-text-color); background: none; background-color: var(--button-background); }
.Theme--sidebar button:hover[type="button"]:where(:not(.unapi *)) { border-color: var(--hover-button-border); color: var(--hover-button-text-color); background: none; background-color: var(--hover-button-background) !important; }
` };
  const side = [SIDEBAR].concat(WIDE), html = ['Theme--azure', 'Theme--sidebar'];
  ok('an idle tile keeps its hover', val(side, TILE({ html, states: { hover: true } }), 'background-color') === 'var(--tt-hover)' && val(side, TILE({ html, states: { hover: true } }), 'color') === 'var(--tt-text)');
  ok('the chosen one its fill and ink', /^var\(--tt-rb-ch, /.test(val(side, TILE({ html, classes: CHOSEN, states: { hover: true } }), 'background-color')) && /^var\(--tt-rb-ct/.test(val(side, TILE({ html, classes: CHOSEN, states: { hover: true } }), 'color')));
  ok('and no line is drawn round a tile', val(side, TILE({ html }), 'border') === 'none');
}

console.log('\nBetween a phone and 1024px the column shows the glyphs alone');
{
  ok('the list narrows to the glyphs', val(MID, COL(['tt-set-list'], ['.tt-set-tiles']), 'width') === '56px' && val(MID, COL(['tt-set-tiles'], ['.tt-set-list']), 'width') === '72px');
  const lbl = { tag: 'span', classes: ['tt-set-tablbl'], attrs: {}, states: {}, html: [], inside: ['#tt-settings', '.tt-set-tabs', '.tt-set-tiles', '.tt-set-tab'] };
  ok('the names leave the tiles', val(MID, lbl, 'display') === 'none');
  ok('and the group titles the list', val(MID, { tag: 'div', classes: ['tt-set-group-t'], attrs: {}, states: {}, html: [], inside: ['#tt-settings'] }, 'display') === 'none');
  const tips = /window\.__ttSetTabTips = function \(\) \{[\s\S]*?\n    \};/.exec(settings);
  ok('each name moves into its tile\'s bubble then', !!tips && /matchMedia\("\(min-width: 601px\) and \(max-width: 1023px\)"\)/.test(tips[0]) && /b\.setAttribute\("data-tip", SECS\[i\]\.t\)/.test(tips[0]));
}

console.log('\nOn a phone the list and the page take turns');
{
  const phone = parseRules(DOCKER).filter((r) => /max-width: 600px/.test(r.media));
  const rule = (sel) => phone.find((r) => r.selector.split(/,\s*/).includes(sel));
  const hide = (sel) => { const r = rule(sel); return !!r && r.decls.some((d) => d.prop === 'display' && d.value === 'none'); };
  ok('while the list shows, the page waits', hide('.tt-set-body[data-root] > .tt-set-main'));
  ok('while a page shows, the list waits', hide('.tt-set-body:not([data-root]) > .tt-set-tabs'));
  const col = COL(['tt-set-list'], ['.tt-set-tiles']);
  ok('the list stands across the width and scrolls with the page', val(PHONE, col, 'position') === 'static' && val(PHONE, col, 'width') === 'auto' && val(PHONE, col, 'max-height') === 'none');
  ok('its rows are 48px high and in the full text', val(PHONE, ROW(), 'height') === '48px' && val(PHONE, ROW(), 'color') === 'var(--tt-text)');
  const chev = { tag: 'span', classes: ['tt-set-chev'], attrs: {}, states: {}, html: [], inside: ['#tt-settings'] };
  ok('each row and tile leads on with a chevron', val(PHONE, chev, 'display') === 'inline-flex' && val(WIDE, chev, 'display') === 'none');
  ok('muted, and in the fill\'s ink on the chosen one', val(PHONE, Object.assign({}, chev, { outside: ['.tt-set-tab-on'] }), 'color') === 'var(--tt-text-dim)' &&
    val(PHONE, Object.assign({}, chev, { inside: ['#tt-settings', '.tt-set-tab-on'] }), 'color') === 'inherit');
  const back = { tag: 'button', classes: ['tt-set-back'], attrs: { type: 'button' }, states: {}, html: [], inside: ['#tt-settings', '.tt-set-main'] };
  ok('the page starts with the back link', val(PHONE, back, 'display') === 'inline-flex' && val(WIDE, back, 'display') === 'none');
  ok('which keeps its own hover on the sidebar themes', !!/#tt-settings button\.tt-set-back:hover \{ background-color: var\(--tt-hover\) !important;/.exec(DOCKER));
  ok('and shows the keyboard ring', /#tt-settings button\.tt-set-back:focus-visible \{[^}]*box-shadow: 0 0 0 var\(--tt-focus-ring-width, 2px\) var\(--tt-accent-ink/.test(DOCKER));
}

console.log('\nA drag lifts the tile and the others tremble');
{
  ok('the held tile floats over the others on the float\'s shadow', /#tt-settings \.tt-set-tiles > \.tt-set-tab\.tt-set-lift:not\(:focus-visible\) \{ box-shadow: var\(--tt-elev-2\) !important; \}/.test(DOCKER));
  ok('it follows the pointer without lagging behind', /#tt-settings \.tt-set-tiles > \.tt-set-tab\.tt-set-lift \{[^}]*transition: box-shadow/.test(DOCKER));
  ok('the others tremble on the motion level\'s beat while it is held', /#tt-settings \.tt-set-tiles\.tt-set-armed > \.tt-set-tab:not\(\.tt-set-lift\) \{ animation: tt-tremble var\(--tt-motion-tremble-dur, 0s\)/.test(DOCKER));
  ok('and the tiles slide on the shape\'s timing', /translate var\(--tt-motion-shape-dur\) var\(--tt-motion-spring\)/.test(DOCKER.match(/#tt-settings \.tt-set-tab \{[^}]*\}/)[0]));
  ok('a press on a tile is not a text selection or a long-press menu', /#tt-settings \.tt-set-tiles > \.tt-set-tab \{[^}]*-webkit-touch-callout: none;[^}]*user-select: none;/.test(DOCKER));
  ok('a drop opens nothing', /tabRow\.addEventListener\("click", stop, true\);/.test(settings));
  ok('a finger arms the column after resting 450ms, a mouse after moving 4px', /setTimeout\(armDrag, 450\)/.test(settings) && /far > 4\) \{ armDrag\(\);/.test(settings) && /far > 8\)/.test(settings));
  ok('Escape puts a held tile back', /function dragEscape\(e\) \{ if \(e\.key !== "Escape" \|\| !drag\) return;/.test(settings));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
