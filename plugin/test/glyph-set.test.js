// Every glyph TowerTorch puts on a control of its own is a drawing from GlimStone's set
// (glyphs.json and glyphs-line.json, the "Icon glyphs" section), rendered as inline SVG by
// TTTheme.glyph in both styles, and Glyphs.css shows the one data-tt-glyphs asks for. Unraid's and
// CA's own icons keep their Font Awesome, and so does the spinner in the process window, which
// matches the one Unraid shows over a busy container. What can quietly break it:
//   · a name asked for that the set does not hold, which renders an empty button
//   · a stroked drawing slipping in among the filled ones
//   · a viewBox that is not square, so one glyph reads smaller than its neighbours
//   · a glyph without a line drawing, which stays filled among the lines
//   · both drawings showing at once, or neither
//   · a script building a Font Awesome <i> of its own again
const fs = require('fs');
const path = require('path');
const { DIR, parseRules, matchSubject } = require('./cascade');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const theme = read('scripts/tt-theme.js');
const start = theme.indexOf('var GLYPHS = {'), end = theme.indexOf('\n  };', start);
const GLYPHS = new Function('return ' + theme.slice(start + 'var GLYPHS = '.length, end + 4) + ';')();
const glyph = new Function('GLYPHS', /function glyph\(name, style\) \{[\s\S]*?\n  \}/.exec(theme)[0] + '\nreturn glyph;')(GLYPHS);
const BRANDS = ['Github'];

console.log('\nThe set');
{
  const names = Object.keys(GLYPHS);
  ok('tt-theme.js carries a set of drawings', names.length >= 20, names.length);
  for (const n of names) {
    const [vb, svg] = GLYPHS[n];
    const p = vb.split(/\s+/).map(Number);
    ok(n + ': a square viewBox cropped to the drawing', p.length === 4 && p.every((x) => !isNaN(x)) && Math.abs(p[2] - p[3]) < 1e-9, vb);
    ok(n + ': filled, never stroked', !/stroke/.test(svg) && !/fill="none"/.test(svg) && /^<(path|rect|circle)\b/.test(svg), svg.slice(0, 60));
    const line = GLYPHS[n][2];
    if (BRANDS.includes(n)) ok(n + ': a brand mark, filled in both styles', line === undefined);
    else ok(n + ': a line drawing in strokes the group sets', typeof line === 'string' && /^<(path|circle|rect|line|polyline|polygon|ellipse)\b/.test(line) && !/stroke|fill="(?!currentColor")/.test(line), (line || '').slice(0, 60));
  }
  const out = glyph('Play');
  ok('glyph() draws in currentColor, so a glyph takes its control\'s ink', /^<svg class="tt-glyph" viewBox="0 0 24 24" fill="currentColor"/.test(out), out.slice(0, 90));
  ok('and hides it from a screen reader, which reads the control\'s own name', /aria-hidden="true"/.test(out) && /focusable="false"/.test(out));
  ok('an unknown name draws nothing rather than a broken image', glyph('Nope') === '');
  ok('glyph() is published for the area scripts', /glyph: glyph,/.test(theme));
  const tokens = read('sheets/TowerTorch.Tokens.css');
  ok('a glyph is as tall as the text of what holds it', /\.tt-glyph \{[^}]*width: 1em; height: 1em;[^}]*fill: currentColor;/.test(tokens));
}

