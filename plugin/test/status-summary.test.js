// The bar at the foot of the Docker, Plugins and VMs tabs starts with GlimStone's StatusSummary: one
// sentence on how things stand beside its mark, and beside it only the counts that want something,
// each with the button that takes care of it. With nothing waiting one calm line is left. What can
// quietly break it:
//   · a count of zero drawn anyway, or a warning rounded up to all good
//   · a button that runs something other than Unraid's own update-all, or runs while it is greyed
//   · the pages drawing the summary differently, since each script carries its own copy
//   · a summary that stays when the area is off, or words that lose 4.5:1 on a light theme
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve } = require('./cascade');
const { contrast } = require('./colour');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grab(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced function: ' + name);
}
const docker = read('scripts/docker.js'), plugins = read('scripts/plugins.js'), vms = read('scripts/vms.js');
const views = (lang) => new Function('LANG', grab(docker, 'summaryView') + '\n' + grab(plugins, 'plugSummaryView') + '\n' + grab(vms, 'vmSummaryView') + '\nreturn { docker: summaryView, plugins: plugSummaryView, vms: vmSummaryView };')(lang);
const DE = views('de'), EN = views('en');

const ct = (name, state, more) => Object.assign({ name, state, unhealthy: false, update: false, autostart: false }, more);
const keys = (v) => v.needs.map((n) => n.key + ':' + n.count).join(' ');

console.log('\nDocker: the sentence');
{
  const all = [ct('a', 'running'), ct('b', 'running')];
  ok('all running', DE.docker(all, true).title === 'Alle 2 Container laufen.' && EN.docker(all, true).title === 'All 2 containers are running.');
  const some = all.concat([ct('c', 'exited'), ct('d', 'paused')]);
  ok('some running', DE.docker(some, true).title === '2 von 4 Containern laufen.' && EN.docker(some, true).title === '2 of 4 containers are running.');
  ok('one of many', DE.docker([ct('a', 'running'), ct('b', 'exited')], true).title === '1 von 2 Containern läuft.' && EN.docker([ct('a', 'running'), ct('b', 'exited')], true).title === '1 of 2 containers is running.');
  ok('none running', DE.docker([ct('a', 'exited'), ct('b', 'exited')], true).title === 'Keiner der 2 Container läuft.' && EN.docker([ct('a', 'exited'), ct('b', 'exited')], true).title === 'None of the 2 containers is running.');
  ok('a single container', DE.docker([ct('a', 'running')], true).title === 'Der Container läuft.' && EN.docker([ct('a', 'exited')], true).title === 'The container is not running.');
  ok('no containers, no summary', DE.docker([], true) === null);
}

console.log('\nDocker: only what wants something');
{
  const calm = DE.docker([ct('a', 'running'), ct('b', 'exited')], true);
  ok('a container stopped by choice is no need, the line stays calm', calm.tone === 'ok' && calm.needs.length === 0);
  const v = DE.docker([
    ct('a', 'running', { update: true }), ct('b', 'running', { update: true }), ct('c', 'exited', { autostart: true }),
    ct('d', 'running', { unhealthy: true }), ct('e', 'paused', { autostart: true }), ct('f', 'exited'),
  ], true);
  ok('unhealthy first, then stopped with autostart, then updates', keys(v) === 'restart:1 start:1 update:2', keys(v));
  ok('an unhealthy one makes the summary a failure', v.tone === 'fail' && v.needs[0].tone === 'fail');
  ok('the others wait', v.needs[1].tone === 'warn' && v.needs[2].tone === 'warn');
  ok('each says what is counted', v.needs.map((n) => n.label).join(' | ') === 'Container meldet unhealthy | Container mit Autostart ist gestoppt | Updates bereit', v.needs.map((n) => n.label).join(' | '));
  ok('and has its button', v.needs.map((n) => n.action + '/' + n.glyph).join(' | ') === 'Neu starten/Retry | Starten/Play | Alle aktualisieren/Sync');
  ok('restart and start name the containers they act on', v.needs[0].names.join() === 'd' && v.needs[1].names.join() === 'c');
  const w = DE.docker([ct('a', 'running', { update: true })], true);
  ok('a waiting update turns all good into a warning', w.tone === 'warn');
  ok('with Unraid\'s update-all not there, its button is greyed', DE.docker([ct('a', 'running', { update: true })], false).needs[0].disabled === true && !w.needs[0].disabled);
  const en = EN.docker([ct('a', 'exited', { autostart: true }), ct('b', 'exited', { autostart: true }), ct('c', 'running', { unhealthy: true, update: true })], true);
  ok('English words, plural and singular', en.needs.map((n) => n.label).join(' | ') === 'container reports unhealthy | containers set to autostart are stopped | update ready', en.needs.map((n) => n.label).join(' | '));
  ok('English buttons', en.needs.map((n) => n.action).join(' | ') === 'Restart | Start | Update all');
  ok('each has a short form for a bar that runs out of room', v.needs.map((n) => n.short).join(' | ') === 'unhealthy | Autostart gestoppt | Updates' && w.needs[0].short === 'Update', v.needs.map((n) => n.short).join(' | '));
  ok('in English too', en.needs.map((n) => n.short).join(' | ') === 'unhealthy | autostart stopped | update', en.needs.map((n) => n.short).join(' | '));
}

