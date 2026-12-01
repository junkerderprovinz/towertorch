// Every table head TowerTorch restyles is GlimStone's eyebrow: no fill, the meta size in the
// muted ink, in sentence case with no tracking of its own, and nothing but space between it and
// the rows. Main, Shares, Docker, Plugins and VMs read alike. What can quietly break it:
//   · one table keeping its own shade, weight or tracking, or Unraid's letter-spaced capitals
//   · Unraid's tablesorter fill or its rule line under the head row coming back through a rule
//     that outweighs TowerTorch's
//   · a head that the light themes leave too faint to read on white
//   · Unraid's 2.8rem line on a head td making the Main and Shares heads taller than the rest
const { candidates, tokens, resolve, cmp, PAGES } = require('./cascade');
const { contrast } = require('./colour');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

// Unraid's own head rules from default-base.css and default-dynamix.css, the ones that compete.
const UNRAID_HEAD = { name: 'unraid head rules', css: `
table.tablesorter thead tr { border-bottom: 1px solid #333; }
table.tablesorter thead tr th { font-weight: normal; font-size: 1.1rem; text-transform: uppercase; letter-spacing: 1px; color: #f2f2f2; background-color: #3a3a3a; padding: 8px 20px 8px 6px; }
table.tablesorter thead tr .tablesorter-headerAsc, table.tablesorter thead tr .tablesorter-headerDesc { background-color: #3a3a3a; }
table.unraid thead tr:first-child > td { font-size: 1.1rem; text-transform: uppercase; letter-spacing: 1px; background-color: #3a3a3a; }
table.unraid thead tr:last-child { border-bottom: 1px solid #333; }
table:where(:not(.unapi *)) thead td { line-height: 2.8rem; height: 2.8rem; white-space: nowrap; }
` };
const page = (p) => [UNRAID_HEAD].concat(PAGES[p]);
const winner = (pg, el, props) => {
  // Every head described here has text, so a rule for an empty cell never reaches it.
  const all = props.flatMap((p) => candidates(pg, el, p)).filter((c) => !/:empty/.test(c.selector));
  all.sort((a, b) => (a.important - b.important) || cmp(a.spec, b.spec) || (a.order - b.order));
  return all[all.length - 1];
};

const HEADS = [
  ['Docker', 'docker', { tag: 'th', classes: ['tablesorter-header'], inside: ['.tt-enh', '.tablesorter'], html: ['tt-docker-on', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['.tt-enh', '.tablesorter']],
  ['Plugins', 'docker', { tag: 'th', classes: ['tablesorter-header'], inside: ['.tt-plug', '#plugin_table', '.tablesorter'], html: ['tt-on-plugins', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['.tt-plug', '#plugin_table', '.tablesorter']],
  ['Plugins, the other tables', 'docker', { tag: 'th', classes: [], inside: ['.tt-plug-lite', '.tablesorter'], html: ['tt-on-plugins', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['.tt-plug-lite', '.tablesorter']],
  ['VMs', 'every', { tag: 'th', classes: ['tablesorter-header'], inside: ['#displaybox', '#kvm_table', '.tablesorter'], html: ['tt-vms-on', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['#displaybox', '#kvm_table', '.tablesorter']],
  ['Shares', 'every', { tag: 'td', classes: [], inside: ['#displaybox', '.share_status', '.unraid'], html: ['tt-shares-on', 'tt-on-shares', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['#displaybox', '.share_status', '.unraid']],
  ['Main', 'every', { tag: 'td', classes: [], inside: ['#displaybox', '.disk_status', '.unraid'], outside: ['.tr_last', '.tt-tr-void', '.array_status'], html: ['tt-shares-on', 'tt-on-main', 'tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['#displaybox', '.disk_status', '.unraid']],
  ['any other sortable table', 'every', { tag: 'th', classes: ['tablesorter-header'], inside: ['.tablesorter'], html: ['tt-header-on', 'tt-popups-on', 'tt-page-on'] }, ['.tablesorter']],
];

const dark = tokens(false), light = tokens(true);
// A head stands on the page or on a card, and under OLED the page is black.
const grounds = (m) => ['--tt-surface-base', '--tt-surface-1'].map((t) => resolve(`var(${t})`, m));
const lowest = (ink, gs) => Math.min(...gs.map((g) => contrast(ink, g)));

for (const [name, pg, el, ctx] of HEADS) {
  console.log('\n' + name);
  const sheets = page(pg);
  const bg = winner(sheets, el, ['background', 'background-color']);
  ok('no fill', !!bg && /^transparent$/.test(bg.value), bg && bg.sheet + ': ' + bg.selector + ' => ' + bg.value);
  const col = winner(sheets, el, ['color']);
  ok('the muted ink', !!col && col.value === 'var(--tt-text-dim, #8a8a8a)', col && col.sheet + ': ' + col.selector + ' => ' + col.value);
  const fs = winner(sheets, el, ['font-size']);
  ok('the meta size, 12px', !!fs && resolve(fs.value, dark) === '12px', fs && fs.selector + ' => ' + fs.value);
  const tt = winner(sheets, el, ['text-transform']), ls = winner(sheets, el, ['letter-spacing']);
  ok('sentence case, with no tracking of its own', !!tt && tt.value === 'none' && !!ls && /^(normal|var\(--tt-tracking-meta\))$/.test(ls.value), (tt && tt.sheet + ': ' + tt.selector + ' => ' + tt.value) + ' / ' + (ls && ls.value));
  const sh = winner(sheets, el, ['box-shadow']);
  ok('no shade under it', !sh || sh.value === 'none', sh && sh.selector + ' => ' + sh.value);
  const pb = winner(sheets, el, ['padding-bottom', 'padding']);
  ok('space under it sets it apart', !!pb && /^12px$/.test(pb.value), pb && pb.selector + ' => ' + pb.value);
  if (el.tag === 'td') {
    const lh = winner(sheets, el, ['line-height']), h = winner(sheets, el, ['height']);
    ok('as tall as the th heads: no 2.8rem line', !!lh && lh.value === 'normal' && !!h && h.value === 'auto', (lh && lh.selector + ' => ' + lh.value) + ' / ' + (h && h.value));
  }
  const row = { tag: 'tr', classes: [], inside: ctx.concat(['thead']), html: el.html };
  const b = winner(sheets, row, ['border', 'border-bottom']);
  ok('no line under the head row', !!b && /^(none|0|0px)$/.test(b.value), b && b.sheet + ': ' + b.selector + ' => ' + b.value);
  if (col) {
    const d = resolve(col.value, dark), l = resolve(col.value, light);
    const dr = lowest(d, grounds(dark).concat(['#000000'])), lr = lowest(l, grounds(light));
    ok('readable on the dark page, its cards and OLED black', dr >= 4.5, d + ' = ' + dr.toFixed(2) + ':1');
    ok('readable on the light page and its cards', lr >= 4.5, l + ' = ' + lr.toFixed(2) + ':1');
  }
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
