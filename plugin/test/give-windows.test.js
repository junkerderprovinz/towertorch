// The Info tab's coffee, PayPal and crypto buttons open their windows in the page, the way
// ShipLog's and FireSquire's do: TowerTorch windows led by the provider's logo, Buy Me a Coffee's widget,
// PayPal's buttons under the house's own controls, and an address with a QR code per network.
// A middle or modified click still reaches the hosted page, and nothing from a payment provider
// loads before its window opens.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'towertorch', 'usr', 'local', 'emhttp', 'plugins', 'towertorch');
const read = (rel) => fs.readFileSync(path.join(DIR, rel), 'utf8');
const settings = read('scripts/settings.js'), give = read('scripts/give.js'), css = read('styles/give.css'), page = read('TowerTorch.page');

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? (pass++, console.log('  PASS  ' + name)) : (fail++, console.log('  FAIL  ' + name + (extra ? '  -> ' + extra : ''))); };

console.log('\nThe settings page loads the windows before the page that uses them');
{
  const at = (s) => page.indexOf(s);
  ok('give.js runs deferred before settings.js', at("scripts/give.js')?>\"></script>") > 0 && at("scripts/give.js')") < at("scripts/settings.js')") && /<script defer src="<\?autov\('\/plugins\/towertorch\/scripts\/give\.js'\)\?>"><\/script>/.test(page));
  ok('its sheet is linked with the page', /<link type="text\/css" rel="stylesheet" href="<\?autov\('\/plugins\/towertorch\/styles\/give\.css'\)\?>">/.test(page));
  ok('the QR library is vendored where give.js asks for it', fs.existsSync(path.join(DIR, 'vendor', 'qrcode.js')) && /s\.src = "\/plugins\/towertorch\/vendor\/qrcode\.js"/.test(give));
  ok('it offers the three windows', /window\.TTGive = \{ coffee: openCoffee, paypal: openPaypal, crypto: openCrypto \};/.test(give));
}

console.log('\nThe give buttons open them');
{
  const row = settings.slice(settings.indexOf('var give = el("div", "tt-rbtn-rows tt-set-give")'), settings.indexOf('cAbout.appendChild(give);'));
  ok('coffee, PayPal and crypto each name their window', /open: G\.coffee \}/.test(row) && /open: G\.paypal \}/.test(row) && /open: G\.crypto \}/.test(row));
  ok('each keeps its hosted page as its address', ['buymeacoffee.com/junkerderprovinz"', 'hosted_button_id=76FVV52TKXTUS"', 'github.io/junkerderprovinz/"'].every((u) => row.includes(u)));
  const btn = settings.slice(settings.indexOf('function readmeBtn(o)'), settings.indexOf('function downloadBugReport'));
  ok('a button with a window says so to assistive technology', /if \(o\.open\) \{\s*b\.setAttribute\("aria-haspopup", "dialog"\);/.test(btn));
  ok('a middle or modified click still opens the hosted page', /if \(e\.button \|\| e\.ctrlKey \|\| e\.metaKey \|\| e\.shiftKey \|\| e\.altKey\) return;/.test(btn));
  ok('a plain click opens the window and stays on the page', /e\.preventDefault\(\); e\.stopPropagation\(\);\s*o\.open\(b\);/.test(btn));
  ok('the buttons keep their look', !/tt-rbtn/.test(css));
}

