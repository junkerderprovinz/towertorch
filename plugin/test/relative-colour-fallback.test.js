// A browser without relative colours, such as Firefox before 128, drops every token worked out
// from the tone or the accent, so each one needs a plain value in the @supports block at the end
// of the token sheet, for the same selector, or a card on such a browser turns clear.
const fs = require('fs');
const path = require('path');
const TOKENS = process.argv[2] || path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch', 'sheets', 'TowerTorch.Tokens.css');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const css = fs.readFileSync(TOKENS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const at = css.indexOf('@supports not (color: oklch(from red l c h))');
const main = at === -1 ? css : css.slice(0, at);
const fallback = at === -1 ? '' : css.slice(at);

// Every block's selector paired with the custom properties declared straight in it.
function declared(text) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text))) {
    const sel = m[1].trim().replace(/\s+/g, ' ').replace(/^.*\}\s*/, '');
    for (const d of m[2].matchAll(/(--tt-[\w-]+)\s*:\s*([^;]*)/g)) out.push({ sel, name: d[1], value: d[2].trim() });
  }
  return out;
}

const relative = declared(main).filter((d) => d.value.includes('(from '));
const plain = declared(fallback);
ok('the sheet has a block for browsers without relative colours', at !== -1);
ok('the tone and the accent shape some tokens', relative.length > 30, String(relative.length));
const missing = relative.filter((r) => !plain.some((p) => p.sel === r.sel && p.name === r.name));
ok('each of them has a plain value there, for the same selector', missing.length === 0, missing.map((r) => r.sel + ' ' + r.name).join(' | '));
ok('and no plain value is worked out from another colour', plain.every((p) => !p.value.includes('(from ')), plain.filter((p) => p.value.includes('(from ')).map((p) => p.name).join());
ok('the dark stone is GlimStone\'s for the default accent', plain.some((p) => p.sel === 'html' && p.name === '--tt-dark-base' && p.value === '#13100b'));

console.log((fail ? 'FAILED  ' : 'OK  ') + pass + ' passed' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
