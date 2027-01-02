// A container on two networks gets one address per network in the native cell, a line each. The
// network group shows them as separate badges, each copying its own address, instead of one run
// together string.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch', 'scripts', 'docker.js'), 'utf8');
function grabFn(name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) return '';
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  return '';
}

// Just enough DOM for a table cell: text, <br>, and spans with a class.
class N {
  constructor(tag, cls, kids) { this.tagName = tag.toUpperCase(); this.cls = cls || ''; this.kids = []; this.parentNode = null; this.attrs = {}; this.classList = { add: (c) => { this.cls += ' ' + c; } }; (kids || []).forEach((k) => this.appendChild(typeof k === 'string' ? new T(k) : k)); }
  appendChild(c) { c.parentNode = this; this.kids.push(c); return c; }
  get textContent() { return this.kids.map((k) => k.textContent).join(''); }
  set textContent(v) { this.kids = [new T(v)]; }
  set className(v) { this.cls = v; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
  is(sel) { return sel.split(',').map((s) => s.trim()).some((s) => (s.startsWith('.') ? this.cls.split(' ').includes(s.slice(1)) : s.includes('.') ? this.tagName === s.split('.')[0].toUpperCase() && this.cls.split(' ').includes(s.split('.')[1]) : this.tagName === s.toUpperCase())); }
  all(sel, out = []) { this.kids.forEach((k) => { if (k instanceof N) { if (k.is(sel)) out.push(k); k.all(sel, out); } }); return out; }
  querySelectorAll(sel) { return this.all(sel); }
  querySelector(sel) { if (sel.startsWith(':scope > td:nth-child(')) return this.kids.filter((k) => k.tagName === 'TD')[parseInt(sel.slice(22), 10) - 1] || null; return this.all(sel)[0] || null; }
  cloneNode() { const c = new N(this.tagName.toLowerCase(), this.cls); this.kids.forEach((k) => c.appendChild(k.cloneNode())); return c; }
  remove() { const p = this.parentNode; p.kids.splice(p.kids.indexOf(this), 1); }
  replaceWith(s) { const p = this.parentNode; p.kids.splice(p.kids.indexOf(this), 1, Object.assign(new T(s), { parentNode: p })); }
}
class T { constructor(s) { this.s = s; } get textContent() { return this.s; } cloneNode() { return new T(this.s); } }
const document = { createElement: (t) => new N(t), createTextNode: (s) => new T(s) };

const code = ['el', 'badgeInfo', 'readmoreText', 'addrBadges'].map(grabFn).join('\n');
let api = null;
try { api = new Function('document', 'navigator', 'var LANG = "en";\n' + code + '\nreturn { readmoreText: readmoreText, addrBadges: addrBadges, el: el };')(document, { language: 'en' }); } catch (e) { api = null; }

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

console.log('\nTwo networks, two addresses');
{
  const cell = new N('td', '', [new N('span', 'docker_readmore', [' 10.234.78.2', new N('span', 'advanced', [new N('br'), 'c2:57:53:b8:01:6d']), new N('br'), '192.168.20.85'])]);
  const tr = new N('tr', '', [new N('td'), new N('td'), new N('td'), new N('td'), cell]);
  const txt = api ? api.readmoreText(tr, 5) : '';
  ok('the line break between them reads as a space', txt === '10.234.78.2 192.168.20.85', txt);
  const g = api ? api.el('div', 'tt-netgroup') : null;
  if (api && api.addrBadges) api.addrBadges(g, 'Container IP', txt, 'ip');
  const vals = g ? g.kids.map((b) => b.kids[1].textContent) : [];
  ok('each gets a badge of its own', vals.join('|') === '10.234.78.2|192.168.20.85', vals.join('|'));
  ok('and each badge copies itself', !!g && g.kids.length === 2 && g.kids.every((b) => / tt-b-copy/.test(b.cls)));
}

console.log('\nOne network, one address');
{
  const tr = new N('tr', '', [new N('td'), new N('td'), new N('td'), new N('td'), new N('td', '', [new N('span', 'docker_readmore', ['192.168.20.11'])])]);
  const g = api ? api.el('div', 'tt-netgroup') : null;
  if (api && api.addrBadges) api.addrBadges(g, 'Container IP', api.readmoreText(tr, 5), 'ip');
  ok('stays a single badge', !!g && g.kids.length === 1 && g.kids[0].kids[1].textContent === '192.168.20.11');
}

console.log('\nThe network group uses it for both address columns');
{
  ok('the container IP', /addrBadges\(g, "Container IP", ipTxt, "ip"\)/.test(src));
  ok('the LAN IP', /addrBadges\(g, "LAN IP", lanTxt, "lan"\)/.test(src));
}

console.log('\nA long network name stays in its column');
{
  const { candidates } = require('./cascade');
  const val = (el, prop) => { const c = candidates('docker', Object.assign({ attrs: {}, states: {}, html: ['tt-docker-on'] }, el), prop); return c.length ? c[c.length - 1].value : null; };
  ok('the group is no wider than the cell', val({ tag: 'div', classes: ['tt-rowbadges', 'tt-netgroup'] }, 'max-width') === '100%');
  ok('neither is the network badge', val({ tag: 'span', classes: ['tt-b', 'tt-b-info', 'tt-b-net'], inside: ['.tt-netgroup'] }, 'max-width') === '100%');
  const v = { tag: 'span', classes: ['tt-b-v'], inside: ['.tt-netgroup', '.tt-b-net'] };
  ok('its name ends in an ellipsis', val(v, 'text-overflow') === 'ellipsis' && val(v, 'overflow') === 'hidden' && val(v, 'min-width') === '0');
  ok('and the whole name is in its bubble', /badgeInfo\("Netzwerk", netTxt, "net"\)\.setAttribute\("data-tip", netTxt\)|nb\.setAttribute\("data-tip", netTxt\)/.test(src));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
