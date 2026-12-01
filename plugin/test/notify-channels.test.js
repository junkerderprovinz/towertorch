// The Notifications card draws the engine's channels with the house's notification card, the
// same file the other plugins draw. What can quietly break it:
//   · the proxy not forwarding one of the three calls, so the card loads, saves or tests nothing
//   · a save the engine refuses reading as saved, or one it took leaving the secrets unmasked
//   · an event of the engine the card does not offer, which a channel limited to some never gets
//   · the old Unraid switch and webhook field still standing beside the card
//   · the card loading again on every render, which would close an open window
const fs = require('fs');
const path = require('path');
const { DIR, PAGES, candidates, tokens, resolve } = require('./cascade');
const { contrast } = require('./colour');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

const settings = read('scripts/settings.js');
const start = settings.indexOf('  var NC_KINDS = ');
const end = settings.indexOf('    return notifyEl;\n  }\n', start);
if (start < 0 || end < 0) throw new Error('the notification card block is missing from settings.js');
const block = settings.slice(start, end) + '    return notifyEl;\n  }\n';

// The block on a stand-in page: the engine answers what the test says, the card records how it
// was mounted.
function page(lang, engine) {
  const calls = [], mounts = [], toasts = [];
  const window = {
    GlimNotifyMarks: { marks: {}, tiles: {} },
    GlimNotifyCard: { mount: (el, adapter, opts) => { mounts.push({ el, adapter, opts }); return {}; } },
    TTTheme: { toast: (text, kind) => toasts.push([text, kind]) },
  };
  const api = (method, p, body) => {
    calls.push([method, p, body]);
    return engine(method, p, body);
  };
  const el = (tag, cls) => ({ tag, className: cls || '' });
  const T = (d, e) => (lang === 'de' ? d : e);
  const card = new Function('window', 'api', 'el', 'T', 'de', block + '\nreturn notifyCard;')(window, api, el, T, lang === 'de');
  return { card, calls, mounts, toasts };
}
const masked = { channels: [{ id: 'gotify', kind: 'gotify', enabled: true, gotify: { url: 'https://gotify.example.org', token: '********' } }] };
const refuse = (e) => e;
const banned = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ';]');

