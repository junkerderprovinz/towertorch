// The Docker tab's docked action bar (GlimStone rule 3 and "Page actions"): everything but
// "Container hinzufügen" folds into one "Alle Container" menu, so the bar fits one line, "Container
// hinzufügen" is the one filled button, and every label reads in sentence case. What can quietly
// break it:
//   · Unraid's uppercase transform on input[type=button] winning over TowerTorch's rule
//   · a folded native button showing again, since Unraid's loadlist() calls .show() on every one
//   · the menu calling a native button Unraid has disabled while an action runs
//   · TowerTorch's German or English labels written over another of Unraid's language packs
//   · a second filled button in the bar, or the filled one going grey in the reactive mode
const fs = require('fs');
const path = require('path');
const { candidates, withUnraid } = require('./cascade');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const js = fs.readFileSync(path.join(DIR, 'scripts/docker.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grab(name) {
  const i = js.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}') { d--; if (!d) return js.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
const grabVar = (name) => new RegExp('var ' + name + ' = [^\\n]+;').exec(js)[0];

// A small element: enough of the DOM for foldBar.
class El {
  constructor(tag, cls) { this.tag = tag; this.className = cls || ''; this.attrs = {}; this.kids = []; this.parentElement = null; this.listeners = {}; this.value = ''; this.disabled = false; this.clicks = 0; this.textContent = ''; }
  get classList() { const self = this; return { add: (c) => { if (!self.has(c)) self.className = (self.className + ' ' + c).trim(); }, contains: (c) => self.has(c) }; }
  has(c) { return this.className.split(/\s+/).includes(c); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { this.listeners[t] = f; }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    if (c.parentElement) c.parentElement.kids.splice(c.parentElement.kids.indexOf(c), 1);
    const i = ref ? this.kids.indexOf(ref) : -1;
    if (i < 0) this.kids.push(c); else this.kids.splice(i, 0, c);
    c.parentElement = this; return c;
  }
  get firstChild() { return this.kids[0] || null; }
  get nextSibling() { const p = this.parentElement; return p ? p.kids[p.kids.indexOf(this) + 1] || null : null; }
  get previousElementSibling() { const p = this.parentElement; return p ? p.kids[p.kids.indexOf(this) - 1] || null : null; }
  click() { this.clicks++; }
  querySelector(sel) {
    let m = /^input\[type=button\]\[onclick\^="(\w+)\("\]$/.exec(sel);
    if (m) return this.kids.find((k) => k.tag === 'input' && (k.attrs.onclick || '').startsWith(m[1] + '(')) || null;
    if (/^\.[\w-]+$/.test(sel)) return this.kids.find((k) => k.has(sel.slice(1))) || null;
    throw new Error('unexpected selector ' + sel);
  }
}
function bar(lang, values, extras) {
  const b = new El('div', 'js-actions');
  for (const [fn, v] of values) { const i = new El('input'); i.attrs.type = 'button'; i.attrs.onclick = fn + '()'; i.value = v; b.appendChild(i); }
  for (const [cls, text] of extras || []) { const x = new El('span', cls); x.textContent = text; b.appendChild(x); }
  const menus = [];
  const T = { allContainers: 'Alle Container', barAdd: 'Container hinzufügen', barCheck: 'Nach Aktualisierungen suchen', barUpdateAll: 'Alle aktualisieren', barSizes: 'Containergröße', bulkStartAll: 'Alle starten', startorder: 'In Reihenfolge starten', bulkStopAll: 'Alle stoppen', bulkPauseAll: 'Alle pausieren', bulkResumeAll: 'Alle fortsetzen' };
  const env = {
    document: { documentElement: { lang } },
    window: { TTTheme: { menu: (anchor, items) => menus.push(items) }, planRuns: [], plan: {}, bulkToggles: 0 },
  };
  const fold = new Function('document', 'window', 'T', 'El',
    'var MARK = "data-tt", daemonUp = null, workingPlan = window.plan; function ttBulkModeToggle() { window.bulkToggles++; } function savePlan(go) { window.planRuns.push(go); return { then: function (f) { f(); } }; } function t(k) { return T[k]; } function el(tag, cls, txt) { var e = new El(tag, cls); if (txt) e.textContent = txt; return e; }\n' +
    grabVar('BAR_LABELS') + '\n' + grabVar('BAR_FOLD') + '\n' + grab('barNative') + '\n' + grab('ttLabelled') + '\n' + grab('foldBar') + '\nreturn foldBar;')(env.document, env.window, T, El);
  return { b, fold, menus, env };
}
const UNRAID_DE = [['addContainer', 'Container hinzufügen'], ['startAll', 'Alle starten'], ['stopAll', 'Alle stoppen'], ['pauseAll', 'Alle pausieren'], ['resumeAll', 'Alle fortsetzen'], ['checkAll', 'Nach Aktualisierungen suchen'], ['updateAll', 'Alle Aktualisieren'], ['contSizes', 'Containergröße']];

console.log('\nAlle starten follows the start plan');
{
  const plain = bar('de', UNRAID_DE);
  plain.fold(plain.b);
  plain.b.querySelector('.tt-allct').listeners.click({ preventDefault() {}, stopPropagation() {} });
  plain.menus[0][0].run();
  ok('without a plan it is Unraid\'s own start-all', plain.env.window.planRuns.length === 0 && plain.b.querySelector('input[type=button][onclick^="startAll("]').clicks === 1);
  const planned = bar('de', UNRAID_DE);
  planned.env.window.plan.db = { name: 'db' };
  planned.fold(planned.b);
  planned.b.querySelector('.tt-allct').listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('the menu offers no entry of its own for the order', planned.menus[0].every((i) => i.label !== 'In Reihenfolge starten'));
  planned.menus[0][0].run();
  ok('with a plan it runs the plan first, then Unraid\'s start-all for the rest', JSON.stringify(planned.env.window.planRuns) === '[true]' && planned.b.querySelector('input[type=button][onclick^="startAll("]').clicks === 1);
}

console.log('\nThe run-everything buttons and the rare ones fold into one menu');
{
  const { b, fold, menus } = bar('de', UNRAID_DE);
  fold(b); fold(b);
  const vis = b.kids.filter((k) => !k.has('tt-folded'));
  ok('every native but "Container hinzufügen" is folded away', b.kids.filter((k) => k.has('tt-folded')).map((k) => k.attrs.onclick).join(' ') === 'startAll() stopAll() pauseAll() resumeAll() checkAll() updateAll() contSizes()');
  ok('one menu button sits right after "Container hinzufügen", however often the pass runs', vis[1] && vis[1].has('tt-allct') && b.kids.filter((k) => k.has('tt-allct')).length === 1, vis.map((k) => k.value || k.textContent).join(' | '));
  const btn = b.querySelector('.tt-allct');
  ok('it is a keyboard button that announces a menu', btn.attrs.role === 'button' && btn.attrs.tabindex === '0' && btn.attrs['aria-haspopup'] === 'menu');
  ok('"Container hinzufügen" is the primary button', b.kids[0].has('tt-bar-primary') && b.kids.filter((k) => k.has('tt-bar-primary')).length === 1);
  ok('Unraid\'s "Alle Aktualisieren" reads in sentence case', b.querySelector('input[type=button][onclick^="updateAll("]').value === 'Alle aktualisieren');
  btn.listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('a click opens the menu with the run-everything actions, the update check and the sizes', menus.length === 1 && menus[0].map((i) => i.label).join(', ') === 'Alle starten, Alle stoppen, Alle pausieren, Alle fortsetzen, Nach Aktualisierungen suchen, Containergröße', menus[0].map((i) => i.label).join(', '));
  ok('Alle aktualisieren is not in it, the summary\'s update line carries it', menus[0].every((i) => !/aktualisieren$/.test(i.label)));
  menus[0][2].run();
  ok('an entry clicks its native button', b.querySelector('input[type=button][onclick^="pauseAll("]').clicks === 1);
  btn.listeners.keydown({ key: 'ArrowDown', preventDefault() {} });
  ok('Arrow down opens it from the keyboard', menus.length === 2);
  b.querySelector('input[type=button][onclick^="stopAll("]').disabled = true;
  btn.listeners.keydown({ key: 'Enter', preventDefault() {} });
  ok('a native Unraid has disabled stays out of the menu', menus[2].map((i) => i.label).join(', ') === 'Alle starten, Alle pausieren, Alle fortsetzen, Nach Aktualisierungen suchen, Containergröße');
  b.kids.forEach((k) => { if (k.tag === 'input') k.disabled = true; });
  fold(b);
  ok('while Unraid runs an action the menu button is disabled too', btn.attrs['aria-disabled'] === 'true');
  btn.listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('and opens nothing', menus.length === 3);
  b.kids.forEach((k) => { k.disabled = false; });
  fold(b);
  ok('it comes back with them', btn.attrs['aria-disabled'] === 'false');
}

console.log('\nWartungsplan and Mehrfachauswahl join the menu');
{
  const { b, fold, menus, env } = bar('de', UNRAID_DE, [['tt-maintbtn', 'Wartungsplan'], ['tt-bulkmode-badge', 'Mehrfachauswahl']]);
  fold(b);
  ok('both leave the bar', b.querySelector('.tt-maintbtn').has('tt-folded') && b.querySelector('.tt-bulkmode-badge').has('tt-folded'));
  const btn = b.querySelector('.tt-allct');
  btn.listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('they join the menu under their own words', menus[0].map((i) => i.label).slice(4).join(', ') === 'Nach Aktualisierungen suchen, Wartungsplan, Containergröße, Mehrfachauswahl', menus[0].map((i) => i.label).join(', '));
  menus[0][5].run();
  ok('Wartungsplan opens its window through its own button', b.querySelector('.tt-maintbtn').clicks === 1);
  menus[0][7].run();
  ok('Mehrfachauswahl switches the mode', env.window.bulkToggles === 1);
  b.querySelector('.tt-bulkmode-badge').className += ' tt-bulkmode-badge-on';
  btn.listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('while the mode is on its entry offers the way out', menus[1][7].glyph === 'ClearSelection' && menus[0][7].glyph === 'SelectAll');
  b.kids.forEach((k) => { if (k.tag === 'input') k.disabled = true; });
  fold(b);
  btn.listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('while Unraid runs an action the menu still offers the two', btn.attrs['aria-disabled'] === 'false' && menus[2] && menus[2].map((i) => i.label).join(', ') === 'Wartungsplan, Mehrfachauswahl', menus[2] && menus[2].map((i) => i.label).join(', '));
}

console.log('\nLabels');
{
  const en = bar('en-US', [['addContainer', 'Add Container'], ['startAll', 'Start All'], ['checkAll', 'Check for Updates'], ['updateAll', 'Update All'], ['contSizes', 'Container Size']]);
  // English strings come from the table, so feed the English ones in.
  const T = { barAdd: 'Add container', barCheck: 'Check for updates', barUpdateAll: 'Update all', barSizes: 'Container size' };
  const enJs = /en: \{[^\n]*\}/.exec(js)[0];
  ok('the English table has every bar label in sentence case', Object.entries(T).every(([k, v]) => enJs.includes(k + ': "' + v + '"')));
  const deJs = /de: \{ uptodate[^\n]*\}/.exec(js)[0];
  ok('the German table has the menu and its entries', ['allContainers: "Alle Container"', 'bulkPauseAll: "Alle pausieren"', 'bulkResumeAll: "Alle fortsetzen"', 'barUpdateAll: "Alle aktualisieren"'].every((p) => deJs.includes(p)));
  ok('and so has the English one', ['allContainers: "All containers"', 'bulkPauseAll: "Pause all"', 'bulkResumeAll: "Resume all"'].every((p) => enJs.includes(p)));
  const fr = bar('fr', [['addContainer', 'Ajouter un conteneur'], ['startAll', 'Tout démarrer'], ['contSizes', 'Taille des conteneurs']]);
  fr.fold(fr.b);
  ok('another of Unraid\'s language packs keeps its own labels', fr.b.kids[0].value === 'Ajouter un conteneur' && fr.b.querySelector('input[type=button][onclick^="contSizes("]').value === 'Taille des conteneurs');
  fr.b.querySelector('.tt-allct').listeners.click({ preventDefault() {}, stopPropagation() {} });
  ok('and so do the menu entries', fr.menus[0][0].label === 'Tout démarrer');
  ok('the view selector reads in sentence case', /LANG === "de" \? "Einfach" : "Basic"\]/.test(js) && /LANG === "de" \? "Erweitert" : "Advanced"\]/.test(js) && !/EINFACH|BASIC VIEW/.test(js));
  ok('relocateTopBar folds the bar on every pass while theming is on', /if \(themed\) \{ foldBar\(jsa\); ensureBarToggle\(top \|\| jsa\); \}/.test(js));
}