console.log('\nEvery glyph carries both drawings');
{
  const out = glyph('Play');
  ok('glyph() carries the filled drawing and the line one, so a change of style needs no redraw',
    out.includes('<g class="tt-glyph-filled" transform="matrix(') && out.includes('>' + GLYPHS.Play[1] + '</g>') && out.includes(GLYPHS.Play[2] + '</g></svg>'));
  ok('the line group draws in strokes of the control\'s ink, as GlimStone\'s glyphArt() does',
    out.includes('<g class="tt-glyph-line" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + GLYPHS.Play[2] + '</g>'));
  // The matrix carries the corners of the filled drawing's own viewBox onto the 24-unit grid.
  const off = [];
  for (const n of Object.keys(GLYPHS).filter((k) => GLYPHS[k][2])) {
    const m = /matrix\(([^)]+)\)/.exec(glyph(n)), [a, b, c, d, e, f] = m[1].split(' ').map(Number), [x, y, w] = GLYPHS[n][0].split(' ').map(Number);
    const near = (u, v) => Math.abs(u - v) < 1e-3;
    if (!(b === 0 && c === 0 && near(a, d) && near(a * x + e, 0) && near(d * y + f, 0) && near(a * (x + w) + e, 24))) off.push(n);
  }
  ok('the filled drawing is scaled from its own viewBox onto the line set\'s grid', off.length === 0, off.join(' '));
  ok('a brand mark draws its filled drawing alone, in its own viewBox', glyph('Github') === '<svg class="tt-glyph" viewBox="' + GLYPHS.Github[0] + '" fill="currentColor" aria-hidden="true" focusable="false">' + GLYPHS.Github[1] + '</svg>');
  const filled = glyph('Play', 'filled'), line = glyph('Play', 'line');
  ok('a picture outside the page\'s sheets names a style and gets that drawing alone',
    filled === '<svg class="tt-glyph" viewBox="' + GLYPHS.Play[0] + '" fill="currentColor" aria-hidden="true" focusable="false">' + GLYPHS.Play[1] + '</svg>' &&
    /class="tt-glyph-line"/.test(line) && !/tt-glyph-filled/.test(line) && !line.includes(GLYPHS.Play[1]));
  const trash = new Function('glyph', /var TT_TRASH_SVG = [^\n]*/.exec(theme)[0] + '\nreturn TT_TRASH_SVG;')(glyph);
  ok('the trash can of the icon-only delete controls carries both drawings too, at its own 15px',
    /^<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"/.test(trash) && /tt-glyph-filled/.test(trash) && /tt-glyph-line/.test(trash) && !/class="tt-glyph"/.test(trash), trash.slice(0, 90));
}

console.log('\nThe root picks the drawing');
{
  const css = read('sheets/TowerTorch.Glyphs.css');
  const rules = parseRules(css, 'TowerTorch.Glyphs.css');
  // Whether a group of the given class is hidden under the given data-tt-glyphs.
  const hidden = (style, cls) => rules.some((r) => r.decls.some((d) => d.prop === 'display' && d.value === 'none') && r.selector.split(',').some((sel) => {
    const [root, subject] = sel.trim().split(/\s+/);
    return matchSubject(subject, { tag: 'g', classes: [cls], attrs: {}, states: {} }) === true &&
      matchSubject(root, { tag: 'html', classes: [], attrs: style ? { 'data-tt-glyphs': style } : {}, states: {} }) === true;
  }));
  ok('without a setting the filled drawing shows and the line one hides', !hidden(null, 'tt-glyph-filled') && hidden(null, 'tt-glyph-line'));
  ok('filled shows the filled drawing alone', !hidden('filled', 'tt-glyph-filled') && hidden('filled', 'tt-glyph-line'));
  ok('line shows the line drawing alone', hidden('line', 'tt-glyph-filled') && !hidden('line', 'tt-glyph-line'));
  ok('the rules hold with theming off, since TowerTorch\'s own controls wear their glyphs either way', !/tt-[a-z]+-on/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
  const others = fs.readdirSync(path.join(DIR, 'sheets')).filter((f) => f !== 'TowerTorch.Glyphs.css' && /tt-glyph-(filled|line)/.test(read('sheets/' + f)))
    .concat(fs.readdirSync(path.join(DIR, 'styles')).filter((f) => /tt-glyph-(filled|line)/.test(read('styles/' + f))));
  ok('no other sheet shows or hides a drawing', others.length === 0, others.join(' '));
  const page = read('TowerTorch.Glyphs.page'), at = /^Menu="Buttons:(\d+)"/m.exec(page);
  ok('the page is a Buttons hook, so its sheet loads on every page, ahead of the user\'s own files', !!at && +at[1] < +/^Menu="Buttons:(\d+)"/m.exec(read('TowerTorch.Custom.page'))[1]);
  const licence = path.join(DIR, 'scripts', 'LICENSE-lucide.txt');
  ok('Lucide\'s licence ships beside the drawings', fs.existsSync(licence) && /^ISC License/.test(fs.readFileSync(licence, 'utf8')) && /Lucide Icons and Contributors/.test(fs.readFileSync(licence, 'utf8')));
  ok('and the set names Lucide and its licence', /Lucide's \(ISC, LICENSE-lucide\.txt/.test(theme) && /from Lucide \(ISC\)/.test(read('scripts/settings.js')));
}

console.log('\nEvery name the scripts ask for is in the set');
{
  const files = ['scripts/docker.js', 'scripts/vms.js', 'scripts/header.js', 'scripts/settings.js', 'scripts/shares.js', 'scripts/tt-theme.js', 'scripts/sortreset.js', 'scripts/maintenance.js'];
  const asked = new Map();
  const patterns = [
    /\b(?:ttGlyph|glyph|ttGlyphEl)\("([A-Za-z]+)"/g,
    /\bactBtn(?:Off)?\((?:[^"()]*\? )?"([A-Za-z]+)"(?: : "([A-Za-z]+)")?/g,
    /\bfolderActBtn\([^\n]*?, (?:hsOn \? )?"([A-Za-z]+)"(?: : "([A-Za-z]+)")?, t\(/g,
    /\bglyph: "([A-Za-z]+)"/g,
    /\[q\[\d+ \+ off\], [^\n]*?, "([A-Za-z]+)"\]/g,
  ];
  for (const f of files) {
    const src = read(f);
    for (const re of patterns) { let m; while ((m = re.exec(src))) for (const g of m.slice(1)) if (g) asked.set(g, (asked.get(g) || new Set()).add(path.basename(f))); }
  }
  ok('the scan finds the glyphs the rows ask for', ['Play', 'Stop', 'Pause', 'More', 'Trash', 'Log', 'Refresh', 'Star', 'Warning'].every((n) => asked.has(n)), [...asked.keys()].join(' '));
  for (const [n, where] of asked) ok(n + ' (' + [...where].join(', ') + ') is in the set', n in GLYPHS);
}

// Starting and resuming are two meanings, so a paused container or VM never offers the start glyph.
console.log('\nResume and start wear their own glyphs');
{
  const docker = read('scripts/docker.js'), vms = read('scripts/vms.js');
  // A button, or an action of a row's bar, which names its key and whether it applies first.
  const BTN = String.raw`(?:actBtn\(|add\("\w+", [^,]+, )"([A-Za-z]+)", `;
  const resumes = [...docker.matchAll(new RegExp(BTN + String.raw`t\("resume"\)`, 'g')), ...vms.matchAll(new RegExp(BTN + String.raw`de \? "Fortsetzen"`, 'g'))].map((m) => m[1]);
  const starts = [...docker.matchAll(new RegExp(BTN + String.raw`t\("start"\)`, 'g')), ...vms.matchAll(new RegExp(BTN + String.raw`de \? "Starten"`, 'g'))].map((m) => m[1]);
  ok('every resume button wears Resume', resumes.length >= 3 && resumes.every((g) => g === 'Resume'), resumes.join(' '));
  ok('every start button wears Play', starts.length >= 2 && starts.every((g) => g === 'Play'), starts.join(' '));
  ok('in the "Alle Container" menu too', /\["startAll", "bulkStartAll", "Play"\]/.test(docker) && /\["resumeAll", "bulkResumeAll", "Resume"\]/.test(docker));
  ok('Resume is in the set', 'Resume' in GLYPHS);
}

console.log('\nNo script builds a Font Awesome glyph of its own');
{
  for (const f of ['scripts/docker.js', 'scripts/vms.js', 'scripts/header.js', 'scripts/settings.js', 'scripts/shares.js', 'scripts/plugins.js', 'scripts/settingsgrid.js', 'scripts/favorites.js']) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    const hits = code.split('\n').filter((l) => /["']fa fa-|className = ["']fa\b|\(["']i["'], ["']fa\b|class=["']fa\b/.test(l));
    ok(path.basename(f) + ': no <i class="fa ..."> is created', hits.length === 0, hits.map((l) => l.trim().slice(0, 90)).join(' | '));
  }
  const tokens = read('sheets/TowerTorch.Tokens.css');
  ok('CA\'s pin button wears GlimStone\'s Pin as a mask, not a Font Awesome codepoint', !/fontAwesome/i.test(tokens.replace(/\/\*[\s\S]*?\*\//g, '')) && /\.pinPopup::before \{[^}]*mask: url\("data:image\/svg\+xml;utf8,<svg [^"]*viewBox='2\.25 2\.5 15\.5 15\.5'><path d='M6 2\.5h8v2/.test(tokens));
  ok('the process window keeps the spinner that matches Unraid\'s', /\.tt-nchan-loader \.tt-nchan-fa \{/.test(read('sheets/TowerTorch.Header.css')));
}

// An emoji draws its own colours and shape, so it ignores the control's ink and every colour mode.
console.log('\nNo control wears an emoji');
{
  const docker = read('scripts/docker.js');
  ok('the move-to-folder button wears GlimStone\'s Folder', /btn\.innerHTML = ttGlyph\("Folder"\); btn\.setAttribute\("aria-label", t\("moveToFolder"\)\);/.test(docker));
  for (const f of ['scripts/docker.js', 'scripts/vms.js', 'scripts/header.js', 'scripts/settings.js', 'scripts/shares.js', 'scripts/plugins.js']) {
    const hits = read(f).split('\n').filter((l) => /el\("(button|span|a)", [^;]*"[^"]*[\u{1F300}-\u{1FAFF}]/u.test(l));
    ok(path.basename(f) + ': no emoji as a control\'s text', hits.length === 0, hits.map((l) => l.trim().slice(0, 90)).join(' | '));
  }
  // The text gear is a font's character, drawn in whatever shape and weight that font has.
  ok('the gear button wears GlimStone\'s Gear', /function makeGear\(extra\) \{[^\n]*g\.innerHTML = ttGlyph\("Gear"\);/.test(docker));
  ok('with a name of its own, since its picture is hidden from a screen reader', /function makeGear\(extra\) \{[^\n]*g\.setAttribute\("aria-label", tip\);/.test(docker));
  ok('so does the settings button in the gear menu', /var link = ttLabelled\(el\("a", "tt-btn tt-menu-settings"\), "Gear", /.test(docker));
  for (const f of ['scripts/docker.js', 'scripts/vms.js', 'scripts/header.js', 'scripts/settings.js', 'scripts/shares.js', 'scripts/plugins.js']) {
    const hits = read(f).split('\n').filter((l) => /"[^"\n]*⚙/.test(l));
    ok(path.basename(f) + ': no text gear in a string', hits.length === 0, hits.map((l) => l.trim().slice(0, 90)).join(' | '));
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
