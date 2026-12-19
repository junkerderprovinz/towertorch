// FolderView Plus previews a folder with copies of its members' name cells. A copy is a picture,
// so it carries none of what TowerTorch put on the original: no selection checkbox a keyboard
// would stop on, no move grip, no state pill or badge rows under the name, and none of the inline
// logo size and centring, which make the copy taller than the preview and cut its logo. A
// preview FolderView Plus builds later, on demand, is cleaned the same way.
const fs = require('fs');
const path = require('path');
const { DIR } = require('./cascade');
const src = fs.readFileSync(path.join(DIR, 'scripts/docker.js'), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
function grabFn(text, name) {
  const i = text.indexOf('function ' + name + '(');
  if (i < 0) return null;
  let d = 0;
  for (let k = text.indexOf('{', i); k < text.length; k++) { if (text[k] === '{') d++; else if (text[k] === '}') { d--; if (!d) return text.slice(i, k + 1); } }
  return null;
}

function node(tag, classes) {
  const n = {
    tagName: tag.toUpperCase(), children: [], parentNode: null, attrs: {}, dataset: {}, inline: {},
    classList: {
      s: new Set(classes || []),
      add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); },
    },
    style: { setProperty(k, v) { n.inline[k] = v; }, removeProperty(k) { delete n.inline[k]; } },
    appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
    remove() { if (n.parentNode) { const p = n.parentNode; p.children.splice(p.children.indexOf(n), 1); n.parentNode = null; } },
    setAttribute(k, v) { n.attrs[k] = String(v); }, removeAttribute(k) { delete n.attrs[k]; },
    querySelectorAll(sel) {
      const attr = /^\[([\w-]+)\]$/.exec(sel);
      const cls = sel.replace(/^.*\./, '');
      const hit = (k) => (attr ? attr[1] in k.attrs : k.classList.contains(cls));
      const out = [];
      const walk = (x) => x.children.forEach((k) => { if (hit(k)) out.push(k); walk(k); });
      walk(n);
      return out;
    },
  };
  return n;
}
// A copy of a themed member's name cell, as FolderView Plus clones it into a preview.
function copyOfThemedCell() {
  const wrapper = node('div', ['folder-preview-wrapper']);
  const outer = wrapper.appendChild(node('span', ['outer']));
  ['display', 'align-items', 'height', 'transform'].forEach((p) => outer.style.setProperty(p, 'x'));
  outer.style.setProperty('color', 'keep');
  outer.dataset.ttDy = '3';
  const hand = outer.appendChild(node('span', ['hand', 'tt-pick']));
  Object.assign(hand.attrs, { role: 'checkbox', tabindex: '0', 'aria-label': 'Select plex', 'aria-checked': 'false' });
  ['display', 'align-items', 'align-self', 'margin'].forEach((p) => hand.style.setProperty(p, 'x'));
  const img = hand.appendChild(node('img', ['img']));
  ['width', 'height', 'vertical-align', 'margin', 'object-fit'].forEach((p) => img.style.setProperty(p, 'x'));
  img.style.setProperty('filter', 'tint');
  hand.appendChild(node('span', ['tt-grip']));
  const inner = outer.appendChild(node('span', ['inner']));
  inner.appendChild(node('span', ['appname']));
  inner.appendChild(node('span', ['state']));
  inner.appendChild(node('div', ['tt-ct-dotrow'])).setAttribute('data-tt', '1');
  inner.appendChild(node('div', ['tt-namemeta'])).setAttribute('data-tt', '1');
  return { wrapper, outer, hand, img, inner };
}

const cleanSrc = grabFn(src, 'cleanPreviewCopies');
const watchSrc = grabFn(src, 'watchFolderPreviews');
ok('docker.js has a cleaner for preview copies', !!cleanSrc);
ok('docker.js watches the folder previews', !!watchSrc);

console.log('\nA preview copy carries none of TowerTorch\'s marks');
if (cleanSrc) {
  const cleanPreviewCopies = new Function('MARK', cleanSrc + '; return cleanPreviewCopies;')('data-tt');
  const preview = node('div', ['folder-preview']);
  const { wrapper, outer, hand, img, inner } = copyOfThemedCell();
  preview.appendChild(wrapper);
  cleanPreviewCopies(preview);
  ok('the copied logo is no checkbox', !hand.classList.contains('tt-pick') && !('role' in hand.attrs) && !('aria-checked' in hand.attrs) && !('aria-label' in hand.attrs), JSON.stringify(hand.attrs));
  ok('the copied logo takes no tab stop', !('tabindex' in hand.attrs));
  ok('the copied logo keeps its picture', hand.children.length === 1 && hand.children[0].tagName === 'IMG' && hand.classList.contains('hand'));
  ok('the copy has no move grip', preview.querySelectorAll('.tt-grip').length === 0);
  ok('the copy has no state pill or badge rows under the name', preview.querySelectorAll('[data-tt]').length === 0);
  ok('the copied name and Unraid\'s own state stay', inner.children.map((k) => [...k.classList.s][0]).join(',') === 'appname,state', inner.children.map((k) => [...k.classList.s][0]).join(','));
  ok('the copied logo drops TowerTorch\'s inline size', ['width', 'height', 'vertical-align', 'margin', 'object-fit'].every((p) => !(p in img.inline)), JSON.stringify(img.inline));
  ok('the copied logo keeps its tint', img.inline.filter === 'tint');
  ok('its tile drops TowerTorch\'s inline flex', ['display', 'align-items', 'align-self', 'margin'].every((p) => !(p in hand.inline)), JSON.stringify(hand.inline));
  ok('the copied .outer drops TowerTorch\'s inline layout', ['display', 'align-items', 'height', 'transform'].every((p) => !(p in outer.inline)), JSON.stringify(outer.inline));
  ok('and its centring offset', !('ttDy' in outer.dataset));
  ok('styles TowerTorch did not write stay', outer.inline.color === 'keep');
}

console.log('\nA preview built later is cleaned when it fills');
if (watchSrc && cleanSrc) {
  const observers = [];
  function MutationObserver(cb) { this.cb = cb; this.opts = null; observers.push(this); }
  MutationObserver.prototype.observe = function (target, opts) { this.target = target; this.opts = opts; };
  const preview = node('div', ['folder-preview']);
  const document = { querySelectorAll: (sel) => (sel === '#docker_list .folder-preview' ? [preview] : []) };
  const watchFolderPreviews = new Function('document', 'MutationObserver', 'MARK', cleanSrc + ';' + watchSrc + '; return watchFolderPreviews;')(document, MutationObserver, 'data-tt');
  const first = copyOfThemedCell();
  preview.appendChild(first.wrapper);
  watchFolderPreviews();
  ok('a preview already filled is cleaned at once', !first.hand.classList.contains('tt-pick'));
  ok('the preview gets its own observer over its whole subtree', observers.length === 1 && observers[0].target === preview && observers[0].opts && observers[0].opts.childList && observers[0].opts.subtree);
  const later = copyOfThemedCell();
  preview.appendChild(later.wrapper);
  observers[0].cb([]);
  ok('a copy added later is cleaned by that observer', !later.hand.classList.contains('tt-pick') && !('tabindex' in later.hand.attrs) && later.inner.children.length === 2);
  watchFolderPreviews();
  ok('a second sweep adds no second observer', observers.length === 1);
}

console.log('\nThe list sweep looks for new previews');
{
  const sweep = grabFn(src, 'moSweep') || '';
  ok('moSweep calls watchFolderPreviews', /watchFolderPreviews\(\)/.test(sweep));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
