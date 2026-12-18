// GlimStone 5.2.3's picture palette in glim-art.css: on the dark ramp a picture's stone shade keeps
// more of the stone, so it does not melt into a window's surface, and on the light ramp the accent
// parts take the accent as it is, with a shade toward its ink rather than toward black.
// TowerTorch's transition badge sends out a ring instead of dimming its words.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };
// Every block a selector opens, joined, since a selector can stand in more than one place.
const block = (css, sel) => {
  const out = [];
  for (let i = css.indexOf(sel + ' {'); i >= 0; i = css.indexOf(sel + ' {', i + 1)) out.push(css.slice(i, css.indexOf('}', i)));
  return out.join('\n');
};

const art = read('styles/glim-art.css');
console.log('\nThe picture palette');
ok('on the dark ramp the stone shade keeps three quarters of the stone',
  /--art-stone-shade: color-mix\(in oklab, var\(--art-stone\) 75%, var\(--art-deep\)\)/.test(block(art, '\n.glim-art')));
ok('OLED keeps its own stone shade', /--art-stone-shade: color-mix\(in oklab, var\(--art-stone\) 70%, var\(--art-deep\)\)/.test(block(art, 'html[data-oled]:not(.Theme--white, .Theme--azure) .glim-art')));
ok('the light ramp keeps its stone shade toward the text', /--art-stone-shade: color-mix\(in oklab, var\(--art-stone\) 84%, var\(--art-cut\)\)/.test(block(art, '\nhtml:is(.Theme--white, .Theme--azure) .glim-art')));
const light = block(art, 'html.tt-popups-on:is(.Theme--white, .Theme--azure) .glim-art');
ok('on the light ramp the accent parts take the accent as it is', /--art-accent: var\(--tt-accent, #FCC419\);/.test(light), light);
ok('and their shade darkens toward the accent ink, not toward black',
  /--art-accent-shade: color-mix\(in oklab, var\(--tt-accent, #FCC419\), oklab\(from var\(--tt-accent-ink, #8a6a00\) calc\(l \* 0\.8\) a b\)\);/.test(light), light);

const docker = read('styles/docker.css');
console.log('\nThe transition badge');
const transient = block(docker, '.tt-badge-transient ');
ok('the transition badge keeps its words fully opaque', !/opacity/.test(transient) && !/@keyframes tt-badge-pulse/.test(docker));
ok('and sends out a ring in the warning colour', /animation: tt-badge-live /.test(transient) &&
  /@keyframes tt-badge-live \{\s*0% \{ box-shadow: 0 0 0 0 color-mix\(in oklab, var\(--tt-warn\) 55%, transparent\); \}\s*70%, to \{ box-shadow: 0 0 0 6px transparent; \}\s*\}/.test(docker));

console.log(`\n${fail ? 'FAILED' : 'OK'}  ${pass} passed${fail ? `, ${fail} failed` : ''}`);
process.exit(fail ? 1 : 0);
