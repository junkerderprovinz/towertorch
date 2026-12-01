// The settings search matches the explanations in the bubbles as well as the visible text, shows
// an empty state when nothing matches, and opens with "/". Ctrl+K stays with the command palette.
// The search and the "Open" button are secondary, since a view has one filled accent button.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grabFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
const settings = read('scripts/settings.js');
const header = read('scripts/header.js');

// A row: its visible text and the bubble texts on it and inside it.
class Row {
  constructor(text, tips, own) { this.textContent = text; this.tips = tips || []; this.own = own || null; this.style = { display: '', setProperty(k, v) { this[k] = v; }, removeProperty(k) { this[k] = ''; } }; }
  getAttribute(k) { return k === 'data-tip' ? this.own : null; }
  querySelectorAll() { return this.tips.map((t) => ({ getAttribute: () => t })); }
}
class Card {
  constructor(title, rows) { this.h = new Row(title); this.rows = rows; this.style = new Row('').style; }
  querySelector() { return this.h; }
  querySelectorAll() { return this.rows; }
}

console.log('\nBubble texts are searched too');
const searchText = new Function(grabFn(settings, 'searchText') + '\nreturn searchText;')();
ok('a word only in a bubble inside the row is found', /reloads the page/.test(searchText(new Row('Backup & transfer', ['Import writes them back and reloads the page.']))));
ok('a bubble on the row itself counts', /#fcc419/.test(searchText(new Row('', [], '#FCC419'))));
ok('the visible text still counts', /density/.test(searchText(new Row('Density'))));

console.log('\nThe filter and its empty state');
{
  const cards = [
    new Card('Theming', [new Row('Theming on'), new Row('Motion', ['Off: nothing moves. Wild: main-bar tabs hop on hover.'])]),
    new Card('Notifications', [new Row('Unraid notifications'), new Row('Webhook URL')])
  ];
  const empty = { style: { display: 'none' } }, hint = { textContent: '' };
  const tile = { cls: new Set(['tt-set-tab-on']), attrs: { 'aria-current': 'page' }, classList: { remove(c) { tile.cls.delete(c); } }, removeAttribute(k) { delete tile.attrs[k]; } };
  const fortress = { style: {}, textContent: 'Fortress Join a fortress', getAttribute: () => null, querySelectorAll: () => [] };
  let restored = 0;
  const env = {
    root: { querySelectorAll: (sel) => sel === '.tt-set-card' ? cards : [] },
    tabBtns: [tile], SECS: [{ w: { style: {} } }], searchEmpty: empty, emptyHint: hint, wrapFortress: fortress,
    T: (d, e) => e, searchText, restore: () => { restored++; }
  };
  const runFilter = new Function('env', 'with (env) { ' + grabFn(settings, 'runFilter') + '\nreturn runFilter; }')(env);
  runFilter('hop');
  ok('no tile stays chosen while the matches come from every tab', !tile.cls.has('tt-set-tab-on') && !('aria-current' in tile.attrs));
  ok('a card whose bubble matches stays', cards[0].style.display === '' && cards[0].rows[1].style.display === '');
  ok('its other rows go', cards[0].rows[0].style.display === 'none');
  ok('a card with no match goes', cards[1].style.display === 'none');
  ok('no empty state while something matches', empty.style.display === 'none');
  ok('the fortress card goes when its words do not match', fortress.style.display === 'none');
  runFilter('join');
  ok('and stays when they do, which counts as a match', fortress.style.display === '' && empty.style.display === 'none' && cards.every((c) => c.style.display === 'none'));
  runFilter('zebra');
  ok('nothing matching shows the empty state', empty.style.display === '');
  ok('which names the query', /zebra/.test(hint.textContent));
  runFilter('  ');
  ok('an empty query restores the tabs', restored === 1);
  const restore = grabFn(settings, 'restore');
  ok('restoring hides the empty state again', /searchEmpty\.style\.display = "none";/.test(restore));
  ok('the empty state is no card, so it never takes a rainbow position or a filter pass', /el\("div", "tt-set-empty"\)/.test(settings) && !/"tt-set-card tt-set-empty"/.test(settings));
}

console.log('\nOpening and closing');
{
  ok('"/" opens the search', /if \(e\.key !== "\/" \|\| e\.ctrlKey \|\| e\.metaKey \|\| e\.altKey\) return;/.test(settings));
  ok('but not while typing in a field', /if \(tag === "INPUT" \|\| tag === "TEXTAREA" \|\| tag === "SELECT" \|\| \(t && t\.isContentEditable\)\) return;/.test(settings));
  ok('the key is bound once', /if \(!window\.__ttSetSearchKey\) \{/.test(settings));
  ok('Ctrl+K stays with the command palette', /e\.key === "k" \|\| e\.key === "K"/.test(header) && !/e\.key === "k"|e\.key === "K"/.test(settings));
  ok('Escape clears first and closes on a second press', /if \(setSearch\.value\) \{ setSearch\.value = ""; runFilter\(""\); \} else \{ searchBadge\.classList\.remove\("tt-open"\); setSearch\.blur\(\); \}/.test(settings));
  ok('closing the badge resets the filter', /setSearch\.value = ""; runFilter\(""\); \} \}\);/.test(settings) && !/typeof runFilter/.test(settings));
}

