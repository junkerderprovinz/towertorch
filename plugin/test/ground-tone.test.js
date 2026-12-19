// GlimStone's ground tone (rule 56): the stone leans toward a hue of its own choosing, the accent
// until one is picked, at a strength of neutral, soft or strong. tt.tone and tt.tonestrength are
// tt.* keys, so the engine's mirror keeps them for every browser; the first-paint script and
// header.js stamp them on <html> as --tt-tone and data-tt-tone, and Tokens.css builds the stone
// from both. The accent row and the tone row are GlimStone's AccentChoice and ToneChoice.
const fs = require('fs');
const path = require('path');
const { DIR, tokens, resolve, parseRules } = require('./cascade');
const { rgba, contrast } = require('./colour');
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

const PRESETS = ['#FCC419', '#1D99F3', '#6FDC8C', '#FF8389', '#BE95FF', '#FF832B', '#3DDBD9', '#FF7EB6'];
const settings = read('scripts/settings.js'), header = read('scripts/header.js');

// The first-paint script of TowerTorch.Header.page, run against a stand-in <html>.
function firstPaint(store) {
  const script = /<script>\s*([\s\S]*?)<\/script>/.exec(read('TowerTorch.Header.page'))[1];
  const attrs = {}, style = {};
  const root = {
    setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; }, classList: { toggle() {} },
    style: { setProperty: (k, v) => { style[k] = v; }, removeProperty: (k) => { delete style[k]; } },
  };
  new Function('document', 'localStorage', 'location', 'window', script)({ documentElement: root }, { getItem: (k) => (k in store ? store[k] : null) }, { pathname: '/Main' }, {});
  return { attrs, style };
}

console.log('\nBefore the first paint the tone is on <html>');
{
  const fresh = firstPaint({});
  ok('a fresh install follows the accent at the soft strength', !('--tt-tone' in fresh.style) && fresh.attrs['data-tt-tone'] === 'soft', JSON.stringify(fresh));
  const own = firstPaint({ 'tt.tone': '#1d99f3', 'tt.tonestrength': 'strong' });
  ok('a picked tone and its strength are stamped as they are', own.style['--tt-tone'] === '#1d99f3' && own.attrs['data-tt-tone'] === 'strong', JSON.stringify(own));
  const neutral = firstPaint({ 'tt.tone': '', 'tt.tonestrength': 'neutral' });
  ok('an empty tone follows the accent, neutral included', !('--tt-tone' in neutral.style) && neutral.attrs['data-tt-tone'] === 'neutral');
  const bad = firstPaint({ 'tt.tone': 'blue', 'tt.tonestrength': 'loud' });
  ok('anything but a colour and a known strength reads as the default', !('--tt-tone' in bad.style) && bad.attrs['data-tt-tone'] === 'soft', JSON.stringify(bad));
  const later = firstPaint({ 'tt.tone': '#1d99f3' });
  ok('the stamps after it still run', later.attrs['data-tt-layout'] === 'cards');
}