console.log('\nDocker: what it counts');
{
  const tr = (name, update) => ({ name, querySelector: (sel) => (sel === 'td.updatecolumn > a.exec' && update ? {} : null) });
  const rows = [tr('Web', true), tr('db', false)];
  const engine = [{ name: 'web', state: 'running' }, { name: 'db', state: 'exited', health: 'unhealthy' }, { name: 'stored', state: 'exited' }];
  const fn = new Function('document', 'containers', 'norm', 'rowName', 'nativeAutostart', 'showUnhealthy', 'updateReady', grab(docker, 'summaryRows') + '\nreturn summaryRows;')(
    { querySelectorAll: () => rows }, engine, (v) => v.toLowerCase(), (t) => t.name, (n) => (n === 'db' ? { checked: true } : null),
    (c) => c.health === 'unhealthy', (n, t) => !!t.querySelector('td.updatecolumn > a.exec'));
  const r = fn();
  ok('every container the engine knows, one a folder keeps out of the list too', r.map((x) => x.name).join() === 'web,db,stored');
  ok('the update comes from Unraid\'s row, the autostart from its switch, the health from the engine', r[0].update && !r[1].update && r[1].autostart && r[1].unhealthy && !r[2].update && !r[2].autostart);
}

const pl = (status) => ({ update: status === 'update', current: status === 'current' });
console.log('\nPlugins');
{
  const cur = [pl('current'), pl('current'), pl('current')];
  ok('all up to date, one calm line', DE.plugins(cur, true).title === 'Alle 3 Plugins sind aktuell.' && DE.plugins(cur, true).needs.length === 0 && DE.plugins(cur, true).tone === 'ok');
  ok('in English', EN.plugins(cur, true).title === 'All 3 plugins are up to date.');
  const up = [pl('update'), pl('update'), pl('current')];
  const v = DE.plugins(up, true);
  ok('updates waiting', v.title === 'Für 2 von 3 Plugins gibt es ein Update.' && EN.plugins(up, true).title === '2 of 3 plugins have an update.', v.title);
  ok('one need with Unraid\'s update all', keys(v) === 'update:2' && v.needs[0].action === 'Alle aktualisieren' && v.tone === 'warn');
  ok('greyed without the native button', DE.plugins(up, false).needs[0].disabled === true);
  const open = [pl('current'), pl(''), pl('')];
  ok('plugins Unraid has not checked are left out of "aktuell" but want nothing', DE.plugins(open, true).title === '1 von 3 Plugins ist aktuell.' && DE.plugins(open, true).needs.length === 0, DE.plugins(open, true).title);
  ok('none checked yet', DE.plugins([pl(''), pl('')], true).title === 'Noch ist keins der 2 Plugins geprüft.' && EN.plugins([pl(''), pl('')], true).title === 'None of the 2 plugins has been checked yet.');
  ok('a single plugin', DE.plugins([pl('update')], true).title === 'Für das Plugin gibt es ein Update.' && EN.plugins([pl('current')], true).title === 'The plugin is up to date.');
  ok('no plugins, no summary', DE.plugins([], true) === null);
}

