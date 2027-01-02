// Unraid 7.4 draws the whole top header as one unraid-header grid whose parts carry .uh-* classes,
// where 7.3 split it over unraid-header-os-version and unraid-user-profile. The header area finds
// the uptime, edition, name, version and the bell and burger in both, and hides the native parts of
// both, so the brand and the island keep the strip to themselves.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { DIR, candidates } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
const header = read('scripts/header.js');
const body = (src, name) => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i)); };

// A document that answers the selectors its layout has and nothing else.
function doc(nodes) {
  return {
    querySelector: (q) => nodes[q] || null,
    getElementById: (id) => nodes['#' + id] || null,
  };
}
function parts(nodes) {
  const src = body(header, 'ttHdrParts');
  if (!src) return null;
  const ctx = vm.createContext({ document: doc(nodes) });
  vm.runInContext(src + '\n  }\nthis.out = ttHdrParts();', ctx);
  return ctx.out;
}

console.log('\nThe header parts on both layouts');
{
  const n74 = {
    'unraid-header': { n: 'host' },
    '.uh-server-status': { n: 'status' },
    '.uh-server-status > span:first-child': { n: 'uptime' },
    '.uh-name > span:first-child': { n: 'name' },
    '.uh-actions': { n: 'actions' },
    '.uh-version span[id^="reka-menu-trigger"]': { n: 'version' },
  };
  const p = parts(n74);
  ok('7.4: the host is the unraid-header element, which a rebuild keeps', p && p.host === n74['unraid-header']);
  ok('7.4: the uptime is the first span of the status line', p && p.uptime === n74['.uh-server-status > span:first-child']);
  ok('7.4: the edition is searched in the status line', p && p.status === n74['.uh-server-status']);
  ok('7.4: the server name is the first span of the name', p && p.name === n74['.uh-name > span:first-child']);
  ok('7.4: the bell and the burger sit in the actions', p && p.actions === n74['.uh-actions']);
  ok('7.4: the version is the dropdown trigger beside the wordmark', p && p.version === n74['.uh-version span[id^="reka-menu-trigger"]']);
  ok('7.4: the shrunk box is the host', p && p.box === n74['unraid-header']);

  const n73 = {
    'unraid-user-profile': { n: 'host' },
    '#UserProfile': { n: 'box' },
    '#UserProfile > div:first-child': { n: 'status' },
    '#UserProfile > div:first-child span.text-xs': { n: 'uptime' },
    '#UserProfile > div:nth-child(2) span': { n: 'name' },
    '#UserProfile > div:nth-child(2)': { n: 'actions' },
    'unraid-header-os-version span[id^="reka-menu-trigger"]': { n: 'version' },
  };
  const q = parts(n73);
  ok('7.3: the host is the profile element', q && q.host === n73['unraid-user-profile']);
  ok('7.3: the shrunk box is div#UserProfile', q && q.box === n73['#UserProfile']);
  ok('7.3: the uptime, edition and name come from the profile rows', q && q.uptime === n73['#UserProfile > div:first-child span.text-xs'] && q.status === n73['#UserProfile > div:first-child'] && q.name === n73['#UserProfile > div:nth-child(2) span']);
  ok('7.3: the bell and the burger sit in the second row', q && q.actions === n73['#UserProfile > div:nth-child(2)']);
  ok('7.3: the version comes from its own component', q && q.version === n73['unraid-header-os-version span[id^="reka-menu-trigger"]']);
  const none = parts({});
  ok('before either has mounted every part is empty', none && !none.host && !none.box && !none.actions);
}

console.log('\nEvery reader goes through the parts');
{
  for (const fn of ['ttIsland', 'ttBrand', 'watchProfile', 'ttDockProfile', 'ttUndockProfile', 'ttWatchAdopt']) {
    const b = body(header, fn);
    ok(fn + ' asks ttHdrParts', b.includes('ttHdrParts()'));
    ok(fn + ' names no 7.3 node itself', !/UserProfile|unraid-user-profile|unraid-header-os-version/.test(b));
  }
  ok('a press in either header wakes the popover hooks', /closest\("#UserProfile, unraid-header, \[data-tt-trig\]/.test(header));
  ok('the plugins page finds a trigger not yet adopted in either header', read('scripts/plugins.js').includes('#UserProfile > div:nth-child(2) > span, .uh-actions > span'));
}

console.log('\nThe native 7.4 header steps aside');
{
  const html = ['tt-header-on'];
  const val = (el, prop, h) => { const c = candidates('every', Object.assign({ attrs: {}, states: {}, html: h || html }, el), prop); return c.length ? c[c.length - 1].value : null; };
  for (const cls of ['uh-logo-block', 'uh-meta-right', 'uh-name', 'unraid-banner-gradient-layer']) {
    ok('.' + cls + ' is hidden', val({ tag: 'div', classes: [cls], inside: ['unraid-header'] }, 'display') === 'none');
  }
  ok('with the header area off it stays', val({ tag: 'div', classes: ['uh-logo-block'], inside: ['unraid-header'] }, 'display', []) === null);
  const host = { tag: 'unraid-header', classes: [], inside: ['.tt-header-on'] };
  ok('the host keeps its place in the DOM but takes no room', val(host, 'position') === 'fixed' && val(host, 'width') === '0' && val(host, 'height') === '0');
  ok('and lets every press through', val(host, 'pointer-events') === 'none');
  const trig = { tag: 'span', classes: [], inside: ['.uh-actions'] };
  ok('a trigger not yet adopted is hidden, but keeps its box', val(trig, 'visibility') === 'hidden');
  ok('and still takes a press', val(trig, 'pointer-events') === 'auto');
}

console.log('\nThe browse button is no tooltip anchor');
{
  const shares = read('scripts/shares.js');
  const run = (withTheme) => {
    const cls = new Set(['view', 'info']);
    const lab = { classList: { add() {} } };
    const view = {
      classList: { remove: (c) => cls.delete(c), add: (c) => cls.add(c), contains: (c) => cls.has(c) },
      querySelector: (q) => (q === '.tt-b-lab' ? null : lab),
      appendChild() {},
    };
    const ctx = vm.createContext({
      window: withTheme ? { TTTheme: { labelled: (v) => v } } : {},
      t: () => 'Durchsuchen',
      el: () => ({}),
    });
    vm.runInContext(body(shares, 'browseLabel') + '\n  }\nthis.run = browseLabel;', ctx);
    ctx.run(view);
    return cls;
  };
  ok('its a.info mark goes, whose span rule would float the glyph and words out', !run(true).has('info'));
  ok('also where the words come without TowerTorch\'s labels', !run(false).has('info'));
  ok('it stays a browse link', run(true).has('view'));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