console.log('\nOne filled accent button per view');
{
  const badge = (/"#tt-settings \.tt-set-searchbadge\{([^}]*)\}"/.exec(settings) || [])[1] || '';
  ok('the search rests as a field, never in the accent', /background:var\(--tt-field-rest\);box-shadow:var\(--tt-field-sink\)/.test(badge) && !/--tt-accent|--tt-rb-c/.test(badge), badge);
  ok('it lifts under the pointer and with the focus', /"#tt-settings \.tt-set-searchbadge:hover\{background:var\(--tt-field-hover\)\}"/.test(settings) && /"#tt-settings \.tt-set-searchbadge:focus-within\{background:var\(--tt-field-focus\)\}"/.test(settings));
  ok('"Open" is a plain secondary button with the settings glyph', /labelled\(el\("button", "tt-btn"\), "Gear", T\("Öffnen", "Open"\)\)/.test(settings) && !/tt-btn-accent/.test(settings));
}

// Ctrl+K belongs to the command palette on every page. On the settings page the palette leads
// with this page's search, whatever was typed, and hands the query over.
console.log('\nCtrl+K reaches the settings search through the palette');
{
  const header = read('scripts/header.js');
  const grab = (name) => { const i = header.indexOf('function ' + name + '('); let d = 0; for (let k = header.indexOf('{', i); k < header.length; k++) { if (header[k] === '{') d++; else if (header[k] === '}') { d--; if (!d) return header.slice(i, k + 1); } } return ''; };
  const si = { value: '', focused: false, events: [], focus() { this.focused = true; }, dispatchEvent(e) { this.events.push(e.type); } };
  const sb = { cls: new Set(), classList: { add: (c) => sb.cls.add(c) }, querySelector: () => si };
  const row = () => { const parts = {}; return { className: '', set innerHTML(v) {}, querySelector: (s) => (parts[s] = parts[s] || { textContent: '' }), on: {}, addEventListener(t, f) { this.on[t] = f; }, parts }; };
  const list = { children: [], set innerHTML(v) { this.children = []; }, appendChild(r) { this.children.push(r); } };
  const input = { value: '' };
  const later = [];
  const doc = { querySelector: (s) => (s === '#tt-settings .tt-set-searchbadge' ? sb : null), querySelectorAll: () => [], createElement: row };
  const api = new Function('document', 'T', 'setTimeout', 'Event', 'ttToggleArrange', 'ttCmdClose', 'ttCmdMark', 'location',
    'var ttCmdInput, ttCmdList, ttCmdItems = [], ttCmdSel = 0;\n' + grab('ttCmdSources') + '\n' + grab('ttCmdRender') +
    '\nreturn function (inp, lst) { ttCmdInput = inp; ttCmdList = lst; ttCmdItems = ttCmdSources(); ttCmdRender(); };')(
    doc, (d, e) => e, (f) => later.push(f), function (t) { this.type = t; }, () => {}, () => {}, () => {}, {});
  input.value = 'webhook';
  api(input, list);
  const first = list.children[0];
  ok('a query that matches no page still shows the settings search first', !!first && first.parts['.tt-cmd-lbl'].textContent === 'Search the settings', first && first.parts['.tt-cmd-lbl'].textContent);
  ok('it names the query it will search for', first && first.parts['.tt-cmd-sub'].textContent === '“webhook”');
  if (first) first.on.click();
  ok('choosing it opens the search a tick later, past the click that chose it', later.length === 1 && !sb.cls.has('tt-open'));
  later.forEach((f) => f());
  ok('the search opens with the query, filters and takes the focus', sb.cls.has('tt-open') && si.value === 'webhook' && si.events.includes('input') && si.focused);
  const away = { querySelector: () => null, querySelectorAll: () => [], createElement: row };
  const lst2 = { children: [], set innerHTML(v) { this.children = []; }, appendChild(r) { this.children.push(r); } };
  new Function('document', 'T', 'ttToggleArrange', 'location', grab('ttCmdSources') + '\nreturn ttCmdSources;')(away, (d, e) => e, () => {}, {})().forEach((it) => lst2.appendChild(it));
  ok('on other pages the palette has no such entry', !lst2.children.some((it) => it.pinned));
}