// The VMs come as Unraid's own kvm list: an id and libvirt's state for each.
const vmOf = (state) => ({ id: state, state });
console.log('\nVMs');
{
  const all = [vmOf('running'), vmOf('running'), vmOf('running')];
  ok('all running', DE.vms(all).title === 'Alle 3 VMs laufen.' && EN.vms(all).title === 'All 3 VMs are running.', DE.vms(all).title);
  const two = [vmOf('running'), vmOf('running'), vmOf('shutoff')];
  ok('some running', DE.vms(two).title === '2 von 3 VMs laufen.' && EN.vms(two).title === '2 of 3 VMs are running.', EN.vms(two).title);
  const one = [vmOf('running'), vmOf('shutoff'), vmOf('paused')];
  ok('one of many, a paused one is not running', DE.vms(one).title === '1 von 3 VMs läuft.' && EN.vms(one).title === '1 of 3 VMs is running.', DE.vms(one).title);
  const none = [vmOf('shutoff'), vmOf('pmsuspended')];
  ok('none running', DE.vms(none).title === 'Keine der 2 VMs läuft.' && EN.vms(none).title === 'None of the 2 VMs is running.', DE.vms(none).title);
  ok('a single VM', DE.vms([vmOf('running')]).title === 'Die VM läuft.' && DE.vms([vmOf('shutoff')]).title === 'Die VM läuft nicht.'
    && EN.vms([vmOf('running')]).title === 'The VM is running.' && EN.vms([vmOf('shutoff')]).title === 'The VM is not running.');
  ok('no VMs, no summary', DE.vms([]) === null);
  ok('a narrow window counts the running ones', DE.vms(one).short === '1/3 laufen' && EN.vms(one).short === '1/3 running' && DE.vms([vmOf('running')]).short === '1/1 laufen');
  ok('a VM stopped by choice wants nothing, the line stays calm', [all, two, none].every((l) => DE.vms(l).tone === 'ok' && DE.vms(l).needs.length === 0));
}

console.log('\nThe drawing');
{
  ok('docker.js, plugins.js and vms.js draw it with one and the same function', grab(docker, 'summaryBox') === grab(plugins, 'summaryBox') && grab(docker, 'summaryBox') === grab(vms, 'summaryBox'));
  class N {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.kids = []; this.attrs = {}; this.handlers = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    appendChild(c) { this.kids.push(c); c.parentNode = this; return c; }
    addEventListener(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); }
    click() { if (this.disabled) return; for (let n = this; n; n = n.parentNode) (n.handlers.click || []).forEach((f) => f({ target: this })); }
    find(cls) { if ((' ' + this.className + ' ').includes(' ' + cls + ' ')) return this; for (const k of this.kids) { const r = k.find(cls); if (r) return r; } return null; }
  }
  const window = { TTTheme: { glyph: (n) => '<svg>' + n + '</svg>', labelled: (b, n, t) => { b.innerHTML = n; b.textContent = t; } } };
  const build = new Function('document', 'window', 'function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }\n' + grab(docker, 'summaryBox') + '\nreturn summaryBox;')({ createElement: (t) => new N(t) }, window);
  const ran = [];
  const calmBox = build(DE.docker([ct('a', 'running')], true), (n) => ran.push(n.key));
  ok('nothing waiting: the sentence and its mark alone', calmBox.getAttribute('data-tone') === 'ok' && !calmBox.find('tt-sum-needs') && calmBox.find('tt-sum-long').textContent === 'Der Container läuft.' && calmBox.find('tt-sum-short').textContent === '1/1 laufen');
  ok('the mark is the check, hidden from a screen reader', calmBox.find('tt-sum-mark').innerHTML === '<svg>Check</svg>' && calmBox.find('tt-sum-mark').getAttribute('aria-hidden') === 'true');
  const box = build(DE.docker([ct('a', 'running', { unhealthy: true }), ct('b', 'running', { update: true })], false), (n) => ran.push(n.key));
  ok('a failure wears the failure\'s mark', box.getAttribute('data-tone') === 'fail' && box.find('tt-sum-mark').innerHTML === '<svg>Close</svg>');
  const rows = box.find('tt-sum-needs').kids;
  ok('one row per need, in a list', box.find('tt-sum-needs').tagName === 'UL' && rows.length === 2 && rows.every((r) => r.tagName === 'LI'));
  ok('each row: the count in its tone, the words, the button', rows[0].kids[0].textContent === '1' && rows[0].kids[0].getAttribute('data-tone') === 'fail' && rows[0].kids[1].find('tt-sum-long').textContent === 'Container meldet unhealthy' && rows[0].kids[2].tagName === 'BUTTON' && rows[0].kids[2].textContent === 'Neu starten');
  ok('the words carry their short form beside them', rows[0].kids[1].find('tt-sum-short').textContent === 'unhealthy' && rows[1].kids[1].find('tt-sum-short').textContent === 'Update');
  const plain = build({ tone: 'warn', title: 'x', needs: [{ key: 'k', count: 1, tone: 'warn', label: 'Wort', action: 'A', glyph: 'G' }] }, () => {}).find('tt-sum-label');
  ok('words without a short form stay as they are', plain.textContent === 'Wort' && plain.kids.length === 0);
  ok('the button is a real button', rows[0].kids[2].type === 'button' && /\btt-btn\b/.test(rows[0].kids[2].className));
  rows[0].kids[2].click();
  ok('a press on the button runs its action once', ran.join() === 'restart', ran.join());
  rows[0].click();
  ok('the whole row leads there too', ran.join() === 'restart,restart');
  ran.length = 0;
  rows[1].kids[2].click(); rows[1].click();
  ok('a greyed button and its row run nothing', ran.length === 0 && rows[1].kids[2].disabled === true);
  ok('a warning wears the warning\'s mark', build(DE.docker([ct('a', 'running', { update: true })], true), () => {}).find('tt-sum-mark').innerHTML === '<svg>Warning</svg>');
}