console.log('\nThey are TowerTorch windows');
{
  ok('the window component carries them', /el\("div", "tt-win tt-dlg tt-give " \+ o\.cls\)/.test(give) && /window\.TTTheme\.modal\(win, \{ opener: o\.opener, focus: into, onDismiss:/.test(give));
  ok('every way out runs the window\'s own clean-up', /onDismiss: function \(\) \{ if \(o\.onClose\) o\.onClose\(\); h\.close\(\); \}/.test(give));
  ok('a window leads with its logo on a band in its colour', /var band = el\("div", "tt-give-band tt-give-band-" \+ o\.band\);/.test(give) && /band\.setAttribute\("aria-hidden", "true"\);/.test(give) && /\.tt-give-band \{[^}]*background: var\(--tt-give-tile\);[^}]*color: var\(--tt-give-tile-ink\);/.test(css));
  ok('Buy Me a Coffee and PayPal stand in their own lettering and colours', /logo: COFFEE_LOGO, tile: \[\"#ffdd00\", \"#0d0c22\"\]/.test(give) && /logo: PAYPAL_LOGO, tile: \[\"#ffffff\", \"#002991\"\]/.test(give) && /band\.style\.setProperty\(\"--tt-give-tile\", o\.tile\[0\]\);/.test(give));
  ok('the title is left to screen readers', /var title = el\("h2", "tt-give-drawn", o\.title\);/.test(give) && /\.tt-give-drawn \{[^}]*clip-path: inset\(50%\);/.test(css) && !/"tt-win-title", o\.title/.test(give));
  ok('the window goes straight to the giving, with no sentence in between', !/o\.appeal|o\.intro|Wirf deinem Ritter|Toss a (coin|currency)/.test(give) && !/tt-give-sub/.test(css));
  ok('on a short screen the band shrinks and on a very short one the title shows instead', /@media \(max-height: 928px\) \{[^@]*\.tt-give-band \{ min-height: 104px; \}/.test(css) && /@media \(max-height: 480px\) \{[^@]*\.tt-give-band \{ display: none; \}/.test(css));
  ok('the crypto band shows the picked coin in its colour', /band\.textContent = "";\s*band\.appendChild\(coinMark\(coin\.id\)\);\s*band\.style\.setProperty\("--tt-give-tile", coin\.tile\[0\]\);\s*band\.style\.setProperty\("--tt-give-tile-ink", coin\.tile\[1\]\);/.test(give));
  ok('the controls are spans the house makes pressable, out of reach of Unraid\'s button look', /function control\(cls, text\) \{ return window\.TTTheme\.pressable\(el\("span", cls, text\)\); \}/.test(give) && !/el\("button"/.test(give));
  ok('a picked option takes the accent, or its rainbow position', /var\(--tt-rb-c, var\(--tt-rbaccent, var\(--tt-accent, #FCC419\)\)\)/.test(css) && /C\.rbColor\(i, get\("tt\.accent", "#FCC419"\)\)/.test(give));
}

console.log('\nNothing from a provider loads before its window opens');
{
  const top = give.slice(0, give.indexOf('function openWindow'));
  ok('no outside script or frame at load', !/createElement\("(script|iframe)"\)|el\("iframe"\)/.test(top));
  ok('the coffee frame is the widget, the one page Buy Me a Coffee lets be framed', /f\.src = COFFEE_WIDGET;/.test(give) && /buymeacoffee\.com\/widget\/page\/junkerderprovinz/.test(give));
  ok('PayPal loads in its own namespace per kind of donation', /var ns = recurring \? "ttPaypalRecurring" : "ttPaypalOnce";/.test(give) && /s\.setAttribute\("data-namespace", ns\);/.test(give));
  ok('a one-off gift is marked as a donation', /category: "DONATION"/.test(give));
  ok('the free amount is the last segment', /AMOUNTS\.map\(function \(a\) \{ return \[a, a \+ " €"\]; \}\)\.concat\(\[\["other", otherLbl\]\]\)/.test(give) && /function amount\(\) \{ return preset === "other" \? parseAmount\(field\.value\) : preset; \}/.test(give));
  ok('picking it turns the segment into the field, with the currency after the number', /free\.hidden = id !== "other";/.test(give) && /if \(id === "other"\) field\.focus\(\);/.test(give) && /\.tt-give-free \{[^}]*position: absolute;/.test(css) && /\.tt-give-free-value::after \{ content: attr\(data-typed\);/.test(css));
  ok('a strip ends where its segments do, each as wide as the longest', /\.tt-give-seg \{[^}]*display: inline-grid; grid-auto-flow: column; grid-auto-columns: minmax\(max-content, 1fr\);[^}]*align-self: flex-start;/.test(css) && !/^\.tt-give-seg \{[^}]*[\s;]width: 100%/m.test(css));
  ok('a half-typed amount keeps PayPal from opening', /onClick: function \(d, actions\) \{ return amount\(\) \? actions\.resolve\(\) : actions\.reject\(\); \}/.test(give));
}

console.log('\nThe crypto window');
{
  ok('the code is black on white in every theme', /bg\.setAttribute\("fill", "#ffffff"\)/.test(give) && /path\.setAttribute\("fill", "#000000"\)/.test(give) && /\.tt-give-qr \{[^}]*background: #fff;/.test(css));
  ok('a new coin starts on its own first network', /coin = c; net = c\.networks\[0\]; show\(\);/.test(give));
  ok('the address is shown whole', /addr\.textContent = net\.address;/.test(give) && !/address\.slice|address\.substr/.test(give));
  ok('Lightning sits under Bitcoin with a name@domain address', /id: "btc".*networks: \[\{ name: "Bitcoin", address: BTC \}, \{ name: "Lightning", address: LN \}\]/.test(give) && /var LN = "([a-z0-9._-]+@[a-z0-9-]+(\.[a-z0-9-]+)+)";/.test(give));
  ok('XRP says no tag is needed', /address: XRP, notag: true/.test(give) && /note\.hidden = !net\.notag;/.test(give));
  ok('a coin mark wears its coin colour at rest and the tile ink when lit or picked', /b\.style\.setProperty\("--tt-give-mark", c\.rest \|\| c\.tile\[0\]\);/.test(give) && /\.tt-give-coinmark \{[^}]*color: var\(--tt-give-mark\);/.test(css) && /\.tt-give-coin:is\(:hover, :focus-visible, \[aria-selected="true"\]\) \.tt-give-coinmark \{ color: inherit; \}/.test(css));
  ok('XRP rests in white, since its near-black vanishes on the dark tile', /id: "xrp"[^}]*rest: "#ffffff"/.test(give));
  ok('a picked coin keeps its own colour, without the accent\'s halo', /\.tt-give \.tt-give-coin\[aria-selected="true"\] \{\s*background: var\(--tt-give-tile\); color: var\(--tt-give-tile-ink\);[^}]*box-shadow: var\(--tt-elev-accent\);/.test(css));
  ok('the code is 240px and gives up height on a short screen down to 128px', /\.tt-give \{ --tt-give-rest: \d+px; \}/.test(css) && /\.tt-give-qr \{[^}]*width: clamp\(128px, 100vh - var\(--tt-give-rest\), 240px\);[^}]*aspect-ratio: 1;/.test(css));
  ok('a picked network wears its coin\'s colour, like the coin above it', /nets\.style\.setProperty\("--tt-give-tile", coin\.tile\[0\]\);\s*nets\.style\.setProperty\("--tt-give-tile-ink", coin\.tile\[1\]\);/.test(give) && /\.tt-give \.tt-give-net\[aria-selected="true"\] \{\s*background: var\(--tt-give-tile\); color: var\(--tt-give-tile-ink\);[^}]*box-shadow: var\(--tt-elev-accent\);/.test(css) && !/hue\(chip, i\)/.test(give));
  ok('the coin tiles follow the label mode', /win\.setAttribute\("data-tt-give-labels", labelMode\(\)\);/.test(give) && /\[data-tt-give-labels="glyph"\] \.tt-give-tick \{ display: none; \}/.test(css));
}

console.log('\n' + (fail ? `FAILED  ${pass} passed, ${fail} failed` : `OK  ${pass} passed`));
process.exit(fail ? 1 : 0);