// The cards start right below the main menu. The search has no row of its own: it opens above
// the cards and is gone again once it closes.
console.log('\nThe search takes room only while it is open');
{
  ok('no head row sits between the main menu and the cards', !/"tt-set-head"|"tt-set-hero"/.test(settings) && !/\.tt-set-head|\.tt-set-hero/.test(read('styles/docker.css')));
  ok('the search stands first in the cards\' column', /main\.appendChild\(searchBadge\);\s*\[wrapMain,/.test(settings));
  ok('a closed search is not shown', /"#tt-settings \.tt-set-searchbadge:not\(\.tt-open\)\{display:none\}"/.test(settings));
  ok('the palette and "/" still open it', /sb\.classList\.add\("tt-open"\)/.test(header) && /sb\.classList\.add\("tt-open"\); si\.focus\(\);/.test(settings));
}

// The empty state stands in for the cards, dark like them on every theme, and its two lines
// are text: both read at 4.5:1 on its own fill, whatever the theme.
console.log('\nThe empty state reads, on every theme');
{
  const { candidates, tokens, resolve, parseRules, DIR: D } = require('./cascade');
  const island = parseRules(fs.readFileSync(path.join(D, 'sheets/TowerTorch.Tokens.css'), 'utf8')).filter((r) => r.selector.replace(/\s+/g, ' ').startsWith('.tt-pop, .tt-menu'))[0];
  ok('it is a dark token island', !!island && /#tt-settings \.tt-set-empty/.test(island.selector));
  const { contrast } = require('./colour');
  const win = (light) => { const m = tokens(light); if (island && /#tt-settings \.tt-set-empty/.test(island.selector)) island.decls.forEach((d) => { if (d.prop.startsWith('--')) m[d.prop] = d.value; }); return m; };
  const val = (classes, prop, m) => { const c = candidates('settings', { tag: 'div', classes, attrs: {}, states: {}, inside: ['#tt-settings'] }, prop); return c.length ? resolve(c[c.length - 1].value, m) : ''; };
  for (const light of [false, true]) {
    const m = win(light), bg = val(['tt-set-empty'], 'background', m);
    for (const [what, cls] of [['the "nothing found" line', 'tt-set-empty-t'], ['the hint below it', 'tt-set-empty-h']]) {
      const fg = val([cls], 'color', m);
      const r = fg && bg ? contrast(fg, bg) : 0;
      ok(`${what} on a ${light ? 'light' : 'dark'} theme`, r >= 4.5, `${fg} on ${bg} = ${r.toFixed(2)}:1`);
    }
  }
  ok('no literal fill or ink is left on it', !/\.tt-set-empty\{[^}]*#[0-9a-f]{3,6}/i.test(settings) && !/\.tt-set-empty-[th]\{[^}]*#[0-9a-f]{3,6}/i.test(settings));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
