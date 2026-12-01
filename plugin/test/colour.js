// Reads a CSS colour the way a browser computes it, for the tests that measure contrast: hex,
// rgb() and rgba(), oklch() and oklab() with or without a "from" colour and the calc(), min(),
// max() and clamp() inside them, color-mix() in srgb or oklab, and transparent. rgba() returns
// [r, g, b, a] with the channels in 0..255, clipped to sRGB as a browser paints them.

const NAMED = { transparent: [0, 0, 0, 0], white: [1, 1, 1, 1], black: [0, 0, 0, 1] };

const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function srgbToOklab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function oklabToSrgb([L, a, b]) {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
  return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    gam(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
}
const lchToLab = ([L, C, H]) => [L, C * Math.cos(H * Math.PI / 180), C * Math.sin(H * Math.PI / 180)];
function labToLch([L, a, b]) { const h = Math.atan2(b, a) * 180 / Math.PI; return [L, Math.hypot(a, b), h < 0 ? h + 360 : h]; }

// Splits on a separator at the top level, outside any parentheses.
function split(s, sep) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (depth === 0 && (sep === ' ' ? /\s/.test(ch) : ch === sep)) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function fn(s) { const m = /^([\w-]+)\(([\s\S]*)\)$/.exec(s.trim()); return m ? { name: m[1].toLowerCase(), body: m[2] } : null; }

// One channel of a relative colour: a number, a percentage, a channel keyword, or arithmetic.
function expr(src, env) {
  const toks = src.match(/\d*\.?\d+(?:e-?\d+)?%?|[a-z-]+\(|[a-z]+|[-+*/(),]/gi) || [];
  let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  function primary() {
    const t = next();
    if (t === '(') { const v = sum(); next(); return v; }
    if (t === '-') return -primary();
    if (/^[a-z-]+\($/i.test(t)) {
      const name = t.slice(0, -1).toLowerCase(), args = [];
      if (peek() !== ')') { args.push(sum()); while (peek() === ',') { next(); args.push(sum()); } }
      next();
      if (name === 'calc') return args[0];
      if (name === 'min') return Math.min(...args);
      if (name === 'max') return Math.max(...args);
      if (name === 'clamp') return Math.min(Math.max(args[1], args[0]), args[2]);
      throw new Error('colour.js cannot evaluate ' + name + '()');
    }
    if (/^[a-z]+$/i.test(t)) { if (t === 'none') return 0; if (!(t in env)) throw new Error('unknown channel ' + t); return env[t]; }
    if (t.endsWith('%')) return parseFloat(t) / 100 * (env['%'] || 1);
    return parseFloat(t);
  }
  function product() { let v = primary(); while (peek() === '*' || peek() === '/') { const op = next(); const w = primary(); v = op === '*' ? v * w : v / w; } return v; }
  function sum() { let v = product(); while (peek() === '+' || peek() === '-') { const op = next(); const w = product(); v = op === '+' ? v + w : v - w; } return v; }
  return sum();
}

// The colour as [r, g, b, a] with r, g and b in 0..1 and not yet clipped.
function parse(value) {
  const v = value.trim();
  const low = v.toLowerCase();
  if (low in NAMED) return NAMED[low].slice();
  let m = /^#([0-9a-f]{3,8})$/i.exec(v);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
    const n = (k) => parseInt(h.slice(k, k + 2), 16) / 255;
    return [n(0), n(2), n(4), h.length === 8 ? n(6) : 1];
  }
  const f = fn(v);
  if (!f) throw new Error('colour.js cannot read ' + v);
  if (f.name === 'rgb' || f.name === 'rgba') {
    const parts = f.body.includes(',') ? split(f.body, ',') : split(f.body.replace('/', ' / '), ' ').filter((p) => p !== '/');
    const ch = (p) => (p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p) / 255);
    const a = parts[3] == null ? 1 : (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]));
    return [ch(parts[0]), ch(parts[1]), ch(parts[2]), a];
  }
  if (f.name === 'oklch' || f.name === 'oklab') {
    let body = f.body.trim(), alpha = '1';
    const slash = split(body, '/');
    if (slash.length > 1) { body = slash[0]; alpha = slash[1]; }
    let parts = split(body, ' '), env = {};
    if (parts[0] === 'from') {
      const base = parse(parts[1]);
      const lab = srgbToOklab(base);
      if (f.name === 'oklch') { const [l, c, h] = labToLch(lab); env = { l, c, h, alpha: base[3] }; } else env = { l: lab[0], a: lab[1], b: lab[2], alpha: base[3] };
      parts = parts.slice(2);
    }
    const L = expr(parts[0], Object.assign({}, env, { '%': 1 }));
    const x = expr(parts[1], Object.assign({}, env, { '%': f.name === 'oklch' ? 0.4 : 0.4 }));
    const y = expr(parts[2], Object.assign({}, env, { '%': f.name === 'oklch' ? 360 : 0.4 }));
    const a = expr(alpha, Object.assign({}, env, { '%': 1 }));
    const lab = f.name === 'oklch' ? lchToLab([L, x, y]) : [L, x, y];
    return oklabToSrgb(lab).concat([a]);
  }
  if (f.name === 'color-mix') {
    const [space, one, two] = split(f.body, ',');
    const side = (s) => { const p = split(s, ' '); const pct = p.find((x) => /%$/.test(x)); return { c: parse(p.filter((x) => x !== pct).join(' ')), p: pct == null ? null : parseFloat(pct) / 100 }; };
    const A = side(one), B = side(two);
    let pa = A.p, pb = B.p;
    if (pa == null && pb == null) { pa = 0.5; pb = 0.5; } else if (pa == null) pa = 1 - pb; else if (pb == null) pb = 1 - pa;
    const sum = pa + pb, scale = Math.min(sum, 1); pa /= sum; pb /= sum;
    const alpha = A.c[3] * pa + B.c[3] * pb;
    const conv = /oklab/.test(space) ? (c) => srgbToOklab(c) : (c) => c.slice(0, 3);
    const back = /oklab/.test(space) ? oklabToSrgb : (c) => c;
    const ca = conv(A.c), cb = conv(B.c);
    // premultiplied, as CSS mixes
    const mixed = [0, 1, 2].map((k) => (alpha ? (ca[k] * A.c[3] * pa + cb[k] * B.c[3] * pb) / alpha : 0));
    return back(mixed).concat([alpha * scale]);
  }
  throw new Error('colour.js cannot read ' + f.name + '()');
}

function rgba(value) {
  const c = parse(value);
  return [0, 1, 2].map((k) => Math.round(Math.min(1, Math.max(0, c[k])) * 255)).concat([c[3]]);
}
// top laid over base, both [r, g, b, a] in 0..255, base taken as opaque
const over = (top, base) => [0, 1, 2].map((k) => top[k] * top[3] + base[k] * (1 - top[3])).concat([1]);
function luminance(c) { const l = (x) => lin(x / 255); return 0.2126 * l(c[0]) + 0.7152 * l(c[1]) + 0.0722 * l(c[2]); }
// The contrast of a foreground on a background, each laid over the ground below it.
function contrast(fg, bg, ground) {
  let b = typeof bg === 'string' ? rgba(bg) : bg;
  if (ground != null) b = over(b, typeof ground === 'string' ? rgba(ground) : ground);
  let f = typeof fg === 'string' ? rgba(fg) : fg;
  f = over(f, b);
  const x = luminance(f), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function oklabL(value) { return srgbToOklab(parse(value)).slice(0, 1)[0]; }

module.exports = { parse, rgba, over, luminance, contrast, oklabL };
