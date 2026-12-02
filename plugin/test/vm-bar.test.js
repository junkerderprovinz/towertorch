// The VMs tab ends in the bar the Docker and Plugins tabs have: Unraid's Start all, Stop all and
// VM hinzufügen docked at the page foot from 768px, the summary sentence at its start. What can
// quietly break it:
//   · a summary drawn twice, or one that keeps an old count after Unraid reloads the list
//   · a bar that sticks out under a sidebar theme's menu, or covers the last row
//   · a summary or a docked bar left behind once the area is off
//   · a summary that looks unlike the Docker bar's, since docker.css does not load on /VMs
const fs = require('fs');
const path = require('path');
const { DIR, candidates, tokens, resolve, parseRules } = require('./cascade');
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
const vms = read('scripts/vms.js'), plugins = read('scripts/plugins.js');
const sheet = read('sheets/TowerTorch.VmTab.css');

// Just enough of a DOM for the bar: a tree, classes, inline custom properties and rectangles.
class N {
  constructor(tag, cls, id) { this.tagName = tag.toUpperCase(); this.kids = []; this.parentNode = null; this.className = cls || ''; this.id = id || ''; this.attrs = {}; this.dataset = {}; this.textContent = ''; this.innerHTML = ''; this.vars = {}; this.rect = { left: 0, right: 0, width: 0, height: 0 };
    const self = this;
    this.style = { setProperty: (k, v) => { self.vars[k] = v; }, removeProperty: (k) => { delete self.vars[k]; } };
    this.classList = { add: (c) => { if (!self.is(c)) self.className = (self.className + ' ' + c).trim(); }, remove: (c) => { self.className = self.className.split(/\s+/).filter((x) => x && x !== c).join(' '); }, contains: (c) => self.is(c) };
  }
  is(c) { return this.className.split(/\s+/).includes(c); }
  get firstChild() { return this.kids[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener() {}
  insertBefore(n, ref) { if (n.parentNode) n.remove(); const i = ref ? this.kids.indexOf(ref) : -1; this.kids.splice(i < 0 ? this.kids.length : i, 0, n); n.parentNode = this; return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  remove() { const p = this.parentNode; if (p) { p.kids.splice(p.kids.indexOf(this), 1); this.parentNode = null; } }
  closest(sel) { const [tag, cls] = sel.split('.'); for (let n = this; n; n = n.parentNode) if (n.tagName === tag.toUpperCase() && n.is(cls)) return n; return null; }
  getBoundingClientRect() { return this.rect; }
  walk(f, out) { out = out || []; if (f(this)) out.push(this); this.kids.forEach((k) => k.walk(f, out)); return out; }
  find(cls) { return this.walk((n) => n.is(cls))[0] || null; }
}
function page(kvm) {
  const html = new N('html'), body = html.appendChild(new N('body')), box = body.appendChild(new N('div', '', 'displaybox'));
  html.clientWidth = 1440;
  // A sidebar theme: the menu takes the left 80px of the page box, the content ends 10px short.
  box.rect = { left: 0, right: 1440, width: 1440, height: 900 }; box.pad = ['80px', '10px'];
  const panel = box.appendChild(new N('section', 'tab-content content', 'tab1-panel'));
  panel.appendChild(new N('table', '', 'kvm_table'));
  const bar = panel.appendChild(new N('div', 'js-actions'));
  bar.rect = { left: 80, right: 1430, width: 1350, height: 46 };
  const add = bar.appendChild(new N('input', '', 'btnAddVM'));
  bar.appendChild(new N('input')); bar.appendChild(new N('input'));
  const footer = body.appendChild(new N('div', '', 'footer'));
  footer.offsetHeight = 30; footer.position = 'fixed';
  const document = {
    documentElement: html,
    createElement: (t) => new N(t),
    getElementById: (id) => html.walk((n) => n.id === id)[0] || null,
    querySelectorAll: (sel) => (sel === 'div.js-actions.tt-dock' ? html.walk((n) => n.tagName === 'DIV' && n.is('js-actions') && n.is('tt-dock')) : []),
  };
  const window = { kvm, TTTheme: { glyph: (n) => '<svg>' + n + '</svg>' } };
  const fns = ['el', 'vmSummaryView', 'summaryBox', 'barView', 'dockMeasure', 'syncVmBar', 'vmBarTeardown'];
  const style = (n) => ({ position: n.position || 'static', paddingLeft: (n.pad || [])[0] || '0px', paddingRight: (n.pad || [])[1] || '0px' });
  const api = new Function('document', 'window', 'getComputedStyle', 'LANG', fns.map((f) => grab(vms, f)).join('\n') + '\nreturn { syncVmBar: syncVmBar, vmBarTeardown: vmBarTeardown };')(document, window, style, 'de');
  return { html, bar, add, box, footer, window, api };
}
const vm = (state) => ({ id: state, state });

console.log('\nThe summary in Unraid\'s bar');
{
  const p = page([vm('running'), vm('shutoff'), vm('shutoff')]);
  p.api.syncVmBar();
  const sum = p.bar.kids[0];
  ok('it leads the bar, Unraid\'s three buttons follow', sum && sum.id === 'tt-vm-sum' && p.bar.kids.length === 4 && p.bar.kids[1] === p.add);
  ok('it says how many VMs run, in full and short', sum.find('tt-sum-long').textContent === '1 von 3 VMs läuft.' && sum.find('tt-sum-short').textContent === '1/3 laufen');
  ok('beside the calm mark and nothing else', sum.getAttribute('data-tone') === 'ok' && sum.find('tt-sum-mark').innerHTML === '<svg>Check</svg>' && !sum.find('tt-sum-needs'));
  ok('the bar is docked', p.bar.is('tt-dock'));
  p.api.syncVmBar();
  ok('a pass with nothing new keeps the same summary', p.bar.kids[0] === sum && p.bar.kids.length === 4);
  p.window.kvm = [vm('running'), vm('running'), vm('shutoff')];
  p.api.syncVmBar();
  ok('Unraid\'s next list is counted again, and drawn once', p.bar.kids[0].find('tt-sum-long').textContent === '2 von 3 VMs laufen.' && p.bar.kids.filter((k) => k.id === 'tt-vm-sum').length === 1);
  p.window.kvm = [];
  p.api.syncVmBar();
  ok('without a VM there is no summary, the buttons stay docked', !p.html.find('tt-sum') && p.bar.kids.length === 3 && p.bar.is('tt-dock'));
  const early = page(undefined);
  early.api.syncVmBar();
  ok('before Unraid has loaded the list the bar docks without a summary', early.bar.is('tt-dock') && early.bar.kids.length === 3);
}

console.log('\nWhere it docks');
{
  const p = page([vm('running')]);
  p.api.syncVmBar();
  const root = p.html.vars;
  ok('it stands on Unraid\'s fixed footer', root['--tt-footer-h'] === '30px');
  ok('and its height keeps the last row clear', root['--tt-actbar-h'] === '46px');
  ok('between the content\'s edges, so a sidebar theme\'s menu covers none of it', p.bar.vars['--tt-dock-l'] === '80px' && p.bar.vars['--tt-dock-r'] === '10px', JSON.stringify(p.bar.vars));
  p.footer.position = 'relative';
  p.api.syncVmBar();
  ok('a footer in the page flow lifts nothing', root['--tt-footer-h'] === '0px');
  ok('the Plugins bar is measured with the same function', grab(vms, 'dockMeasure') === grab(plugins, 'dockMeasure'));
}

console.log('\nWhen the area goes');
{
  const p = page([vm('running'), vm('shutoff')]);
  p.api.syncVmBar();
  p.api.vmBarTeardown();
  ok('the summary goes', !p.html.find('tt-sum'));
  ok('and the bar is Unraid\'s again', !p.bar.is('tt-dock') && !('--tt-dock-l' in p.bar.vars) && !('--tt-dock-r' in p.bar.vars));
  ok('with the area off, apply takes it down', /if \(!live\) \{[^}]*vmBarTeardown\(\)/.test(grab(vms, 'apply')));
  ok('and so does the teardown after an uninstall', /vmBarTeardown\(\)/.test(grab(vms, 'teardown')));
  ok('every pass of apply brings it up to date', /syncVmBar\(\)/.test(grab(vms, 'apply')));
  ok('a resize measures it again', /addEventListener\("resize", [^\n]*syncVmBar\(\)/.test(grab(vms, 'boot')));
}

console.log('\nThe sheet');
{
  const rules = parseRules(sheet, 'vm');
  const dock = rules.filter((r) => /div\.js-actions\.tt-dock$/.test(r.selector.trim()));
  const decl = (r, p) => { const d = r && r.decls.find((x) => x.prop === p); return d ? d.value + (d.important ? ' !important' : '') : null; };
  const d = dock[0];
  ok('the bar docks from 768px', dock.length === 1 && d.media === '@media (min-width: 768px)' && decl(d, 'position') === 'fixed !important', dock.map((r) => r.media).join());
  ok('and a narrower window keeps it in the flow under the list', !rules.some((r) => !r.media && /js-actions/.test(r.selector) && r.decls.some((x) => x.prop === 'position')));
  ok('on Unraid\'s footer, between the measured edges', decl(d, 'bottom') === 'var(--tt-footer-h, 0px)' && decl(d, 'left') === 'var(--tt-dock-l, 0px)' && decl(d, 'right') === 'var(--tt-dock-r, 0px)');
  const docker = parseRules(read('styles/docker.css'), 'docker').find((r) => r.media === '@media (min-width: 768px)' && r.selector.trim() === ':where(html.tt-docker-on) div.js-actions');
  ok('in the footer\'s colour, as tall as the Docker bar, above the rows', ['background', 'min-height', 'z-index', 'height'].every((p) => decl(d, p) === decl(docker, p)), ['background', 'min-height', 'z-index', 'height'].map((p) => decl(d, p) + ' / ' + decl(docker, p)).join(' | '));
  ok('its start and end as far in as the Docker bar\'s', decl(d, 'padding') === '8px 16px');
  const room = rules.find((r) => r.media === '@media (min-width: 768px)' && /#displaybox:has\(div\.js-actions\.tt-dock\)$/.test(r.selector.trim()));
  ok('the page keeps clear of it', room && decl(room, 'padding-bottom') === 'calc(var(--tt-footer-h, 0px) + var(--tt-actbar-h, 40px) + 12px) !important');
  const flow = rules.find((r) => /div\.js-actions:has\(> #btnAddVM\)$/.test(r.selector.trim()));
  ok('the buttons keep the right end, with or without a summary', decl(flow, 'justify-content') === 'flex-end');
  ok('and the summary takes the room before them', /html\.tt-vms-on div\.js-actions > \.tt-sum \{[^}]*margin: 0 auto 0 0;/.test(sheet));

  // docker.css does not load on /VMs, so the sheet carries the summary's look itself.
  const onDocker = (el, prop) => { const c = candidates('docker', Object.assign({ html: ['tt-docker-on'], states: {}, attrs: {} }, el), prop); return c.length ? c[c.length - 1].value : null; };
  const onVms = (el, prop) => { const c = candidates('every', Object.assign({ html: ['tt-vms-on'], states: {}, attrs: {} }, el), prop); return c.length ? c[c.length - 1].value : null; };
  const same = [
    [{ tag: 'div', classes: ['tt-sum'], inside: ['.js-actions'] }, ['display', 'flex-direction', 'flex-wrap', 'align-items', 'gap', 'margin', 'flex']],
    [{ tag: 'div', classes: ['tt-sum-line'] }, ['display', 'align-items', 'gap']],
    [{ tag: 'span', classes: ['tt-sum-mark'] }, ['display', 'place-items', 'flex', 'width', 'height', 'border-radius']],
    [{ tag: 'p', classes: ['tt-sum-title'], inside: ['.js-actions'] }, ['margin', 'font-size', 'font-weight', 'line-height', 'color', 'white-space']],
    [{ tag: 'span', classes: ['tt-sum-short'] }, ['display']],
    [{ tag: 'span', classes: ['tt-sum-long'] }, ['display']],
  ];
  const off = [];
  for (const [el, props] of same) for (const p of props) if (onDocker(el, p) !== onVms(el, p)) off.push(el.classes[0] + ' ' + p + ': ' + onDocker(el, p) + ' / ' + onVms(el, p));
  ok('the summary is set like the one in the Docker bar', !off.length, off.join(' | '));
  ok('a narrow window shows the short form', /@media \(max-width: 1279px\)[^@]*html\.tt-vms-on \.tt-sum-title:has\(\.tt-sum-short\) \.tt-sum-long \{ display: none; }/.test(sheet));
  for (const [theme, light] of [['dark', false], ['light', true]]) {
    const map = tokens(light), ground = resolve('var(--footer-background-color, var(--tt-surface-base))', Object.assign({ '--footer-background-color': light ? '#d3d3d3' : '#262626' }, map));
    const mark = (prop) => candidates('every', { tag: 'span', classes: ['tt-sum-mark'], attrs: {}, states: {}, html: ['tt-vms-on'] }, prop).filter((c) => c.selector.includes('[data-tone="ok"]')).pop();
    const bg = mark('background'), ink = mark('color');
    const r = bg && ink ? contrast(resolve(ink.value, map), resolve(bg.value, map), ground) : 0;
    ok(`${theme}: the mark is the ok wash under its ink, at 3:1`, !!bg && bg.value === 'var(--tt-ok-wash)' && ink.value === 'var(--tt-ok-ink)' && r >= 3, r.toFixed(2));
    const title = candidates('every', { tag: 'p', classes: ['tt-sum-title'], attrs: {}, states: {}, html: ['tt-vms-on'] }, 'color').pop();
    const tr = contrast(resolve(title.value, map), ground, ground);
    ok(`${theme}: the sentence reads at 4.5:1 on the bar`, title.value === 'var(--tt-text)' && tr >= 4.5, tr.toFixed(2));
  }
  const every = rules.filter((r) => /tt-sum/.test(r.selector)).flatMap((r) => r.selector.split(/,(?![^(]*\))/)).map((s) => s.trim());
  ok('every summary rule waits for the VMs area', every.length >= 8 && every.every((s) => s.startsWith('html.tt-vms-on ')), every.filter((s) => !s.startsWith('html.tt-vms-on ')).join(' | '));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
