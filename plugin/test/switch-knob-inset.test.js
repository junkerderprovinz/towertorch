// Every switch TowerTorch draws keeps 3px of track on each side of its knob, off and on, the way
// GlimStone's does. Off, the knob is the theme's knob colour with its shadow; on, it takes the
// track's ink, and the track catches the light: the sheen on its fill and the halo round it, which
// the light engine leaves transparent until glow. The geometry is read from the sheets, rule by
// rule, since the knob is often a pseudo-element the cascade helper leaves out.
const fs = require('fs');
const path = require('path');
const { DIR, parseRules } = require('./cascade');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const sheets = {};
const rules = (f) => (sheets[f] = sheets[f] || parseRules(fs.readFileSync(path.join(DIR, f), 'utf8'), f));
// Every declaration of prop in the rules whose selector list holds sel, the last one winning.
function decl(f, sel, prop) {
  let v = null;
  for (const r of rules(f)) if (r.selector.split(',').map((x) => x.replace(/\s+/g, ' ').trim()).includes(sel)) for (const d of r.decls) if (d.prop === prop) v = d.value;
  return v;
}
const px = (v) => (v == null ? NaN : parseFloat(v));
const shift = (v) => { const m = /translateX\((-?[\d.]+)px\)/.exec(v || ''); return m ? parseFloat(m[1]) : 0; };

const SWITCHES = [
  { name: 'a window switch', f: 'styles/docker.css', track: '.tt-cb', on: '.tt-cb:checked', knob: '.tt-cb::before', knobOn: '.tt-cb:checked::before', halo: '.tt-cb:checked:not(:focus-visible)' },
  { name: 'the settings switch', f: 'styles/docker.css', track: '.tt-set-toggle', on: '.tt-set-toggle-on', knob: '.tt-set-knob', knobOn: '.tt-set-toggle-on .tt-set-knob', halo: '.tt-set-toggle-on:not(:focus-visible)' },
  { name: 'the autostart switch in the Docker list', f: 'styles/docker.css', track: '.tt-enh #docker_list .switch-button-background', on: '.tt-enh #docker_list .switch-button-background.checked', knob: '.tt-enh #docker_list .switch-button-background .switch-button-button', knobOn: '.tt-enh #docker_list .switch-button-background.checked .switch-button-button' },
  { name: 'its fast path on the bare checkbox', f: 'styles/docker.css', track: '.tt-enh #docker_list input.autostart.tt-noswitch', on: '.tt-enh #docker_list input.autostart.tt-noswitch:checked', knob: '.tt-enh #docker_list input.autostart.tt-noswitch::before', knobOn: '.tt-enh #docker_list input.autostart.tt-noswitch:checked::before' },
  { name: 'a switch in the container form', f: 'styles/docker.css', track: 'html.tt-docker-on.tt-on-addct .switch-button-background', on: 'html.tt-docker-on.tt-on-addct .switch-button-background.checked', knob: 'html.tt-docker-on.tt-on-addct .switch-button-background .switch-button-button', knobOn: 'html.tt-docker-on.tt-on-addct .switch-button-background.checked .switch-button-button' },
  { name: 'ShipLog\'s auto-update switch', f: 'styles/docker.css', track: 'html:where(.tt-docker-on) .sl-bubble .sl-au-track', on: 'html:where(.tt-docker-on) .sl-bubble .sl-au-cb:checked + .sl-au-track', knob: 'html:where(.tt-docker-on) .sl-bubble .sl-au-track::after', knobOn: 'html:where(.tt-docker-on) .sl-bubble .sl-au-cb:checked + .sl-au-track::after', halo: 'html:where(.tt-docker-on) .sl-bubble .sl-au-cb:checked:not(:focus-visible) + .sl-au-track' },
  { name: 'the autostart switch in the VM list', f: 'sheets/TowerTorch.VmTab.css', track: 'html.tt-vms-on #kvm_list .switch-button-background', on: 'html.tt-vms-on #kvm_list .switch-button-background.checked', knob: 'html.tt-vms-on #kvm_list .switch-button-background .switch-button-button', knobOn: 'html.tt-vms-on #kvm_list .switch-button-background.checked .switch-button-button' },
  { name: 'the autostart switch on a VM tile', f: 'sheets/TowerTorch.VmTab.css', track: 'html.tt-vms-on .tt-vmc .tt-set-toggle', on: 'html.tt-vms-on .tt-vmc .tt-set-toggle-on', knob: 'html.tt-vms-on .tt-vmc .tt-set-knob', knobOn: 'html.tt-vms-on .tt-vmc .tt-set-toggle-on .tt-set-knob' },
];

for (const s of SWITCHES) {
  console.log('\n' + s.name);
  const w = px(decl(s.f, s.track, 'width')), h = px(decl(s.f, s.track, 'height'));
  const kw = px(decl(s.f, s.knob, 'width')), kh = px(decl(s.f, s.knob, 'height'));
  const top = px(decl(s.f, s.knob, 'top')), left = px(decl(s.f, s.knob, 'left'));
  const onLeft = decl(s.f, s.knobOn, 'left') != null ? px(decl(s.f, s.knobOn, 'left')) : left + shift(decl(s.f, s.knobOn, 'transform'));
  ok('3px of track above and below the knob', top === 3 && h - kh - top === 3, `${h}px track, ${kh}px knob at ${top}px`);
  ok('3px of track before the knob while off', left === 3, left + 'px');
  ok('3px of track after the knob while on', w - kw - onLeft === 3, `${w}px track, ${kw}px knob at ${onLeft}px`);
  ok('off, the knob is the theme\'s knob with its shadow', /^var\(--tt-toggle-knob\)$/.test(decl(s.f, s.knob, 'background') || '') && /^var\(--tt-toggle-knob-shadow\)$/.test(decl(s.f, s.knob, 'box-shadow') || ''), decl(s.f, s.knob, 'background'));
  ok('on, it takes the ink of the track\'s colour', /var\(--tt-(rb-ct|rbaccent-text|accent-text)\b/.test(decl(s.f, s.knobOn, 'background') || ''), decl(s.f, s.knobOn, 'background'));
  const lit = s.halo || s.on;
  ok('on, the track catches the light', /var\(--tt-light-sheen-on\)/.test(decl(s.f, s.on, 'background-image') || '') && /var\(--tt-light-halo\)/.test(decl(s.f, lit, 'box-shadow') || ''), (decl(s.f, s.on, 'background-image') || '') + ' | ' + (decl(s.f, lit, 'box-shadow') || ''));
}

// The halo is a box-shadow, as the keyboard ring is, so the halo stands aside while a switch has
// the keys.
console.log('\nThe halo leaves the focus ring alone');
for (const s of SWITCHES.filter((x) => x.halo)) ok(s.name, /:not\(:focus-visible\)/.test(s.halo));

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