console.log('\nIn the bar');
{
  ok('plugins.js and vms.js share the bar helper word for word, docker.js has no use for it', grab(plugins, 'barView') === grab(vms, 'barView') && !/function barView/.test(docker) && !/function barCount/.test(docker + plugins + vms));
  const bar = new Function(grab(plugins, 'barView') + '\nreturn barView;')();
  const pv = DE.plugins([pl('update'), pl('update'), pl('current')], true);
  const b = bar(pv);
  ok('in the Plugins bar the update keeps its count and words, and leaves its button to the bar', keys(b) === 'update:2' && b.needs[0].bare === true);
  ok('and keeps its sentence, its short form and its tone', b.title === pv.title && b.short === pv.short && b.tone === pv.tone);
  const v = DE.docker([ct('a', 'running', { unhealthy: true }), ct('b', 'running', { update: true }), ct('c', 'exited', { autostart: true })], true);
  ok('Docker: the short form counts the running ones', DE.docker([ct('a', 'running'), ct('b', 'exited')], true).short === '1/2 laufen' && EN.docker([ct('a', 'running'), ct('b', 'exited')], true).short === '1/2 running');
  const up = [pl('update'), pl('current'), pl('current')];
  ok('Plugins: the short form counts the updates', DE.plugins(up, true).short === '1/3 mit Update' && EN.plugins(up, true).short === '1/3 with an update');
  ok('or says all is current', DE.plugins([pl('current')], true).short === 'Alle aktuell' && DE.plugins([pl('current'), pl('')], true).short === '1/2 aktuell');
  class N {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.kids = []; this.attrs = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; }
    setAttribute(k, x) { this.attrs[k] = String(x); }
    appendChild(c) { this.kids.push(c); return c; }
    addEventListener() {}
    find(cls) { if ((' ' + this.className + ' ').includes(' ' + cls + ' ')) return this; for (const k of this.kids) { const r = k.find(cls); if (r) return r; } return null; }
  }
  const draw = new Function('document', 'window', 'function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }\n' + grab(docker, 'summaryBox') + '\nreturn summaryBox;')({ createElement: (t) => new N(t) }, { TTTheme: {} });
  const rows = draw(v, () => {}).find('tt-sum-needs').kids;
  ok('in the Docker bar the update line brings its own Alle aktualisieren', rows[2].kids.length === 3 && rows[2].kids[2].tagName === 'BUTTON' && rows[2].kids[2].textContent === 'Alle aktualisieren' && rows.every((r) => r.kids.length === 3));
  const prow = draw(b, () => {}).find('tt-sum-needs').kids[0];
  ok('in the Plugins bar the update shows its count and its words alone', prow.kids.length === 2 && prow.kids[0].textContent === '2' && prow.kids[1].textContent === 'Updates bereit');
  const css = read('styles/docker.css') + read('sheets/TowerTorch.Plugins.css');
  ok('in the bar it leads and the buttons stand at its far end', /:is\(div\.js-actions, #tt-plugbtns\) > \.tt-sum \{[^}]*margin: 0 auto 0 0;/.test(css));
  ok('a narrow window shows the Plugins bar\'s short form', /@media \(max-width: 1279px\)[^@]*#tt-plugbtns \.tt-sum-title:has\(\.tt-sum-short\) \.tt-sum-long \{ display: none; }/.test(css));
  const media = (/@media \(max-width: 1279px\) \{([\s\S]*?)\n\}/.exec(read('styles/docker.css')) || [])[1] || '';
  ok('the Docker bar is left out of that width', !!media && media.split('\n').filter((l) => /tt-sum/.test(l)).every((l) => /#tt-plugbtns/.test(l)), media.trim());
  ok('the Docker bar takes the short words, in the sentence and in the lines, once it is marked tight', /\.tt-sum\.tt-sum-tight \.tt-sum-long \{ display: none; }/.test(css) && /\.tt-sum\.tt-sum-tight \.tt-sum-short \{ display: inline; }/.test(css));
  ok('the Plugins bar docks at the page foot from 768px, like the Docker bar', /@media \(min-width: 768px\)[^@]*#tt-plugbtns\.tt-dock \{[^}]*position: fixed !important;[^}]*bottom: var\(--tt-footer-h, 0px\);/.test(css));
  const plugDock = (/#tt-plugbtns\.tt-dock \{([^}]*)\}/.exec(read('sheets/TowerTorch.Plugins.css')) || [])[1] || '';
  ok('between the page content\'s edges, so a sidebar theme\'s menu covers none of it', /left: var\(--tt-dock-l, 0px\);/.test(plugDock) && /right: var\(--tt-dock-r, 0px\);/.test(plugDock), plugDock.trim());
  ok('its start and end as far in as the Docker bar\'s', /padding: 8px 16px;/.test(plugDock));
  // A bar of four parts laid out in rows at its width: the sentence, one line, two buttons.
  const layout = (box, w) => {
    const tight = box.classList.contains('tt-sum-tight');
    const widths = [tight ? 120 : 300, tight ? 100 : 200, 150, 150];
    let x = 0, row = 0;
    return widths.map((wd) => { if (x && x + wd > w) { row++; x = 0; } x += wd; return { width: wd, top: row * 40, bottom: row * 40 + 32 }; });
  };
  const fake = () => {
    const cls = new Set(), reads = { n: 0 };
    const box = { dataset: {}, classList: { add: (c) => cls.add(c), remove: (c) => { reads.n++; cls.delete(c); }, contains: (c) => cls.has(c) } };
    const part = (i) => ({ getBoundingClientRect: () => layout(box, jsa.clientWidth)[i] });
    const parts = [part(0), part(1), part(2), part(3)];
    box.querySelectorAll = (sel) => (sel === '.tt-sum-line, .tt-sum-need' ? parts.slice(0, 2) : []);
    const jsa = { clientWidth: 1000, children: [box, parts[2], parts[3]], querySelector: (sel) => (sel === '#tt-docker-sum' ? box : null), querySelectorAll: () => [] };
    return { jsa, box, reads };
  };
  const doc = { fonts: { status: 'loaded' } };
  const fit = new Function('ttBulkModeOn', 'document', grab(docker, 'barWraps') + '\n' + grab(docker, 'fitSummary') + '\nreturn fitSummary;')(false, doc);
  const f = fake();
  fit(f.jsa);
  ok('with room for one line the summary keeps its long words', !f.box.classList.contains('tt-sum-tight'));
  f.jsa.clientWidth = 600; fit(f.jsa);
  ok('when the long words would push a button onto a second line it takes the short ones', f.box.classList.contains('tt-sum-tight'));
  f.jsa.clientWidth = 1000; fit(f.jsa);
  ok('and gives them back once the window is wide again', !f.box.classList.contains('tt-sum-tight'));
  f.jsa.clientWidth = 400; fit(f.jsa);
  ok('where even the short words wrap it keeps them, the shorter of the two', f.box.classList.contains('tt-sum-tight'));
  const before = f.reads.n; fit(f.jsa);
  ok('at the same width it tries nothing again', f.reads.n === before);
  // labels.js gives Unraid's buttons their glyphs after the first pass, which makes them wider.
  const k = fake(), btn = k.jsa.children[2], plainRect = btn.getBoundingClientRect, grown = { on: false };
  btn.getBoundingClientRect = () => (grown.on ? { width: 190, top: 40, bottom: 72 } : plainRect());
  fit(k.jsa);
  grown.on = true; fit(k.jsa);
  ok('a button that grows at the same width makes it measure again', k.box.classList.contains('tt-sum-tight'));
  // Unraid's buttons stand unfolded until the fold's first pass, and the summary can be drawn before it.
  const g = fake(), extra = { width: 400, folded: false };
  g.jsa.children.push({ getBoundingClientRect: () => ({ width: extra.folded ? 0 : extra.width, top: 40, bottom: 72 }) });
  g.jsa.querySelectorAll = (sel) => (sel === '.tt-folded' && extra.folded ? [g.jsa.children[3]] : []);
  fit(g.jsa);
  ok('a bar not folded yet makes it short', g.box.classList.contains('tt-sum-tight'));
  extra.folded = true; fit(g.jsa);
  ok('and once the fold has run at the same width it measures again', !g.box.classList.contains('tt-sum-tight'));
  // The page's typeface can arrive after the first pass, and the stand-in it replaces runs wider.
  const h = fake(), part = h.jsa.children[1], rect = part.getBoundingClientRect;
  part.getBoundingClientRect = () => (doc.fonts.status === 'loading' ? { width: 150, top: 40, bottom: 72 } : rect());
  doc.fonts.status = 'loading'; fit(h.jsa);
  ok('words set in the stand-in font that wrap make it short', h.box.classList.contains('tt-sum-tight'));
  doc.fonts.status = 'loaded'; fit(h.jsa);
  ok('once the font is in at the same width it measures again', !h.box.classList.contains('tt-sum-tight'));
  ok('and a font that finishes loading brings the dock round again', /document\.fonts\.addEventListener\("loadingdone", function \(\) \{ try \{ syncFooterDock\(\); \} catch \(e\) \{\} \}\)/.test(grab(docker, 'syncFooterDock')));
  ok('the dock fits it before it measures the bar\'s height', /fitSummary\(bar\)[\s\S]*getBoundingClientRect\(\)\.height/.test(grab(docker, 'syncFooterDock')));
  ok('a bar that changes its height by itself, as when a button grows after the last pass, brings the dock round again', /new ResizeObserver\(function \(\) \{ try \{ syncFooterDock\(\); \} catch \(e\) \{\} \}\)/.test(grab(docker, 'syncFooterDock')) && /\.observe\(bar\)/.test(grab(docker, 'syncFooterDock')));
  ok('a summary drawn anew is fitted at once', /fitSummary\(jsa\)/.test(grab(docker, 'syncSummary')));
  ok('plugins.js measures those edges on every pass of the pin loop', /if \(!strip\) dockMeasure\(host\)/.test(grab(plugins, 'plugPinTick')) && /--tt-dock-l/.test(grab(plugins, 'dockMeasure')));
}

console.log('\nWhere it stands and what it runs');
{
  const sync = grab(docker, 'syncSummary');
  ok('Docker: it leads the action bar at the page foot', /jsa\.insertBefore\(box, jsa\.firstChild\)/.test(sync) && /summaryBox\(view, runNeed\)/.test(sync));
  ok('Docker: the update in the bar is the bar\'s own update-all', !/barCount/.test(sync) && /runNeed/.test(sync));
  ok('Docker: it goes with the area or the engine', /if \(dead \|\| !themingOn\(\)/.test(sync) && /"#tt-docker-sum"|tt-docker-sum/.test(grab(docker, 'teardown')));
  ok('Docker: it is drawn again only when something changed', /dataset\.ttSig === sig\) return/.test(sync));
  ok('Docker: every load and every redraw of the rows updates it', /syncSummary\(\)/.test(grab(docker, 'syncStateBadges')) && /syncSummary\(\)/.test(grab(docker, 'injectAllRowBadges')) && /syncSummary\(\)/.test(grab(docker, 'applyMode')));
  const run = grab(docker, 'runNeed');
  ok('Docker: Alle aktualisieren clicks Unraid\'s own update-all', /barNative\(jsa, "updateAll"\)/.test(run) && /\.click\(\)/.test(run));
  ok('Docker: Starten and Neu starten go through the bulk action', /runBulkAction\(need\.names, need\.key\)/.test(run));
  const psync = grab(plugins, 'plugSyncSummary');
  ok('Plugins: it leads the bar with Unraid\'s check and update-all', /host\.insertBefore\(box, host\.firstChild\)/.test(psync) && /summaryBox\(barView\(view\)/.test(psync) && /#updateall input/.test(psync));
  ok('Plugins: Alle aktualisieren clicks Unraid\'s own update all', /#updateall input/.test(psync));
  ok('Plugins: paint draws it', /plugSyncSummary\(\)/.test(grab(plugins, 'paint')));
}

console.log('\nThe sheet');
{
  const css = read('styles/docker.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = (css.match(/[^{}]+(?=\{)/g) || []).flatMap((s) => s.split(/,(?![^(]*\))/)).map((s) => s.trim()).filter((s) => /tt-sum/.test(s));
  ok('every rule waits for the Docker or the Plugins area', sels.length > 8 && sels.every((s) => /^:where\(html\.tt-docker-on, html\.tt-on-plugins\)|^html\[data-tt-layout="flat"\]:where\(\.tt-docker-on, \.tt-on-plugins\)|^@media/.test(s) || /:where\(html\.tt-docker-on, html\.tt-on-plugins\)/.test(s)), sels.filter((s) => !/:where\(html\.tt-docker-on, html\.tt-on-plugins\)/.test(s)).join(' | '));
  const html = ['tt-docker-on'];
  for (const [theme, light] of [['dark', false], ['light', true]]) {
    const map = tokens(light), page = resolve('var(--tt-surface-base)', map);
    for (const [tone, state] of [['ok', 'ok'], ['warn', 'warn'], ['fail', 'err']]) {
      const sel = candidates('docker', { tag: 'span', classes: ['tt-sum-mark'], attrs: {}, states: {}, html }, 'background').filter((c) => c.selector.includes(`[data-tone="${tone}"]`)).pop();
      const ink = candidates('docker', { tag: 'span', classes: ['tt-sum-mark'], attrs: {}, states: {}, html }, 'color').filter((c) => c.selector.includes(`[data-tone="${tone}"]`)).pop();
      const r = sel && ink ? contrast(resolve(ink.value, map), resolve(sel.value, map), page) : 0;
      ok(`${theme}: the ${tone} mark is the ${state} wash under its ink, at 3:1`, !!sel && sel.value === `var(--tt-${state}-wash)` && ink.value === `var(--tt-${state}-ink)` && r >= 3, (sel && sel.value) + ' ' + r.toFixed(2));
    }
    for (const [tone, state] of [['warn', 'warn'], ['fail', 'err']]) {
      const c = (prop) => candidates('docker', { tag: 'span', classes: ['tt-sum-count'], attrs: { 'data-tone': tone }, states: {}, html }, prop).pop();
      const bg = c('background'), fg = c('color');
      const r = bg && fg ? contrast(resolve(fg.value, map), resolve(bg.value, map), page) : 0;
      ok(`${theme}: a ${tone} count reads at 4.5:1 on the page`, r >= 4.5, (bg && bg.value) + ' / ' + (fg && fg.value) + ' = ' + r.toFixed(2));
    }
    const title = candidates('docker', { tag: 'p', classes: ['tt-sum-title'], attrs: {}, states: {}, html }, 'color').pop();
    ok(`${theme}: the sentence is in the text colour`, !!title && title.value === 'var(--tt-text)');
  }
  const needs = (prop, flat) => candidates('docker', { tag: 'ul', classes: ['tt-sum-needs'], attrs: {}, states: {}, html, htmlAttrs: flat ? { 'data-tt-layout': 'flat' } : {} }, prop).pop();
  const box = (prop) => candidates('docker', { tag: 'div', classes: ['tt-sum'], attrs: {}, states: {}, html }, prop).pop();
  ok('the sentence and what wants something share one line, wrapping only where it runs out of room', box('flex-direction').value === 'row' && box('flex-wrap').value === 'wrap' && box('align-items').value === 'center', box('flex-direction').value);
  ok('the needs follow the sentence in a row of their own items', needs('display').value === 'flex' && needs('flex-wrap').value === 'wrap');
  ok('on no card, with cards or without', needs('background').value === 'transparent' && needs('box-shadow').value === 'none' && needs('background', true).value === 'transparent');
  ok('they stand at the line\'s far end, where the buttons of the bars below stand', needs('margin-inline-start').value === 'auto');
  const size = (cls, prop) => candidates('docker', { tag: 'span', classes: [cls], attrs: {}, states: {}, html }, prop).pop().value;
  ok('the mark and a count are the same size', size('tt-sum-mark', 'height') === size('tt-sum-count', 'height') && size('tt-sum-mark', 'width') === size('tt-sum-count', 'min-width'),
    [size('tt-sum-mark', 'width'), size('tt-sum-mark', 'height'), size('tt-sum-count', 'min-width'), size('tt-sum-count', 'height')].join(' '));
  const hov = candidates('docker', { tag: 'li', classes: ['tt-sum-need'], attrs: {}, states: { hover: true }, html }, 'background').pop();
  ok('a need lights up under the pointer like a row', !!hov && hov.value === 'var(--tt-hover)', hov && hov.value);
  const btn = (prop) => candidates('docker', { tag: 'button', classes: ['tt-btn', 'tt-sum-btn'], attrs: { type: 'button' }, states: {}, html, outside: ['.tt-pop', '.tt-menu', '.tt-pop-act'] }, prop).pop();
  ok('the button keeps none of Unraid\'s capitals, margins or minimum width', btn('text-transform').value === 'none' && btn('letter-spacing').value === 'normal' && btn('margin').value === '0' && btn('min-width').value === '0');
  const off = (prop) => candidates('docker', { tag: 'button', classes: ['tt-btn', 'tt-sum-btn'], attrs: { type: 'button', disabled: '' }, states: { disabled: true }, html, outside: ['.tt-pop', '.tt-menu', '.tt-pop-act'] }, prop).pop();
  ok('a greyed button wears the disabled wash and ink', off('background').value === 'var(--tt-disabled-wash)' && off('color').value === 'var(--tt-disabled-ink)');
  const offHover = candidates('docker', { tag: 'button', classes: ['tt-btn', 'tt-sum-btn'], attrs: { type: 'button', disabled: '' }, states: { disabled: true, hover: true }, html, outside: ['.tt-pop', '.tt-menu', '.tt-pop-act'] }, 'background').pop();
  ok('and keeps it under the pointer', offHover.value === 'var(--tt-disabled-wash)', offHover.selector);
  const onHover = candidates('docker', { tag: 'button', classes: ['tt-btn', 'tt-sum-btn'], attrs: { type: 'button' }, states: { hover: true }, html, outside: ['.tt-pop', '.tt-menu', '.tt-pop-act'] }, 'background').pop();
  ok('a live one fills with the raised accent under the pointer', onHover.value === 'var(--tt-rb-c, var(--tt-rbaccent, var(--tt-accent-raised, var(--tt-accent, #FCC419))))', onHover.value);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