console.log('\nThe sheet');
{
  const html = ['tt-docker-on', 'tt-popups-on', 'tt-header-on'];
  const reactive = html.concat(['tt-shares-rbneutral']);
  const win = (el, prop) => { const c = candidates(withUnraid('docker'), el, prop); return c[c.length - 1]; };
  // The bar sits outside CA's install panel, the user list and TowerTorch's windows, whose button rules the
  // helper cannot rule out by itself.
  const away = ['.multi_installDiv', '#displaybox', '.tt-pop', '.tt-win', '#tt-settings'];
  const input = (cls, h, states) => ({ tag: 'input', classes: cls, attrs: { type: 'button' }, states: states || {}, html: h, inside: ['.js-actions'], outside: away });
  const span = (cls, h, states) => ({ tag: 'span', classes: cls, attrs: { role: 'button', tabindex: '0' }, states: states || {}, html: h, inside: ['.js-actions'], outside: away });
  for (const [n, e] of [['a native button', input([], html)], ['the menu button', span(['tt-allct'], html)], ['the multi-select badge', span(['tt-bulkmode-badge'], html)]]) {
    const tt = win(e, 'text-transform');
    ok(n + ' keeps its sentence case against Unraid\'s uppercase', !!tt && tt.value === 'none' && tt.important, tt && tt.selector);
    const ls = win(e, 'letter-spacing');
    ok(n + ' drops the tracking', !!ls && ls.value === 'normal');
  }
  const CHAIN = 'var(--tt-rb-c, var(--tt-rbaccent, var(--tt-accent, #FCC419)))';
  const bg = (e) => { const c = candidates(withUnraid('docker'), e, 'background').concat(candidates(withUnraid('docker'), e, 'background-color')); c.sort((a, b) => (a.important - b.important) || (a.spec[0] - b.spec[0]) || (a.spec[1] - b.spec[1]) || (a.spec[2] - b.spec[2]) || (a.order - b.order)); return c[c.length - 1]; };
  ok('"Container hinzufügen" is filled with the colour chain', bg(input(['tt-bar-primary'], html)).value === CHAIN);
  ok('and stays filled in the reactive mode', bg(input(['tt-bar-primary'], reactive)).value === CHAIN, bg(input(['tt-bar-primary'], reactive)).selector);
  ok('every other button rests grey', /^var\(--tt-surface-3/.test(bg(input([], html)).value) && /^var\(--tt-surface-3/.test(bg(span(['tt-allct'], html)).value));
  ok('and takes the mode colour under the pointer', bg(input([], html, { hover: true })).value === CHAIN && bg(span(['tt-allct'], html, { hover: true })).value === CHAIN);
  const d = win(input(['tt-folded'], html), 'display');
  ok('a folded native stays hidden whatever Unraid\'s .show() writes inline', !!d && d.value === 'none' && d.important);
  // On the page the bar sits in #displaybox, where Tokens.css shows the update buttons of every list.
  const dc = win({ tag: 'input', classes: ['tt-folded'], attrs: { type: 'button', value: 'Nach Aktualisierungen suchen' }, states: {}, html: html.concat(['tt-page-on']), inside: ['.js-actions'], outside: away.filter((x) => x !== '#displaybox') }, 'display');
  ok('so does the folded update check, which the rule for the page\'s update buttons would show', !!dc && dc.value === 'none' && dc.important, dc && dc.selector);
  const dm = win(span(['tt-maintbtn', 'tt-folded'], html), 'display');
  ok('so does the folded Wartungsplan', !!dm && dm.value === 'none' && dm.important);
  const db = win(span(['tt-bulkmode-badge', 'tt-folded', 'tt-bulkmode-badge-on'], html), 'display');
  ok('Mehrfachauswahl shows in the bar while it is on, so it can be switched off there', !!db && db.value !== 'none' && db.important, db && db.selector);
}

console.log('\nThe bar that appears once rows are picked');
{
  const tokens = fs.readFileSync(path.join(DIR, 'sheets/TowerTorch.Tokens.css'), 'utf8');
  const island = /^\.tt-pop, \.tt-menu, \.tt-win, \.tt-rowmenu[^{]*\{/m.exec(tokens);
  ok('it floats as a dark window on every theme, so its count stays readable on white', !!island && /\.tt-bulkbar\b/.test(island[0]), island && island[0]);
  const win = (el, prop) => { const c = candidates(withUnraid('docker'), el, prop); return c[c.length - 1]; };
  const bar = { tag: 'div', classes: ['tt-bulkbar'], html: ['tt-docker-on', 'Theme--white'] };
  ok('its ground is the window surface', /^var\(--tt-surface-window/.test((win(bar, 'background') || {}).value || ''), (win(bar, 'background') || {}).value);
  const btn = (cls, states) => ({ tag: 'span', classes: ['tt-b', 'tt-bulkbtn'].concat(cls), attrs: { role: 'button', tabindex: '0' }, states: states || {}, inside: ['.tt-bulkbar'], html: ['tt-docker-on'] });
  for (const [n, e] of [['Starten', btn([])], ['Entfernen', btn(['tt-bulkbtn-del'])]]) {
    ok(n + ' reads in sentence case like the action bar', (win(e, 'text-transform') || {}).value === 'none' && (win(e, 'letter-spacing') || {}).value === 'normal');
    ok(n + ' rests grey', /^var\(--tt-surface-3/.test((win(e, 'background') || {}).value || ''), (win(e, 'background') || {}).value);
    const hb = (win(btn(e.classes.slice(2), { hover: true }), 'background') || {}).value || '';
    ok(n + ' takes its own palette slot or the accent under the pointer, never the area\'s rainbow accent', hb === 'var(--tt-rb-c, var(--tt-accent, #FCC419)) !important' || hb === 'var(--tt-rb-c, var(--tt-accent, #FCC419))', hb);
  }
  const sync = grab('ttBulkBarSync');
  ok('Entfernen is marked as the delete, so the palette passes its red on', /"tt-b tt-bulkbtn tt-bulkbtn-del"/.test(sync));
  ok('the slots are stamped each time the bar shows, through the delete-aware palette', /colorBulkButtons\(ttBulkBarEl\)/.test(sync) && /deleteSlot/.test(grab('colorBulkButtons')));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
