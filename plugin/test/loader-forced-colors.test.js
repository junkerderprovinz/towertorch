// A Windows contrast theme drops every gradient and swaps every fill for a system colour. The
// spinner draws its arcs as conic gradients and its caps as fills, so there it keeps its own drawing
// in the theme's text colour, over the rainbow's hue animation and the reduced-motion hue as well.
const fs = require('fs');
const path = require('path');
const { DIR, parseRules, specificity, cmp } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const rules = parseRules(fs.readFileSync(path.join(DIR, 'sheets', 'TowerTorch.Tokens.css'), 'utf8'));
const sels = (r) => r.selector.split(',').map((s) => s.replace(/\s+/g, ' ').trim());
const decl = (r, prop) => (r.decls.find((d) => d.prop === prop) || {}).value;
const at = (pred) => rules.findIndex(pred);

const forced = at((r) => /forced-colors:\s*active/.test(r.media || '') && sels(r).includes('html.tt-rb-on .tt-loader'));
const r = rules[forced];
console.log('\nThe spinner in a contrast theme');
ok('a forced-colors rule reaches the rainbow spinner too', forced >= 0);
if (r) {
  ok('it keeps its own drawing', decl(r, 'forced-color-adjust') === 'none', decl(r, 'forced-color-adjust'));
  ok('in the theme\'s text colour', decl(r, '--tt-lc') === 'CanvasText', decl(r, '--tt-lc'));
  ok('with the hue animation off, which would set the colour over it', decl(r, 'animation') === 'none', decl(r, 'animation'));
  const hue = at((x) => !x.media && sels(x).includes('html.tt-rb-on .tt-loader') && /tt-load-rb/.test(decl(x, 'animation') || ''));
  const calm = at((x) => /prefers-reduced-motion/.test(x.media || '') && sels(x).includes('html.tt-rb-on .tt-loader'));
  ok('it comes after the rainbow\'s hue and the reduced-motion hue', hue >= 0 && calm >= 0 && forced > hue && forced > calm, [hue, calm, forced].join(' '));
  ok('with the same weight as both', cmp(specificity('html.tt-rb-on .tt-loader'), specificity(sels(r).find((s) => s === 'html.tt-rb-on .tt-loader'))) === 0);
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