(async () => {
  console.log('\nThe proxy forwards the three calls');
  for (const f of ['server/ttapi.php', 'server/api.php']) {
    const php = read(f);
    ok(f + ': the channels are read and saved', /'notify' => \['GET', 'PUT'\]/.test(php));
    ok(f + ': a test goes out by POST only', /'notifytest' => \['POST'\]/.test(php));
    ok(f + ': and reaches the engine\'s notify/test', /'notifytest' => 'notify\/test'/.test(php));
  }
  const allow = read('server/ttapi.php');
  const used = [...block.matchAll(/api\("([A-Z]+)", "([a-z]+)"/g)].map((m) => [m[1], m[2]]);
  ok('every call the card makes is in the proxy\'s allowlist', used.length === 3 &&
    used.every(([m, p]) => new RegExp("'" + p + "' => \\[[^\\]]*'" + m + "'").test(allow)), JSON.stringify(used));

  console.log('\nThe card gets the three calls');
  let p = page('en', () => Promise.resolve(masked));
  const view = p.card();
  ok('it mounts the house\'s card once, however often the page renders', p.mounts.length === 1 && p.card() === view && p.mounts.length === 1);
  const { adapter, opts } = p.mounts[0];
  const loaded = await adapter.load();
  ok('load reads the engine\'s channels, masked as they come', JSON.stringify(loaded) === JSON.stringify(masked.channels) && p.calls[0][0] === 'GET' && p.calls[0][1] === 'notify');

  let reads = 0;
  p = page('en', (m) => (m === 'PUT' ? Promise.resolve({ ok: true }) : (reads++, Promise.resolve(masked))));
  p.card();
  const list = [{ id: 'gotify', kind: 'gotify', enabled: false, gotify: { url: 'https://gotify.example.org', token: '********' } }];
  const saved = await p.mounts[0].adapter.save(list);
  ok('save sends the whole list in the kit\'s format', p.calls[0][0] === 'PUT' && p.calls[0][1] === 'notify' && JSON.stringify(p.calls[0][2]) === JSON.stringify({ channels: list }));
  ok('and a list the engine took comes back read again, masked', reads === 1 && JSON.stringify(saved) === JSON.stringify(masked.channels));

  const problems = [{ index: 0, channel: 'gotify', field: 'gotify.url', code: 'missing_field' }];
  p = page('en', (m) => (m === 'PUT' ? Promise.resolve({ ok: false, problems }) : Promise.resolve(masked)));
  p.card();
  let refused = await p.mounts[0].adapter.save(list).then(() => null, refuse);
  ok('a list the engine refuses comes back with the kit\'s problems for the card to place', refused && refused.code === 'invalid' && JSON.stringify(refused.problems) === JSON.stringify(problems), JSON.stringify(refused));
  p = page('en', () => Promise.reject(new Error('HTTP 502')));
  p.card();
  refused = await p.mounts[0].adapter.save(list).then(() => null, refuse);
  ok('an engine that does not answer says so, not that something is missing', refused && refused.code === 'engine', JSON.stringify(refused));
  refused = await p.mounts[0].adapter.load().then(() => null, refuse);
  ok('a load the engine cannot answer draws no list the card would save over', refused && refused.code === 'engine');

  p = page('en', () => Promise.resolve({ ok: false, code: 'timeout' }));
  p.card();
  const r = await p.mounts[0].adapter.test(list[0]);
  ok('test sends the one channel by POST and hands on the kit\'s code', p.calls[0][0] === 'POST' && p.calls[0][1] === 'notifytest' && p.calls[0][2] === list[0] && r.ok === false && r.code === 'timeout', JSON.stringify(r));
  p = page('en', () => Promise.resolve({ ok: true }));
  p.card();
  ok('a test that went through says so', (await p.mounts[0].adapter.test(list[0])).ok === true);

  console.log('\nThe card in TowerTorch\'s words');
  ok('it offers every kind of the kit but Healthchecks, since TowerTorch sends no pings',
    JSON.stringify(opts.kinds) === '["unraid","discord","slack","ntfy","gotify","matrix","apprise","smtp","webhook"]', JSON.stringify(opts.kinds));
  ok('it wears the services\' own marks and the page\'s buttons', opts.marks && opts.marks.marks && JSON.stringify(opts.classes) === '{"button":"tt-btn"}');
  const de = page('de', () => Promise.resolve(masked));
  de.card();
  const deOpts = de.mounts[0].opts;
  ok('in the page\'s language', opts.lang === 'en' && deOpts.lang === 'de' && opts.t.nc_add === 'Add a channel' && deOpts.t.nc_add === 'Kanal hinzufügen');
  deOpts.saved(true, deOpts.t.nc_saved_line);
  deOpts.saved(false, deOpts.t.nc_not_saved);
  ok('a save is told in the page\'s toast, a failed one as an error', JSON.stringify(de.toasts) === JSON.stringify([['Benachrichtigungen gespeichert', 'ok'], ['Nicht gespeichert', 'error']]), JSON.stringify(de.toasts));

  console.log('\nThe engine\'s events, each a box');
  const go = fs.readFileSync(path.join(__dirname, '..', '..', 'internal', 'monitor', 'notify.go'), 'utf8');
  const kinds = [...go.matchAll(/^\tKind\w+ += "([a-z._]+)"$/gm)].map((m) => m[1]);
  ok('the engine names its kinds', kinds.length >= 7, JSON.stringify(kinds));
  ok('the card offers every kind the engine sends, in its order', JSON.stringify(opts.events.map((e) => e.id)) === JSON.stringify(kinds), JSON.stringify(opts.events.map((e) => e.id)));
  ok('each with a label in both languages', opts.events.every((e, i) => e.label && deOpts.events[i].label && e.label !== deOpts.events[i].label), JSON.stringify(deOpts.events));
  const words = opts.events.map((e) => e.label).concat(deOpts.events.map((e) => e.label), Object.values(opts.t), Object.values(deOpts.t));
  ok('no label or word carries a dash or a semicolon', !words.some((w) => banned.test(w)), words.filter((w) => banned.test(w)).join(' | '));

  console.log('\nThe old controls are gone');
  ok('no Unraid switch of its own', !/Unraid-Benachrichtigungen", "Unraid notifications"/.test(settings));
  ok('no webhook field', !/tt-set-webhook/.test(settings) && !/"Webhook-URL"/.test(settings));
  ok('nothing writes the notify block of the config any more', !/saveNotify/.test(settings) && !/c\.notify = /.test(settings));
  ok('the card stands under the hub note', /c5\.appendChild\(hubNote\(\)\);\n\s*if \(notifyCard\(\)\) c5\.appendChild\(notifyCard\(\)\);/.test(settings));

  console.log('\nThe page loads the card before the settings');
  const pg = read('TowerTorch.page');
  const at = (f) => pg.indexOf(f);
  ok('its sheet is linked', /<link type="text\/css" rel="stylesheet" href="<\?autov\('\/plugins\/towertorch\/styles\/notify-card\.css'\)\?>">/.test(pg));
  ok('the marks, then the card, then settings.js, all deferred', at('scripts/notify-marks.js') > 0 && at('scripts/notify-marks.js') < at('scripts/notify-card.js') && at('scripts/notify-card.js') < at('scripts/settings.js') &&
    /<script defer src="<\?autov\('\/plugins\/towertorch\/scripts\/notify-card\.js'\)\?>"><\/script>/.test(pg) && /<script defer src="<\?autov\('\/plugins\/towertorch\/scripts\/notify-marks\.js'\)\?>"><\/script>/.test(pg));
  ok('where the marks come from ships beside them', fs.existsSync(path.join(DIR, 'marks', 'README.md')) && fs.existsSync(path.join(DIR, 'marks', 'LICENSE-dashboard-icons.txt')));

  console.log('\nIts look on the settings page');
  // The card's sheet loads after docker.css, and settings.js adds its own style last.
  const sheets = PAGES.settings.slice(0, -1).concat(['styles/notify-card.css'], PAGES.settings.slice(-1));
  const won = (html, prop) => ((candidates(sheets, { tag: 'div', classes: ['glim-nc'], attrs: {}, states: {}, html, inside: ['#tt-settings'] }, prop).pop()) || {}).value || '';
  for (const [mode, html] of [['dark', ['Theme--black', 'tt-popups-on']], ['light', ['Theme--white', 'tt-popups-on']], ['theming off', ['Theme--white']]]) {
    ok(mode + ': a row is a well on the second surface, its buttons a step above', /--tt-surface-2\b/.test(won(html, '--nc-sub')) && /--tt-surface-3\b/.test(won(html, '--nc-btn')), won(html, '--nc-sub') + ' / ' + won(html, '--nc-btn'));
    ok(mode + ': the switch is the theme\'s, on in the accent', /--tt-accent\b/.test(won(html, '--nc-on')) && /--tt-accent-text\b/.test(won(html, '--nc-on-ink')) && /--tt-toggle-track-off/.test(won(html, '--nc-track')) && /--tt-toggle-knob/.test(won(html, '--nc-knob')));
    ok(mode + ': a test\'s words lean on the light text of the dark card', won(html, '--nc-shade') === 'currentColor', won(html, '--nc-shade'));
  }
  for (const light of [false, true]) {
    const t = tokens(light);
    // The settings cards keep the dark ramp on the light themes.
    const dim = resolve(light ? 'var(--tt-dark-text-dim)' : 'var(--tt-text-dim)', t), well = resolve(light ? 'var(--tt-dark-2)' : 'var(--tt-surface-2)', t);
    ok((light ? 'light' : 'dark') + ': a row\'s quiet line reads at 4.5:1 on its well', contrast(dim, well) >= 4.5, contrast(dim, well).toFixed(2));
  }

  console.log(fail ? '\nFAIL  ' + fail + ' failed, ' + pass + ' passed' : '\nOK  ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