console.log('\nheader.js stamps it on every page the same way');
{
  const apply = grabFn(header, 'apply');
  ok('--tt-tone from tt.tone, removed while it holds no colour', /var tone = g\("tt\.tone", ""\);\s*if \(\/\^#\[0-9a-f\]\{6\}\$\/i\.test\(tone\)\) root\.style\.setProperty\("--tt-tone", tone\); else root\.style\.removeProperty\("--tt-tone"\);/.test(apply));
  ok('data-tt-tone from tt.tonestrength, soft by default', /root\.setAttribute\("data-tt-tone", \/\^\(neutral\|strong\)\$\/\.test\(toneStrength\) \? toneStrength : "soft"\);/.test(apply) && /g\("tt\.tonestrength", "soft"\)/.test(apply));
  ok('and a change in another tab reaches it, as every tt.* key does', /addEventListener\("storage", function \(e\) \{ if \(e && e\.key && e\.key !== "tt\.stateCache" && \/\^tt\[a-z\]\*\\\.\/\.test\(e\.key\)\) apply\(\); \}\)/.test(header));
}

console.log('\nThe engine keeps both keys for every browser');
{
  const mirrored = /function collectUISettings\(\) \{[^\n]*\/\^tt\[a-z\]\*\\\.\//.test(settings);
  ok('the settings page mirrors every tt.* key', mirrored);
  ok('tt.tone and tt.tonestrength are such keys', ['tt.tone', 'tt.tonestrength'].every((k) => /^tt[a-z]*\./.test(k)));
}

console.log('\nThe stone follows the tone');
{
  const css = read('sheets/TowerTorch.Tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = parseRules(read('sheets/TowerTorch.Tokens.css'));
  ok('the tone is the accent on <html> unless set inline', tokens(false)['--tt-tone'] === 'var(--tt-accent)' && tokens(false)['--tt-tone-strength'] === '1');
  ok('neutral takes the lean away and strong triples it', /html\[data-tt-tone="neutral"\] \{ --tt-tone-strength: 0; \}/.test(css) && /html\[data-tt-tone="strong"\] \{ --tt-tone-strength: 3; \}/.test(css));
  const elsewhere = rules.filter((r) => r.selector.replace(/\s+/g, ' ') !== 'html' && r.decls.some((d) => d.prop === '--tt-tone'));
  ok('only <html> declares the tone, so an area\'s own accent leaves the stone as it is', elsewhere.length === 0, elsewhere.map((r) => r.selector).join(' | '));
  ok('no stone step reads the accent directly any more', !/oklch\(from var\(--tt-accent\)/.test(css) && !/oklch\(from var\(--tt-accent\)/.test(read('styles/login.css')));

  const STRENGTH = { neutral: '0', soft: '1', strong: '3' };
  const paint = (light, tone, strength, name) => {
    const map = Object.assign(tokens(light), { '--tt-accent': '#FCC419', '--tt-tone-strength': STRENGTH[strength] });
    if (tone) map['--tt-tone'] = tone;
    return rgba(resolve('var(' + name + ')', map));
  };
  const chroma = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
  for (const light of [false, true]) {
    const theme = light ? 'light' : 'dark';
    const n = paint(light, '#1D99F3', 'neutral', '--tt-surface-1');
    ok(theme + ': neutral leaves the card grey', n[0] === n[1] && n[1] === n[2], n.join(','));
    const soft = paint(light, '#1D99F3', 'soft', '--tt-surface-base'), strong = paint(light, '#1D99F3', 'strong', '--tt-surface-base');
    ok(theme + ': strong leans further than soft', chroma(strong) > chroma(soft), chroma(soft) + ' < ' + chroma(strong));
    ok(theme + ': a blue tone under the Sunflower accent cools the stone', soft[2] > soft[0] && strong[2] > strong[0], soft.join(',') + ' / ' + strong.join(','));
    const follow = paint(light, null, 'strong', '--tt-surface-base');
    ok(theme + ': without a tone the stone leans toward the accent', follow[0] > follow[2], follow.join(','));
  }
  // The lean moves chroma and never lightness, so every text step keeps 4.5:1 on every surface,
  // for each preset as a tone at each strength, on both ramps.
  const low = [];
  const PAIRS = { false: [['--tt-text', '--tt-surface-1'], ['--tt-text', '--tt-surface-3'], ['--tt-text-chip', '--tt-surface-1'], ['--tt-text-dim', '--tt-surface-base']],
    true: [['--tt-text', '--tt-surface-1'], ['--tt-text', '--tt-surface-3'], ['--tt-text-chip', '--tt-surface-2'], ['--tt-text-dim', '--tt-surface-1']] };
  for (const light of [false, true]) for (const tone of PRESETS) for (const strength of Object.keys(STRENGTH)) {
    for (const [ink, ground] of PAIRS[light]) {
      const r = contrast(paint(light, tone, strength, ink), paint(light, tone, strength, ground));
      if (r < 4.5) low.push(`${light ? 'light' : 'dark'} ${tone} ${strength} ${ink} on ${ground} ${r.toFixed(2)}`);
    }
  }
  ok('every text step keeps 4.5:1 at every tone and strength', low.length === 0, low.join(', '));
}

console.log('\nThe whole frame stands on the stone');
{
  // Unraid paints the page ground from --background-color and the header and its nav tiles from
  // --header-background-color, so the tone reaches them only through those two.
  const frame = parseRules(read('sheets/TowerTorch.Header.css'));
  const decl = (selector, prop) => frame.some((r) => !r.media && r.selector.replace(/\s+/g, ' ') === selector && r.decls.some((d) => d.prop === prop && d.value === 'var(--tt-surface-base)'));
  ok('the page ground is the stone while TowerTorch themes the page', decl('html.tt-page-on', '--background-color'));
  ok('the header and its nav tiles are the stone while TowerTorch themes the header', decl('html.tt-header-on', '--header-background-color'));
  const STRENGTH = { neutral: '0', soft: '1', strong: '3' };
  const ground = (light, strength) => rgba(resolve('var(--tt-surface-base)', Object.assign(tokens(light), { '--tt-accent': '#FCC419', '--tt-tone': '#1D99F3', '--tt-tone-strength': STRENGTH[strength] })));
  const chroma = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
  for (const light of [false, true]) ok((light ? 'light' : 'dark') + ': so the page ground leans with the strength', chroma(ground(light, 'neutral')) < chroma(ground(light, 'soft')) && chroma(ground(light, 'soft')) < chroma(ground(light, 'strong')));
}

// The colour rows from settings.js on a small stand-in DOM, with the picker behind the own swatch
// stood in by a function that applies the colour it is given.
class N {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.attrs = {}; this.dataset = {}; this.listeners = {}; this.cls = new Set(); this.style = {}; this.tabIndex = 0;
    const self = this;
    this.classList = { add: (c) => self.cls.add(c), contains: (c) => self.cls.has(c), toggle(c, f) { if (f) self.cls.add(c); else self.cls.delete(c); } };
    this.style.setProperty = (k, v) => { self.style[k] = v; };
    this.style.removeProperty = (k) => { delete self.style[k]; };
  }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  appendChild(c) { this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  fire(t, extra) { const e = Object.assign({ type: t, target: this, preventDefault() {} }, extra); (this.listeners[t] || []).forEach((f) => f(e)); }
  focus() { doc.activeElement = this; }
}
const doc = { activeElement: null, documentElement: new N('html'), createElement: (t) => new N(t) };
function rows(store, popWith) {
  const TT = {
    lightTheme: () => false, palette: () => PRESETS,
    pressable: (n) => { n.setAttribute('role', 'button'); return n; },
    colorPop: (anchor, start, onApply) => { TT.opened = start; if (popWith) onApply(popWith); },
  };
  const src = ['hueChoice', 'presetChoices', 'toneStrength', 'stampTone', 'normHex', 'swMark'].map((f) => f === 'swMark' ? 'function swMark(sw, on) { sw.classList.toggle("tt-set-sw-on", !!on); }' : grabFn(settings, f)).join('\n');
  const HUE = (/var HUE_TEXT = de \? \{[\s\S]*?\} : (\{[\s\S]*?\n  \});/.exec(settings) || [])[1];
  const api = new Function('document', 'window', 'getComputedStyle', 'store', 'PRESETS',
    'function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }\n' +
    'function get(k, d) { return k in store ? store[k] : d; }\nfunction set(k, v) { store[k] = String(v); }\n' +
    'var HUE_TEXT = ' + HUE + ';\n' + src + '\nreturn { hueChoice: hueChoice, presetChoices: presetChoices, stampTone: stampTone, HUE_TEXT: HUE_TEXT };')(
    doc, { TTTheme: TT }, () => ({ direction: 'ltr' }), store, PRESETS);
  return Object.assign(api, { TT });
}
const parts = (box) => ({ discs: box.children[0].children, own: box.children[1], group: box.children[0] });
const checkedAt = (discs) => discs.findIndex((d) => d.attrs['aria-checked'] === 'true');

console.log('\nThe tone row stores its choice and stamps it at once');
{
  const store = {}, r = rows(store);
  const tone = () => r.hueChoice(r.HUE_TEXT.tone, [['', r.HUE_TEXT.follow]].concat(r.presetChoices()), (store['tt.tone'] || '').toLowerCase(), () => store['tt.tone'] || '#fcc419', (v) => { store['tt.tone'] = v; r.stampTone(); });
  const box = tone(), { discs, own, group } = parts(box);
  ok('the accent comes first as a ring, then the eight presets by their names', discs.length === 9 && discs[0].cls.has('tt-hue-follow') && discs[0].attrs['aria-label'] === 'Like the accent' && discs[2].attrs['aria-label'] === 'Blue');
  ok('one radio group named after the row', group.attrs.role === 'radiogroup' && group.attrs['aria-label'] === 'Ground tone' && discs.every((d) => d.attrs.role === 'radio'));
  ok('untouched, the accent is in force and the only tab stop', checkedAt(discs) === 0 && discs.filter((d) => d.tabIndex === 0).length === 1 && discs[0].tabIndex === 0);
  discs[2].fire('click');
  ok('a preset is stored as its colour', store['tt.tone'] === '#1d99f3' && checkedAt(discs) === 2);
  ok('and the stone takes it at once', doc.documentElement.style['--tt-tone'] === '#1d99f3' && doc.documentElement.attrs['data-tt-tone'] === 'soft');
  discs[2].focus(); group.fire('keydown', { key: 'ArrowRight' });
  ok('the arrows walk the row and choose as they go', store['tt.tone'] === '#6fdc8c' && doc.activeElement === discs[3]);
  discs[0].focus(); group.fire('keydown', { key: 'ArrowLeft' });
  ok('and wrap round at the ends', store['tt.tone'] === '#ff7eb6' && doc.activeElement === discs[8]);
  discs[0].fire('click');
  ok('the ring stores an empty tone, which follows the accent again', store['tt.tone'] === '' && !('--tt-tone' in doc.documentElement.style));
  ok('the own swatch wears the palette until a colour is mixed', /^conic-gradient\(/.test(own.style.background) && own.attrs['aria-pressed'] === 'false' && own.attrs['aria-haspopup'] === 'dialog');
}
{
  const store = { 'tt.tone': '#1d99f3' }, r = rows(store, '#123456');
  const box = r.hueChoice('Ground tone', [['', 'Like the accent']].concat(r.presetChoices()), '#1d99f3', () => store['tt.tone'], (v) => { store['tt.tone'] = v; r.stampTone(); });
  const { discs, own } = parts(box);
  own.fire('click');
  ok('the own swatch opens the picker on the colour in force', r.TT.opened === '#1d99f3');
  ok('Apply stores the mixed colour and stamps it', store['tt.tone'] === '#123456' && doc.documentElement.style['--tt-tone'] === '#123456');
  ok('the swatch then wears it and names it by its hex, and no preset is checked', own.style.background === '#123456' && own.attrs['aria-pressed'] === 'true' && own.attrs['aria-label'] === 'Own colour #123456' && checkedAt(discs) === -1);
}

console.log('\nThe strength is stored and stamped');
{
  const store = { 'tt.tonestrength': 'strong' }, r = rows(store);
  r.stampTone();
  ok('strong stamps strong', doc.documentElement.attrs['data-tt-tone'] === 'strong');
  store['tt.tonestrength'] = 'loud'; r.stampTone();
  ok('an unknown strength stamps soft', doc.documentElement.attrs['data-tt-tone'] === 'soft');
  ok('the row offers neutral, soft and strong with GlimStone\'s glyphs, stored in tt.tonestrength', /segRow\(HUE_TEXT\.strength, \[\["neutral", HUE_TEXT\.neutral, "IconToneNeutral"\], \["soft", HUE_TEXT\.soft, "IconToneSoft"\], \["strong", HUE_TEXT\.strong, "IconToneStrong"\]\], toneStrength\(get\("tt\.tonestrength", "soft"\)\), function \(v\) \{ set\("tt\.tonestrength", v\); stampTone\(\); \}/.test(settings));
  ok('the strength stands in the first card under the design, since it sets how far that design leans', /themingCard\.appendChild\(lightRow\(\)\);\n(?:\s*\/\/[^\n]*\n)*\s*themingCard\.appendChild\(segRow\(HUE_TEXT\.strength,/.test(settings));
  ok('the tone\'s colours stay under the accent and the strength leaves that card', /c1\.appendChild\(inlineRow\(HUE_TEXT\.tone,/.test(settings) && !/c1\.appendChild\(segRow\(HUE_TEXT\.strength/.test(settings));
  ok('the three glyphs are on the page, filled and line', ['IconToneNeutral', 'IconToneSoft', 'IconToneStrong'].every((g) => new RegExp(g + ': \\["0 0 14 14", \'<path[^\\n]*\', \'<rect').test(settings)));
}

console.log('\nThe accent row');
{
  const store = { 'tt.accent': '#123456' }, r = rows(store);
  const box = r.hueChoice('Accent colour', r.presetChoices(), '#fcc419', () => store['tt.accent'], (v) => { store['tt.accent'] = v; });
  const { discs, own } = parts(box);
  ok('holds the eight presets and the own swatch, no reset', discs.length === 8 && own.cls.has('tt-hue-own'));
  ok('Sunflower is in force by default', checkedAt(discs) === 0 && discs[0].attrs['aria-label'] === 'Sunflower');
  discs[1].fire('click');
  ok('a click on Blue stores Blue', store['tt.accent'] === '#1d99f3');
  const mixed = parts(r.hueChoice('Accent colour', r.presetChoices(), '#123456', () => '#123456', () => {}));
  ok('an accent of one\'s own checks no preset and presses the own swatch', checkedAt(mixed.discs) === -1 && mixed.own.attrs['aria-pressed'] === 'true');
  ok('it replaces the colour field the accent had, in accent mode', /if \(mode === "accent"\) c1\.appendChild\(inlineRow\(T\("Akzentfarbe", "Accent colour"\), [^\n]*accentRow\)\)\.classList\.add\("tt-set-accent"\);/.test(settings) && !/colourField\(accent,/.test(settings));
}

console.log('\nThe picker behind the own swatch changes nothing until Apply');
{
  const theme = read('scripts/tt-theme.js');
  const pop = grabFn(theme, 'colorPop');
  ok('it starts on the colour it is given', /var draft = normHex\(hex\) \|\| "#fcc419";/.test(pop) && /colorPicker\(draft, function \(v\) \{ draft = v; \}\)/.test(pop));
  ok('only Apply and Enter in the hex field hand the colour on', /function apply\(\) \{ close\(true\); onApply\(draft\); \}/.test(pop) && /go\.addEventListener\("click", apply\)/.test(pop) && /if \(e\.key === "Enter"\) \{ e\.preventDefault\(\); apply\(\); \}/.test(pop) && (pop.match(/onApply\(/g) || []).length === 1);
  ok('the button says Apply in GlimStone\'s words', /labelled\(go, "Confirm", german\(\) \? "Übernehmen" : "Apply"\)/.test(pop));
  const sheet = read('sheets/TowerTorch.Tokens.css');
  ok('the swatch row and hex field fit the panel, which the settings page\'s centred pick row would widen', /\.tt-cpop \.tt-set-pickrow \{[^}]*align-items: stretch;/.test(sheet));
}

console.log('\nThe words are GlimStone\'s, in both languages');
{
  const de = (/var HUE_TEXT = de \? (\{[\s\S]*?\n  \}) :/.exec(settings) || [])[1] || '';
  ok('German', /follow: "Wie der Akzent"/.test(de) && /tone: "Grundton", strength: "Stärke", neutral: "Neutral", soft: "Leise", strong: "Kräftig"/.test(de) && /own: "Eigene Farbe", ownHint: "Misch dir eine eigene Farbe"/.test(de) && /"Sonnenblume", "Blau", "Grün", "Rot", "Lila", "Orange", "Petrol", "Magenta"/.test(de));
  const en = rows({}).HUE_TEXT;
  ok('English', en.follow === 'Like the accent' && en.tone === 'Ground tone' && en.strength === 'Strength' && en.soft === 'Soft' && en.strong === 'Strong' && en.names.join() === 'Sunflower,Blue,Green,Red,Purple,Orange,Teal,Magenta');
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
