/* TowerTorch: the theme helpers shared by every area script.
 *
 * Loaded on every page, synchronously, from TowerTorch.Tokens.page (Menu="Buttons:94"), so
 * window.TTTheme exists before any area script runs. The rainbow offset is one seed kept in
 * tt.rbseed, so every area starts the palette on the same hue and keeps it across reloads. Each
 * area keeps an identical local fallback, so a missed load order degrades instead of breaking.
 */
(function () {
  "use strict";
  if (window.TTTheme) return;

  // Older releases stored the settings under the cc prefixes, and tt.off and tt.charts, which stay
  // in the browser, under a prefix the engine mirrors. Renaming them here, first thing on every
  // page, keeps old names away from every other script. This block, the matching step in
  // towertorch.plg, currentNavKey in header.js and settings-survive-the-update.test.js go together
  // once those releases are gone.
  function currentKey(k) {
    return k === "tt.off" || k === "tt.charts" ? "towertorch." + k.slice(3) : k.replace(/^cc([a-z]*\.)/, "tt$1");
  }
  function renameOldKeys(ls) {
    var old = [];
    for (var i = 0; i < ls.length; i++) { if (currentKey(ls.key(i)) !== ls.key(i)) old.push(ls.key(i)); }
    old.forEach(function (k) {
      if (ls.getItem(currentKey(k)) === null) ls.setItem(currentKey(k), ls.getItem(k));
      ls.removeItem(k);
    });
  }
  function backupWithCurrentKeys(o) {
    var renamed = {};
    Object.keys(o || {}).forEach(function (k) { renamed[currentKey(k)] = o[k]; });
    return renamed;
  }
  try { renameOldKeys(localStorage); } catch (e) {}

  function g(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // A page that no longer renders can still be opened with ?towertorch=off, which holds the theming
  // master switch at off in this browser before any area script reads it. The engine's copy of the
  // settings never sees that, so ?towertorch=on hands the switch back to whatever the copy says.
  var safe = /[?&]towertorch=(off|on)(?:&|$)/.exec(location.search);
  if (safe && safe[1] === "off") s("towertorch.off", "1");
  if (safe && safe[1] === "on") { try { localStorage.removeItem("towertorch.off"); localStorage.removeItem("tt.theming"); } catch (e) {} }
  if (g("towertorch.off", "0") === "1") s("tt.theming", "0");

  // GlimStone's palette, the Carbon 30 steps once round the wheel: red, orange, Sunflower, green,
  // teal, blue, purple and magenta. Sunflower is the default accent, so one position always matches
  // it. A stored tt.rbpal replaces the whole set and is never rewritten.
  var RB = ["#FF8389", "#FF832B", "#FCC419", "#6FDC8C", "#3DDBD9", "#1D99F3", "#BE95FF", "#FF7EB6"];

  // Dark ink or white on a fill, whichever has the higher contrast ratio, and never under 4.5:1. On
  // the mid-tones where neither reaches it, the dark ink goes on toward black until it does, which
  // black always can. The fallbacks in the area scripts use the same formula.
  function idealText(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return "#fff";
    var n = parseInt(m[1], 16), lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255), w = 1.05 / (L + 0.05), g = 22;
    if (w > (L + 0.05) / (lin(g) + 0.05) && w >= 4.5) return "#fff";
    while ((L + 0.05) / (lin(g) + 0.05) < 4.5) g--;
    return "#" + ("0" + g.toString(16)).slice(-2).repeat(3);
  }
  // OKLab, where one lightness step gives every hue nearly the same contrast, as GlimStone's
  // oklab.ts has it. The sheet moves the accent onto the step itself; these give the same colours
  // to the checks below.
  function oklabOf(hex) {
    var n = parseInt(hex.slice(1), 16), lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var r = lin(n >> 16 & 255), g = lin(n >> 8 & 255), b = lin(n & 255);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
  }
  function srgbOf(c) {
    var l = Math.pow(c[0] + 0.3963377774 * c[1] + 0.2158037573 * c[2], 3), m = Math.pow(c[0] - 0.1055613458 * c[1] - 0.0638541728 * c[2], 3), q = Math.pow(c[0] - 0.0894841775 * c[1] - 1.291485548 * c[2], 3);
    var gamma = function (v) { return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
    return "#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q]
      .map(function (v) { return ("0" + Math.round(Math.min(1, Math.max(0, gamma(v))) * 255).toString(16)).slice(-2); }).join("").toUpperCase();
  }
  function darkenTo(hex, to) { var c = oklabOf(hex); return c[0] <= to ? hex.toUpperCase() : srgbOf([to, c[1] * to / c[0], c[2] * to / c[0]]); }
  function lightenTo(hex, to) { var c = oklabOf(hex); return c[0] >= to ? hex.toUpperCase() : srgbOf([to, c[1] * (1 - to) / (1 - c[0]), c[2] * (1 - to) / (1 - c[0])]); }
  // The accent read as text, a link or a line glyph has to reach 4.5:1 on the card of each ramp,
  // and on the accent's own 14% wash there. The sheet's OKLab step holds for every preset; a picked
  // colour that falls short gets an ink pushed toward black on the light ramp and toward white on
  // the dark one, as far as it needs and no further. --tt-accent-ink-light and
  // --tt-accent-ink-dark carry the result, and stay unset while the sheet's own step is enough.
  function accentInks(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return { light: "", dark: "" };
    var rgbOf = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    var lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var lum = function (c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); };
    var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var mix = function (a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); };
    var hex6 = function (c) { return "#" + c.map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join(""); };
    // halving finds the least step toward `to` that reaches 4.5:1 on `ground`
    var push = function (from, to, ground) {
      var lo = 0, hi = 1;
      for (var i = 0; i < 16; i++) { var mid = (lo + hi) / 2; if (ratio(mix(from, to, mid).map(Math.round), ground) >= 4.5) hi = mid; else lo = mid; }
      return hex6(mix(from, to, hi));
    };
    var acc = rgbOf(hex), white = [255, 255, 255], black = [0, 0, 0], darkCard = [38, 38, 38];
    var wash = function (card) { return mix(card, acc, 0.14).map(Math.round); };
    var reads = function (ink, card) { return Math.min(ratio(ink, card), ratio(ink, wash(card))) >= 4.5; };
    var light = rgbOf(darkenTo(hex, 0.5)), dark = rgbOf(lightenTo(hex, 0.74));
    return {
      light: reads(light, white) ? "" : push(light, black, wash(white)),
      dark: reads(dark, darkCard) ? "" : push(dark, white, wash(darkCard))
    };
  }
  // A filled control's hover is one step toward the ramp's text. On a mid-tone that step can take
  // the fill's own ink under 4.5:1, and there the hover steps away from the ink instead.
  function accentHovers(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return { light: "", dark: "" };
    var rgbOf = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    var lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var lum = function (c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); };
    var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var mix = function (a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); };
    var hex6 = function (c) { return "#" + c.map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join(""); };
    var fill = rgbOf(hex), ink = rgbOf(idealText(hex) === "#fff" ? "#ffffff" : idealText(hex));
    var away = lum(ink) > lum(fill) ? [0, 0, 0] : [255, 255, 255];
    var hover = function (text) { return ratio(ink, mix(fill, rgbOf(text), 0.15).map(Math.round)) >= 4.5 ? "" : hex6(mix(fill, away, 0.15)); };
    return { light: hover("#1c1c1c"), dark: hover("#e6e6e6") };
  }
  // A quiet button that rests on the raised hover step (--tt-hover-raised), such as a list row's
  // action on the lit row, fills with the accent under the pointer. A light accent can stand
  // within a hair of that step on the light ramp, and a deep one on the dark ramps. There the fill
  // moves in OKLab just far enough the way the ramp goes to stand 1.08:1 off it, keeping its hue
  // and its ink, as GlimStone's accentRaised() does.
  function accentRaised(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return { light: "", dark: "" };
    var lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var lum = function (h) { var n = parseInt(h.slice(1), 16); return 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255); };
    var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var c = oklabOf(hex);
    var raised = function (l) { return srgbOf([l, c[1] * 0.22, c[2] * 0.22]); };
    var step = function (grounds, to, end) {
      var clears = function (l) { return grounds.every(function (g) { return ratio(to(l), g) >= 1.08; }); };
      if (clears(c[0])) return "";
      var near = c[0], far = end;
      for (var i = 0; i < 16; i++) { var mid = (near + far) / 2; if (clears(mid)) far = mid; else near = mid; }
      return to(far);
    };
    return {
      light: step([raised(0.86)], function (l) { return darkenTo(hex, l); }, 0),
      dark: step([raised(0.41), raised(0.405)], function (l) { return lightenTo(hex, l); }, 1)
    };
  }
  function paintAccentInks(style, hex) {
    var k = accentInks(hex), h = accentHovers(hex), r = accentRaised(hex);
    [["--tt-accent-ink-light", k.light], ["--tt-accent-ink-dark", k.dark], ["--tt-accent-hover-light", h.light], ["--tt-accent-hover-dark", h.dark],
      ["--tt-accent-raised-light", r.light], ["--tt-accent-raised-dark", r.dark]].forEach(function (p) {
      if (p[1]) style.setProperty(p[0], p[1]); else style.removeProperty(p[0]);
    });
  }

  // tt.anim holds a GlimStone motion level, off, subtle or wild, and subtle when unset. The digits
  // stored before the levels had names, 0, 1 and 2, read as the same three, so nobody's choice is
  // lost; header.js rewrites them to the names.
  function motionLevel(v) {
    if (v === "off" || v === "0") return "off";
    if (v === "wild" || v === "2") return "wild";
    return "subtle";
  }

  // tt.badgeshape holds a GlimStone shape, round, soft or square, and soft when unset, GlimStone's
  // default. The names stored before, pill, rounded, square and circle, read as the nearest of the
  // three, so nobody's choice is lost; header.js rewrites them to the new names.
  function shapeName(v) {
    if (v === "round" || v === "pill" || v === "circle") return "round";
    if (v === "square") return "square";
    return "soft";
  }
  // One seed, picked at random once and kept in tt.rbseed, so seed % len gives the same rotation
  // in every area and on every reload.
  function rbSeed(len) {
    var v = parseInt(g("tt.rbseed", ""), 10);
    if (isNaN(v) || v < 0) { v = Math.floor(Math.random() * 9973); s("tt.rbseed", String(v)); } // prime modulus base
    return len > 0 ? (v % len) : 0;
  }

  // Flag mode reads tt.flagpal, otherwise the user's tt.rbpal, otherwise the given default.
  function palette(def) {
    try {
      if (g("tt.flagmode", "0") === "1") { var f = JSON.parse(g("tt.flagpal", "null")); if (f && f.length) return f; }
      var p = JSON.parse(g("tt.rbpal", "null")); if (p && p.length) return p;
    } catch (e) {}
    return def || RB;
  }

  // The colour of rainbow item i, or the plain accent when rainbow is off. Honours rotation
  // (tt.rainbowrot, default on) and the shared seed.
  function rbColor(i, accent, def) {
    if (g("tt.rainbow", "0") !== "1") return accent;
    var p = surfacePalette(palette(def), accent), off = g("tt.rainbowrot", "1") === "0" ? 0 : rbSeed(p.length);
    return p[((i % p.length) + off) % p.length];
  }

  // Rec-601 luma of a hex colour, 0-255, the measure the floors below were taken in.
  function lumOf(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return 255;
    var n = parseInt(m[1], 16);
    return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255);
  }

  // A near-black palette slot (the German flag's black stripe, a hand-picked #2a2a2a) paints an
  // invisible badge on TowerTorch's #161616 surfaces, so a slot below the floor is swapped for the
  // palette's brightest slot, or for the accent when the whole palette is dark. header.js's
  // popBadge delegates here.
  //
  // The floor of 28 was measured: 64 swapped the Algerian flag's #006233 (luma 63.3) and broke its
  // cycle, while 28 still catches #000000 and keeps dark flag colours such as navy #002868 (35.4)
  // that read fine with white text. floor is a parameter because a luminance tint lands at about
  // half the target's luma on a mid-bright icon, so the tint path passes LUM_FLOOR * 2.
  var LUM_FLOOR = 28;
  function liftDark(hex, accent, floor) {
    if (floor == null) floor = LUM_FLOOR;
    if (!hex) return hex;
    if (lumOf(hex) >= floor) return hex;
    var p = palette(), best = null, bl = -1;
    for (var k = 0; k < p.length; k++) { var L = lumOf(p[k]); if (L > bl) { bl = L; best = p[k]; } }
    return (best && bl >= floor) ? best : (accent || hex);
  }

  // The mirror of liftDark for Unraid's white and azure themes, where Tokens.css turns the
  // surfaces white and light grey: a near-white slot (a flag's white stripe) paints a badge with no
  // visible edge there, so a slot above 255 - floor is swapped for the palette's darkest slot, or
  // for the accent when the whole palette is light. The floor is liftDark's, mirrored, so the same
  // flag colours survive on either side. pal is the palette to search, the active one by default.
  function liftLight(hex, accent, floor, pal) {
    if (floor == null) floor = LUM_FLOOR;
    if (!hex) return hex;
    var ceil = 255 - floor;
    if (lumOf(hex) <= ceil) return hex;
    var p = pal || palette(), best = null, bl = 256;
    for (var k = 0; k < p.length; k++) { var L = lumOf(p[k]); if (L < bl) { bl = L; best = p[k]; } }
    return (best && bl <= ceil) ? best : (accent || hex);
  }
  function lightTheme() {
    var c = document.documentElement.classList;
    return c.contains("Theme--white") || c.contains("Theme--azure");
  }
  // The guard for the theme the page is in, for a colour that sits on TowerTorch's own surfaces.
  function liftSurface(hex, accent, floor) {
    return lightTheme() ? liftLight(hex, accent, floor) : liftDark(hex, accent, floor);
  }
  // The palette as the fills on a light theme need it, every near-white slot swapped as above, so
  // each area's palette reader covers its badges, buttons and hover stamps in one place. A dark
  // theme gets the palette as stored.
  function surfacePalette(p, accent) {
    if (!p || !lightTheme()) return p;
    return p.map(function (c) { return liftLight(c, accent, LUM_FLOOR, p); });
  }

  // A hue within 15 degrees of pure red, saturated enough to read as red rather than a grey.
  function isRed(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return false;
    var n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    var hi = Math.max(r, g, b), lo = Math.min(r, g, b);
    if (hi !== r || hi === 0 || (hi - lo) / hi < 0.3) return false;
    var h = (g - b) / (hi - lo) * 60;
    return h <= 15 && h >= -15;
  }
  // Palette slot i for a control that deletes something. A delete is never red, so a slot that
  // lands on red passes to the next one that is not, in a flag's palette as in the rainbow.
  function deleteSlot(pal, i) {
    for (var k = 0; k < pal.length; k++) { var c = pal[(i + k) % pal.length]; if (!isRed(c)) return c; }
    return pal[i % pal.length];
  }

  // Colour modes for the select replacements header.js does not paint: .tt-dsel (Docker form, TowerTorch
  // settings, .tt-pop windows), .tt-sel (share detail) and .tt-drop (the Startplan "Hängt ab von"
  // multi-select). It lives here because this is the only file loaded on every page. .tt-tsel is
  // left out because ttPaintRotate() rotates it together with the toggles around it, and a second
  // painter would fight it on every pass.
  var TT_SEL_WRAPS = ".tt-dsel, .tt-sel";
  var TT_SEL_PANELS = ".tt-dsel-panel, .tt-sel-panel, .tt-drop";
  var TT_SEL_OPTS = ".tt-dsel-opt, .tt-sel-opt, .tt-drop-it";
  function paintSelects(root) {
    try {
      var scope = (root && root.querySelectorAll) ? root : document;
      // With rainbow or theming off the stamps are removed, so the sheets' var(--tt-rb-c,
      // var(--tt-rbaccent, <area accent>)) chain falls back to the accent. Flag mode comes in
      // through rbColor()'s palette().
      var on = g("tt.theming", "1") !== "0" && g("tt.rainbow", "0") === "1";
      var i, n, c;
      var wraps = scope.querySelectorAll(TT_SEL_WRAPS);
      for (i = 0; i < wraps.length; i++) {
        if (!on) { wraps[i].style.removeProperty("--tt-rb-c"); wraps[i].style.removeProperty("--tt-rb-ct"); continue; }
        c = rbColor(i, null);   // guarded by `on`, so this never returns the null accent
        wraps[i].style.setProperty("--tt-rb-c", c); wraps[i].style.setProperty("--tt-rb-ct", idealText(c));
      }
      // A dropdown wears one colour on its hovered and chosen option (GlimStone, "Under rainbow").
      // A panel inside a stamped wrapper inherits the wrapper's; a .tt-drop has no wrapper and
      // takes a slot of its own.
      var panels = scope.querySelectorAll(TT_SEL_PANELS);
      for (var p = 0; p < panels.length; p++) {
        var opts = panels[p].querySelectorAll(TT_SEL_OPTS);
        for (n = 0; n < opts.length; n++) { opts[n].style.removeProperty("--tt-rb-c"); opts[n].style.removeProperty("--tt-rb-ct"); }
        if (!on || panels[p].closest(TT_SEL_WRAPS)) { panels[p].style.removeProperty("--tt-rb-c"); panels[p].style.removeProperty("--tt-rb-ct"); continue; }
        c = rbColor(wraps.length + p, null);
        panels[p].style.setProperty("--tt-rb-c", c); panels[p].style.setProperty("--tt-rb-ct", idealText(c));
      }
    } catch (e) {}
  }

  // GlimStone rule 14: a closed select field with focus steps through its values with the scroll
  // wheel (reference/selectScroll.ts). It lives here because this file loads on every page.
  // .tt-tsel (header.js), .tt-dsel (docker.js form, TowerTorch settings, .tt-pop) and .tt-sel (share
  // detail) keep a hidden <select> as their value, so a wheel step changes its selectedIndex.
  // .tt-drop is left out: it has no closed field, only a text input holding a comma list with no
  // next value to step to.
  //
  // The handler acts only over a closed widget that has the focus, from a click or from Tab, so a
  // page with a dropdown on every row can scroll past them without changing one, and an open panel
  // scrolls as before. It calls preventDefault only when the value changed, so a disabled or
  // single-option field still lets the page scroll. It clamps at the ends like the arrow keys in
  // settings.js moveSel and header.js ttTselMove, and it commits through the same path as an option
  // click (selectedIndex, a bubbling change event, then a resync), so the host page's inline
  // onchange handlers fire.
  var TT_SEL_WHEEL = ".tt-tsel, .tt-dsel, .tt-sel";
  var selSyncFns = [];
  // Each family registers the sync its click handler calls, because they differ: .tt-tsel
  // re-inserts a locale flag and rebuilds when the option count changes. A family that registers
  // nothing falls back to ttSelMirror.
  function registerSelectSync(fn) { if (typeof fn === "function" && selSyncFns.indexOf(fn) < 0) selSyncFns.push(fn); }
  // Repaints the trigger label and each chip's selected and disabled state. All three families
  // share the .tt-X-trigger and .tt-X-opt[data-i] markup.
  function ttSelMirror(wrap, sel) {
    try {
      var t = wrap.querySelector(".tt-tsel-trigger, .tt-dsel-trigger, .tt-sel-trigger");
      var label = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : "";
      if (t && t.textContent !== label) t.textContent = label;
      var opts = wrap.querySelectorAll(".tt-tsel-opt, .tt-dsel-opt, .tt-sel-opt");
      for (var i = 0; i < opts.length; i++) {
        var o = sel.options[+opts[i].getAttribute("data-i")]; if (!o) continue;
        opts[i].classList.toggle("is-selected", o.selected);
        opts[i].classList.toggle("is-disabled", !!o.disabled);
        opts[i].setAttribute("aria-selected", o.selected ? "true" : "false");
      }
    } catch (e) {}
  }
  // Next selectable index in dir, skipping disabled options and clamped at both ends. Returns the
  // current index when there is nowhere to go.
  function nextSelIndex(sel, dir) {
    var n = sel.options.length, i = sel.selectedIndex;
    if (n < 2) return i;
    if (i < 0) return dir > 0 ? 0 : n - 1;
    for (var k = i + dir; k >= 0 && k < n; k += dir) { if (!sel.options[k].disabled) return k; }
    return i;
  }
  function wheelStepSelect(wrap, dir) {
    var sel = wrap.querySelector("select");
    if (!sel || sel.disabled || sel.multiple) return false;
    var i = nextSelIndex(sel, dir);
    if (i === sel.selectedIndex) return false;
    sel.selectedIndex = i;
    sel.dispatchEvent(new Event("change", { bubbles: true }));   // the host's inline onchange chain
    var painted = false;
    for (var k = 0; k < selSyncFns.length; k++) { try { if (selSyncFns[k](sel, wrap) === true) painted = true; } catch (e) {} }
    if (!painted) ttSelMirror(wrap, sel);
    // the freshly-selected chip has to wear the mode colour like every other one (rule 9)
    try { paintSelects(wrap); } catch (e2) {}
    return true;
  }
  function bindSelectWheel() {
    if (window.__ttSelWheel || !document || typeof document.addEventListener !== "function") return;
    window.__ttSelWheel = true;
    // Not passive, so a handled step can stop the page from scrolling underneath it.
    document.addEventListener("wheel", function (e) {
      try {
        if (e.ctrlKey || e.metaKey || e.altKey) return;               // browser zoom and OS gestures
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest(".tt-tsel-panel, .tt-dsel-panel, .tt-sel-panel, .tt-drop")) return;
        var wrap = t.closest(TT_SEL_WHEEL);
        if (!wrap || wrap.classList.contains("tt-open") || !wrap.contains(document.activeElement)) return;
        if (wrap.classList.contains("tt-tsel-disabled") || wrap.classList.contains("tt-dsel-disabled") || wrap.classList.contains("tt-sel-disabled")) return;
        var dy = e.deltaY || 0, dx = e.deltaX || 0;
        var d = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
        if (!d) return;
        if (wheelStepSelect(wrap, d > 0 ? 1 : -1)) e.preventDefault();
      } catch (e3) {}
    }, { passive: false, capture: true });
  }
  bindSelectWheel();

  // Google Fonts for the server-name wordmark as [family, generic fallback], loaded on demand so
  // they render on any client. loadGFonts merges all families into one <link>, so the header (one
  // family) and the settings dropdown (all of them, for the previews) do not overwrite each other.
  var GFONTS = [
    ["Anton", "sans-serif"], ["Archivo Black", "sans-serif"], ["Audiowide", "sans-serif"], ["Bebas Neue", "sans-serif"],
    ["Bitter", "serif"], ["Comfortaa", "sans-serif"], ["Cormorant Garamond", "serif"], ["Fredoka", "sans-serif"],
    ["Inter", "sans-serif"], ["Lato", "sans-serif"], ["Lobster", "cursive"], ["Merriweather", "serif"],
    ["Montserrat", "sans-serif"], ["Nunito", "sans-serif"], ["Orbitron", "sans-serif"], ["Oswald", "sans-serif"],
    ["Outfit", "sans-serif"], ["Pacifico", "cursive"], ["Playfair Display", "serif"], ["Poppins", "sans-serif"],
    ["Quicksand", "sans-serif"], ["Righteous", "sans-serif"], ["Roboto", "sans-serif"], ["Rubik", "sans-serif"],
    ["Russo One", "sans-serif"], ["Sora", "sans-serif"], ["Teko", "sans-serif"], ["Work Sans", "sans-serif"]
  ];
  function loadGFonts(fams) {
    try {
      if (!fams || !fams.length) return;
      var link = document.getElementById("tt-gfonts");
      var have = (link && link.dataset.fams) ? link.dataset.fams.split("|") : [];
      fams.forEach(function (f) { if (f && have.indexOf(f) < 0) have.push(f); });
      if (!have.length) return;
      have.sort();
      var href = "https://fonts.googleapis.com/css2?" + have.map(function (f) { return "family=" + f.replace(/ /g, "+") + ":wght@400;700"; }).join("&") + "&display=swap";
      if (!link) { link = document.createElement("link"); link.id = "tt-gfonts"; link.rel = "stylesheet"; (document.head || document.documentElement).appendChild(link); }
      if (link.getAttribute("href") !== href) link.setAttribute("href", href);
      link.dataset.fams = have.join("|");
    } catch (e) {}
  }
  // primaryFamily("\"Montserrat\",sans-serif") -> "Montserrat"; used to tell if a chosen brand font is a GFONT.
  function primaryFamily(css) { var m = /^\s*(?:"([^"]+)"|'([^']+)'|([^,]+))/.exec(String(css || "")); return (m ? (m[1] || m[2] || m[3] || "") : "").trim(); }

  // The (i) info bubble for every area script, after reference/tooltip.ts infoIcon(). The glyph is
  // an outline ring, the one exception the "Icon glyphs" section allows, because the ring is the
  // letter i set in a circle and filling it leaves a meaningless disc. The markup matches BombVault's
  // InfoBubble.tsx: r=7, stroke-width 1.3, dot r=0.9, and a round-capped <path> for the stem, since
  // a <rect>'s rx rounds the ends differently. It is neutral, not accent: the sheets resolve
  // currentColor to var(--txt). The text goes into data-tip and is rendered by header.js's
  // body-level #tt-tipfloat, because any overflow:hidden ancestor would clip a local child.
  var TT_INFO_SVG = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.3" /><circle cx="8" cy="4.6" r="0.9" fill="currentColor" /><path d="M8 7v4.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" /></svg>';
  function infoIcon(tip) {
    var s = document.createElement("span");
    s.className = "tt-info";
    s.innerHTML = TT_INFO_SVG;
    if (tip) { s.setAttribute("data-tip", tip); s.setAttribute("aria-label", tip); }
    s.setAttribute("tabindex", "0");   // rule 8: reachable by keyboard, so focus opens it like hover does
    return s;
  }

  // GlimStone's glyph set (glyphs.json and glyphs-line.json), for every glyph TowerTorch draws on its
  // own controls and on Unraid's buttons; Unraid's own icons keep their Font Awesome. Each entry is the
  // square viewBox cropped to the filled drawing's ink, so every glyph fills its box alike, the filled
  // drawing, and the line drawing on its 24-unit grid. Filled sources: Streamline Core Solid, free set
  // (CC BY 4.0), Tabler Icons (MIT), Material Design Icons (Apache 2.0) for Save, and drawings made for
  // GlimStone, BombVault and KnightLoader. Shield, the outline of IconShieldOn, is drawn for
  // TowerTorch, and so is ShieldAlert, that outline with an exclamation mark cut out where
  // IconShieldOn has its check. Star is Tabler's filled star, which the Favorites tab already wears,
  // and Containers and Github are the Simple Icons whale and mark (CC0). Every line drawing is
  // Lucide's (ISC, LICENSE-lucide.txt beside this script), the one GlimStone gives the glyph's name,
  // and for the glyphs GlimStone lacks: Resume is step-forward, Shield shield, ShieldAlert
  // shield-alert, ViewList layout-list and ViewGrid layout-grid. Github is a brand mark and stays
  // filled in both styles.
  var GLYPHS = {
    "ExternalLink": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 2 2.5 2a0.5 0.5 0 0 0 -0.5 0.5l0 9a0.5 0.5 0 0 0 0.5 0.5l9 0a0.5 0.5 0 0 0 0.5 -0.5L12 7a1 1 0 1 1 2 0l0 4.5a2.5 2.5 0 0 1 -2.5 2.5l-9 0A2.5 2.5 0 0 1 0 11.5l0 -9A2.5 2.5 0 0 1 2.5 0L7 0a1 1 0 0 1 0 2ZM9.538 0.309A0.5 0.5 0 0 1 10 0l3.5 0a0.5 0.5 0 0 1 0.5 0.5L14 4a0.5 0.5 0 0 1 -0.854 0.354L12.104 3.31 7.707 7.707a1 1 0 0 1 -1.414 -1.414l4.396 -4.397L9.646 0.854a0.5 0.5 0 0 1 -0.108 -0.545Z"/>', '<path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />'],
    "Gear": ["-0.001 0 14 14", '<path fill-rule="evenodd" d="m5.557 0.69 -0.463 1.195 -1.594 0.904 -1.27 -0.194a1.077 1.077 0 0 0 -1.078 0.528l-0.43 0.754a1.077 1.077 0 0 0 0.086 1.217l0.807 1.001v1.81L0.83 8.906a1.077 1.077 0 0 0 -0.086 1.217l0.43 0.754a1.077 1.077 0 0 0 1.078 0.528l1.27 -0.194 1.573 0.904 0.463 1.196a1.076 1.076 0 0 0 1 0.689h0.905a1.076 1.076 0 0 0 1.002 -0.69l0.463 -1.195 1.572 -0.904 1.27 0.194a1.077 1.077 0 0 0 1.078 -0.528l0.43 -0.754a1.077 1.077 0 0 0 -0.086 -1.217l-0.807 -1.001v-1.81l0.786 -1.001a1.077 1.077 0 0 0 0.086 -1.217l-0.43 -0.754a1.076 1.076 0 0 0 -1.078 -0.528l-1.27 0.194 -1.573 -0.904L8.443 0.689A1.077 1.077 0 0 0 7.442 0h-0.884a1.077 1.077 0 0 0 -1.001 0.69ZM7 9.25a2.25 2.25 0 1 0 0 -4.5 2.25 2.25 0 0 0 0 4.5Z"/>', '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />'],
    "Folder": ["0 0 14 14", '<path d="M6.12675 0.805269c-0.2708 -0.205804 -0.60343 -0.313418 -0.9433 -0.305333H1.5c-0.39782 0 -0.779356 0.158035 -1.06066 0.43934C0.158035 1.22058 0 1.60211 0 1.99994v9.99996c0 0.3979 0.158035 0.7794 0.43934 1.0607 0.281304 0.2813 0.66283 0.4393 1.06066 0.4393h11c0.3978 0 0.7794 -0.158 1.0607 -0.4393S14 12.3978 14 11.9999V3.99994c0 -0.39783 -0.158 -0.77936 -0.4393 -1.06066 -0.2813 -0.28131 -0.6629 -0.43934 -1.0607 -0.43934H6.89039l-0.21495 -0.85979c-0.08224 -0.33249 -0.27599 -0.62762 -0.54869 -0.834881Z"/>', '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />'],
    "ViewList": ["0.5 0.5 13 13", '<path d="M1.3 0.5H2.7A0.8 0.8 0 0 1 3.5 1.3V2.7A0.8 0.8 0 0 1 2.7 3.5H1.3A0.8 0.8 0 0 1 0.5 2.7V1.3A0.8 0.8 0 0 1 1.3 0.5ZM6 0.9L12.4 0.9A1.1 1.1 0 0 1 12.4 3.1L6 3.1A1.1 1.1 0 0 1 6 0.9ZM1.3 5.5H2.7A0.8 0.8 0 0 1 3.5 6.3V7.7A0.8 0.8 0 0 1 2.7 8.5H1.3A0.8 0.8 0 0 1 0.5 7.7V6.3A0.8 0.8 0 0 1 1.3 5.5ZM6 5.9L12.4 5.9A1.1 1.1 0 0 1 12.4 8.1L6 8.1A1.1 1.1 0 0 1 6 5.9ZM1.3 10.5H2.7A0.8 0.8 0 0 1 3.5 11.3V12.7A0.8 0.8 0 0 1 2.7 13.5H1.3A0.8 0.8 0 0 1 0.5 12.7V11.3A0.8 0.8 0 0 1 1.3 10.5ZM6 10.9L12.4 10.9A1.1 1.1 0 0 1 12.4 13.1L6 13.1A1.1 1.1 0 0 1 6 10.9Z" />', '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /><path d="M14 4h7" /><path d="M14 9h7" /><path d="M14 15h7" /><path d="M14 20h7" />'],
    "ViewGrid": ["0 0 14 14", '<path d="M1.5 0H4.5A1.5 1.5 0 0 1 6 1.5V4.5A1.5 1.5 0 0 1 4.5 6H1.5A1.5 1.5 0 0 1 0 4.5V1.5A1.5 1.5 0 0 1 1.5 0ZM9.5 0H12.5A1.5 1.5 0 0 1 14 1.5V4.5A1.5 1.5 0 0 1 12.5 6H9.5A1.5 1.5 0 0 1 8 4.5V1.5A1.5 1.5 0 0 1 9.5 0ZM1.5 8H4.5A1.5 1.5 0 0 1 6 9.5V12.5A1.5 1.5 0 0 1 4.5 14H1.5A1.5 1.5 0 0 1 0 12.5V9.5A1.5 1.5 0 0 1 1.5 8ZM9.5 8H12.5A1.5 1.5 0 0 1 14 9.5V12.5A1.5 1.5 0 0 1 12.5 14H9.5A1.5 1.5 0 0 1 8 12.5V9.5A1.5 1.5 0 0 1 9.5 8Z" />', '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />'],
    "Pencil": ["-0.002 -0.001 14.001 14.001", '<path d="M10.715 -0.000976562c-0.1998 0 -0.3976 0.039922962 -0.5818 0.117424562 -0.18301 0.07702 -0.34892 0.18961 -0.48808 0.331228L1.40732 8.64549c-0.06116 0.06086 -0.10553 0.13651 -0.12879 0.21959L0.0185299 13.3651c-0.0487051 0.1739 0.0001992 0.3606 0.1279281 0.4884 0.12773 0.1277 0.314422 0.1766 0.488369 0.1279l4.500003 -1.26c0.08308 -0.0233 0.15873 -0.0677 0.21959 -0.1288l8.19768 -8.2377 0.0014 -0.00135c0.1399 -0.13917 0.251 -0.30459 0.3269 -0.48679 0.0762 -0.18278 0.1154 -0.37884 0.1154 -0.57686 0 -0.19802 -0.0392 -0.39408 -0.1154 -0.57687 -0.0759 -0.1822 -0.187 -0.34763 -0.3269 -0.48679l-0.0014 -0.00134L11.7859 0.448721c-0.1393 -0.14211 -0.3056 -0.255064 -0.4891 -0.332273 -0.1842 -0.0775016 -0.382 -0.117424562 -0.5818 -0.117424562Z"/>', '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />'],
    "Refresh": ["0.128 0.252 13.745 13.745", '<path fill-rule="evenodd" d="M5.35099 1.00245c0 -0.303349 -0.18273 -0.576826 -0.46299 -0.692912 -0.28026 -0.116085 -0.60284 -0.051918 -0.81734 0.16258L1.67164 2.87114c-0.2929 0.29289 -0.2929 0.76777 0 1.06066l2.39902 2.39902c0.2145 0.2145 0.53708 0.27867 0.81734 0.16258 0.28026 -0.11608 0.46299 -0.38956 0.46299 -0.69291V4.40137h1.64902c2.0976 0 3.79809 1.70045 3.79809 3.79805 0 2.09758 -1.70049 3.79808 -3.79809 3.79808S3.20197 10.297 3.20197 8.19942c0 -0.55229 -0.44772 -1 -1 -1 -0.55229 0 -1 0.44771 -1 1 0 3.20218 2.59587 5.79808 5.79804 5.79808 3.20219 0 5.79809 -2.5959 5.79809 -5.79808 0 -3.20217 -2.5959 -5.79805 -5.79809 -5.79805H5.35099V1.00245Z"/>', '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />'],
    "Play": ["0.01 0.019 13.981 13.981", '<path fill-rule="evenodd" d="M2.67593 0.019165c-0.29576 0 -0.58657 0.0753875 -0.84499 0.218948 -0.26314 0.134139 -0.48525 0.336896 -0.64277 0.58693 -0.15979 0.253627 -0.247004 0.546207 -0.252169 0.845927l-0.000075 0V12.3396H0.935852l0.000149 0.0086c0.005165 0.2997 0.092379 0.5923 0.252169 0.8459 0.15752 0.2501 0.37963 0.4528 0.64277 0.587 0.25842 0.1435 0.54923 0.2189 0.84499 0.2189 0.29995 0 0.59481 -0.0775 0.85596 -0.2251 0.00575 -0.0032 0.01143 -0.0066 0.01704 -0.0101l8.62977 -5.33745c0.2617 -0.13189 0.4826 -0.33282 0.6388 -0.5813 0.1611 -0.25659 0.2467 -0.55345 0.2467 -0.85647 0 -0.30301 -0.0856 -0.59988 -0.2467 -0.85646 -0.1563 -0.24874 -0.3776 -0.44984 -0.6396 -0.58172L3.54751 0.253465c-0.00515 -0.00316 -0.01036 -0.006227 -0.01562 -0.009199 -0.26115 -0.1475588 -0.55601 -0.225101 -0.85596 -0.225101Z"/>', '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />'],
    "Pause": ["0 0 14 14", '<path fill-rule="evenodd" d="M0 1.5C0 0.671573 0.671573 0 1.5 0H4c0.82843 0 1.5 0.671573 1.5 1.5v11c0 0.8284 -0.67157 1.5 -1.5 1.5H1.5C0.671573 14 0 13.3284 0 12.5v-11ZM10 0c-0.82843 0 -1.5 0.671573 -1.5 1.5v11c0 0.8284 0.67157 1.5 1.5 1.5h2.5c0.8284 0 1.5 -0.6716 1.5 -1.5v-11c0 -0.828427 -0.6716 -1.5 -1.5 -1.5H10Z"/>', '<rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" />'],
    "Stop": ["0 0 14 14", '<path fill-rule="evenodd" d="M1.5 0C0.671573 0 0 0.671573 0 1.5v11c0 0.8284 0.671573 1.5 1.5 1.5h11c0.8284 0 1.5 -0.6716 1.5 -1.5v-11c0 -0.828427 -0.6716 -1.5 -1.5 -1.5h-11Z"/>', '<rect width="18" height="18" x="3" y="3" rx="2" />'],
    "Resume": ["0 0.333 13.335 13.335", '<path fill-rule="evenodd" d="M0 2.25A1.625 1.625 0 0 1 3.25 2.25V11.75A1.625 1.625 0 0 1 0 11.75ZM4.75 2.35Q4.75 0.75 6.08 1.65L12.67 6.1Q14 7 12.67 7.9L6.08 12.35Q4.75 13.25 4.75 11.65Z"/>', '<path d="M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" /><path d="M3 4v16" />'],
    "Code": ["0.051 0.053 13.898 13.898", '<path fill-rule="evenodd" d="M5.154 12.122 L5.155 12.289 L5.188 12.452 L5.296 12.677 L5.403 12.805 L5.532 12.91 L5.68 12.987 L5.839 13.035 L6.005 13.05 L6.171 13.033 L6.33 12.983 L6.477 12.904 L6.605 12.797 L6.71 12.668 L6.815 12.442 L8.846 1.878 L8.833 1.629 L8.783 1.47 L8.704 1.323 L8.597 1.195 L8.468 1.09 L8.242 0.985 L8.078 0.954 L7.911 0.955 L7.748 0.988 L7.595 1.053 L7.457 1.146 L7.34 1.265 L7.248 1.404 L7.185 1.558ZM0.135 6.629 L0.077 6.789 L0.051 7.043 L0.077 7.211 L0.176 7.446 L2.879 10.98 L3.004 11.09 L3.148 11.174 L3.306 11.227 L3.471 11.249 L3.637 11.239 L3.798 11.196 L3.948 11.123 L4.08 11.021 L4.235 10.826 L4.304 10.675 L4.343 10.512 L4.339 10.263 L4.263 10.025 L4.175 9.884 L1.97 7 L4.175 4.116 L4.263 3.975 L4.339 3.737 L4.343 3.488 L4.274 3.248 L4.138 3.039 L4.016 2.925 L3.875 2.837 L3.719 2.779 L3.554 2.752 L3.388 2.757 L3.225 2.796 L3.074 2.865 L2.939 2.962 L2.825 3.084 L0.225 6.484ZM9.777 9.952 L9.704 10.102 L9.661 10.263 L9.657 10.512 L9.696 10.675 L9.765 10.826 L9.92 11.021 L10.052 11.123 L10.202 11.196 L10.446 11.248 L10.694 11.227 L10.852 11.174 L10.996 11.09 L11.175 10.916 L13.775 7.516 L13.898 7.293 L13.94 7.128 L13.949 6.957 L13.923 6.789 L13.865 6.629 L13.775 6.484 L11.121 3.02 L10.926 2.865 L10.775 2.796 L10.612 2.757 L10.363 2.761 L10.125 2.837 L9.92 2.979 L9.81 3.104 L9.726 3.248 L9.657 3.488 L9.652 3.654 L9.704 3.898 L9.825 4.116 L12.03 7Z"/>', '<path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" />'],
    "Trash": ["0 0 14 14", '<path fill-rule="evenodd" d="M5.76256 2.01256C6.09075 1.68437 6.53587 1.5 7 1.5c0.46413 0 0.90925 0.18437 1.23744 0.51256 0.20736 0.20737 0.35731 0.46141 0.43961 0.73744h-3.3541c0.0823 -0.27603 0.23225 -0.53007 0.43961 -0.73744ZM3.78868 2.75c0.10537 -0.67679 0.42285 -1.30773 0.91322 -1.798097C5.3114 0.34241 6.13805 0 7 0c0.86195 0 1.6886 0.34241 2.2981 0.951903 0.49037 0.490367 0.8079 1.121307 0.9132 1.798097H13c0.4142 0 0.75 0.33579 0.75 0.75 0 0.41422 -0.3358 0.75 -0.75 0.75h-1v8.25c0 0.3978 -0.158 0.7794 -0.4393 1.0607S10.8978 14 10.5 14h-7c-0.39783 0 -0.77936 -0.158 -1.06066 -0.4393C2.15804 13.2794 2 12.8978 2 12.5V4.25H1c-0.414214 0 -0.75 -0.33578 -0.75 -0.75 0 -0.41421 0.335786 -0.75 0.75 -0.75h2.78868ZM5 5.87646c0.34518 0 0.625 0.27983 0.625 0.625V10.503c0 0.3451 -0.27982 0.625 -0.625 0.625s-0.625 -0.2799 -0.625 -0.625V6.50146c0 -0.34517 0.27982 -0.625 0.625 -0.625Zm4.625 0.625c0 -0.34517 -0.27982 -0.625 -0.625 -0.625s-0.625 0.27983 -0.625 0.625V10.503c0 0.3451 0.27982 0.625 0.625 0.625s0.625 -0.2799 0.625 -0.625V6.50146Z"/>', '<path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />'],
    "TrashFiles": ["-0.019 0 14.019 14.019", '<path fill-rule="evenodd" d="M3.5 0A1.5 1.5 0 0 0 2 1.5v5.949c0.057 0.045 0.112 0.094 0.164 0.147l0.706 0.706 0.706 -0.706a2 2 0 0 1 2.828 2.828l-0.706 0.706 0.706 0.706A2 2 0 0 1 6.844 14H12.5a1.5 1.5 0 0 0 1.5 -1.5v-8a0.5 0.5 0 0 0 -0.146 -0.354l-4 -4A0.5 0.5 0 0 0 9.5 0h-6Zm2.02 8.48a0.75 0.75 0 0 1 0 1.06l-1.59 1.59 1.59 1.59a0.75 0.75 0 1 1 -1.06 1.06l-1.59 -1.59 -1.59 1.59a0.75 0.75 0 0 1 -1.06 -1.06l1.59 -1.59L0.22 9.54a0.75 0.75 0 1 1 1.06 -1.06l1.59 1.59 1.59 -1.59a0.75 0.75 0 0 1 1.06 0Z"/>', '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="m14.5 12.5-5 5" /><path d="m9.5 12.5 5 5" />'],
    "More": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 14c3.866 0 7 -3.134 7 -7 0 -3.86599 -3.134 -7 -7 -7 -3.86599 0 -7 3.13401 -7 7 0 3.866 3.13401 7 7 7ZM4 8c0.55228 0 1 -0.44772 1 -1s-0.44772 -1 -1 -1 -1 0.44772 -1 1 0.44772 1 1 1Zm4 -1c0 0.55228 -0.44772 1 -1 1s-1 -0.44772 -1 -1 0.44772 -1 1 -1 1 0.44772 1 1Zm2 1c0.5523 0 1 -0.44772 1 -1s-0.4477 -1 -1 -1c-0.55229 0 -1 0.44772 -1 1s0.44771 1 1 1Z"/>', '<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />'],
    "Help": ["0 0 14 14", '<path fill-rule="evenodd" d="M14 7c0 3.866 -3.134 7 -7 7 -3.86599 0 -7 -3.134 -7 -7 0 -3.86599 3.13401 -7 7 -7 3.866 0 7 3.13401 7 7ZM5.75 5.25C5.75 4.55964 6.30964 4 7 4s1.25 0.55964 1.25 1.25S7.69036 6.5 7 6.5c-0.41421 0 -0.75 0.33579 -0.75 0.75v0.64648c0 0.41422 0.33579 0.75 0.75 0.75s0.75 -0.33578 0.75 -0.75c1.15425 -0.32646 2 -1.3877 2 -2.64648C9.75 3.73122 8.51878 2.5 7 2.5S4.25 3.73122 4.25 5.25c0 0.41421 0.33579 0.75 0.75 0.75s0.75 -0.33579 0.75 -0.75ZM8 10.5c0 0.5523 -0.44771 1 -1 1s-1 -0.4477 -1 -1c0 -0.55229 0.44771 -1 1 -1s1 0.44771 1 1Z"/>', '<circle cx="12" cy="12" r="10" /><path d="M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5" /><path d="M12 17h.01" />'],
    "Search": ["-0.001 0 13.988 13.988", '<path fill-rule="evenodd" d="M2 6a4 4 0 1 1 8 0 4 4 0 0 1 -8 0Zm4 -6a6 6 0 1 0 3.476 10.89l2.817 2.817a1 1 0 0 0 1.414 -1.414l-2.816 -2.816A6 6 0 0 0 6 0Z" clip-rule="evenodd" />', '<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />'],
    "Info": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 14c3.866 0 7 -3.134 7 -7 0 -3.86599 -3.134 -7 -7 -7 -3.86599 0 -7 3.13401 -7 7 0 3.866 3.13401 7 7 7ZM5.5 9.375c-0.34518 0 -0.625 0.27982 -0.625 0.625 0 0.3452 0.27982 0.625 0.625 0.625h3c0.34518 0 0.625 -0.2798 0.625 -0.625 0 -0.34518 -0.27982 -0.625 -0.625 -0.625h-0.875V6.5c0 -0.34518 -0.27982 -0.625 -0.625 -0.625H6c-0.34518 0 -0.625 0.27982 -0.625 0.625s0.27982 0.625 0.625 0.625h0.375v2.25H5.5ZM8 4c0 0.55228 -0.44772 1 -1 1s-1 -0.44772 -1 -1 0.44772 -1 1 -1 1 0.44772 1 1Z"/>', '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />'],
    "Manual": ["0 0 14 14", '<path fill-rule="evenodd" d="M3 0a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h9.25a.75.75 0 0 0 0-1.5H3a.5.5 0 0 1 0-1h9.25A.75.75 0 0 0 13 10.75V1a1 1 0 0 0-1-1H3Zm1.75 3a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-4.5Z"/>', '<path d="M12 5v16" /><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z" />'],
    "VM": ["0 0.247 14 14", '<path fill-rule="evenodd" d="M2 9V2.5h10V9H2ZM1.457 0.5C0.652 0.5 0 1.152 0 1.957v7.586C0 10.348 0.652 11 1.457 11h4.026l-0.535 1.495H4a0.75 0.75 0 0 0 0 1.5h6a0.75 0.75 0 0 0 0 -1.5h-0.948L8.517 11h4.026C13.348 11 14 10.348 14 9.543V1.957C14 1.152 13.348 0.5 12.543 0.5H1.457Z"/>', '<rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" />'],
    "Sleep": ["0.485 0.19 13.691 13.691", '<path fill-rule="evenodd" d="M10.9742 0.595072c-0.1288 -0.249076 -0.3858 -0.405497 -0.6662 -0.405497H7.82522c-0.41421 0 -0.75 0.335787 -0.75 0.75 0 0.414215 0.33579 0.750005 0.75 0.750005h1.0324L7.05803 4.23017c-0.16208 0.22882 -0.18298 0.52894 -0.05417 0.77802 0.1288 0.24908 0.38578 0.4055 0.66619 0.4055h2.79305c0.4142 0 0.75 -0.33579 0.75 -0.75 0 -0.41422 -0.3358 -0.75 -0.75 -0.75H9.12039L10.92 1.37309c0.1621 -0.22882 0.183 -0.528943 0.0542 -0.778018ZM5.90567 4.05808c-0.1288 -0.24907 -0.38579 -0.40549 -0.6662 -0.40549H2.58759c-0.41421 0 -0.75 0.33578 -0.75 0.75 0 0.41421 0.33579 0.75 0.75 0.75h1.20154l-1.9793 2.7943c-0.16208 0.22882 -0.18298 0.52894 -0.05418 0.77802 0.12881 0.24907 0.38579 0.40549 0.6662 0.40549h2.98336c0.41422 0 0.75 -0.33578 0.75 -0.75 0 -0.41421 -0.33578 -0.75 -0.75 -0.75H3.87219l1.9793 -2.7943c0.16208 -0.22882 0.18298 -0.52894 0.05418 -0.77802ZM12.0144 6.9624c0.2804 0 0.5373 0.15642 0.6661 0.4055 0.1289 0.24907 0.108 0.5492 -0.0541 0.77802L9.62678 12.3806h2.61332c0.4142 0 0.75 0.3358 0.75 0.75s-0.3358 0.75 -0.75 0.75H8.17644c-0.28041 0 -0.53739 -0.1564 -0.6662 -0.4055 -0.1288 -0.249 -0.1079 -0.5492 0.05418 -0.778L10.564 8.4624H8.4022c-0.41421 0 -0.75 -0.33578 -0.75 -0.75 0 -0.41421 0.33579 -0.75 0.75 -0.75h3.6122Z"/>', '<path d="M18 5h4" /><path d="M20 3v4" /><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />'],
    "Power": ["0 0 14 14", '<path fill-rule="evenodd" d="M8 1c0 -0.552285 -0.44772 -1 -1 -1S6 0.447715 6 1v5.07692c0 0.55229 0.44772 1 1 1s1 -0.44771 1 -1V1ZM3.92308 3.05886c0.43532 -0.33987 0.51271 -0.96829 0.17284 -1.40361 -0.33987 -0.43533 -0.96829 -0.51271 -1.40361 -0.17285C1.54339 2.37939 0.703135 3.61265 0.288786 5.01012 -0.125563 6.40758 -0.0933357 7.89953 0.38097 9.27781 0.855276 10.6561 1.748 11.8519 2.93458 12.6984 4.12116 13.545 5.5424 14 7 14c1.4576 0 2.87884 -0.455 4.0654 -1.3016 1.1866 -0.8465 2.0793 -2.0423 2.5536 -3.42059 0.4743 -1.37827 0.5066 -2.87023 0.0922 -4.26769 -0.4143 -1.39747 -1.2546 -2.63073 -2.4035 -3.52772 -0.4353 -0.33986 -1.0638 -0.26248 -1.40362 0.17285 -0.33987 0.43532 -0.26248 1.06374 0.17282 1.40361 0.8207 0.6407 1.4209 1.5216 1.7168 2.51979 0.296 0.99819 0.273 2.06387 -0.0658 3.04835s-0.9765 1.8386 -1.82403 2.4433C9.05632 11.675 8.04114 12 7 12s-2.05632 -0.325 -2.90387 -0.9297c-0.84756 -0.6047 -1.48522 -1.45882 -1.82401 -2.4433 -0.33879 -0.98448 -0.36181 -2.05016 -0.06584 -3.04835 0.29596 -0.99819 0.89614 -1.87909 1.7168 -2.51979Z"/>', '<path d="M12 2v10" /><path d="M18.4 6.6a9 9 0 1 1-12.77.04" />'],
    "BackupNow": ["0.065 0.06 13.882 13.882", '<path fill-rule="evenodd" d="M0.193 1.969c0 -0.111 0.055 -0.283 0.294 -0.507 0.24 -0.224 0.623 -0.455 1.148 -0.662C2.68 0.388 4.167 0.12 5.84 0.12c1.674 0 3.161 0.269 4.206 0.681 0.525 0.207 0.907 0.438 1.148 0.662 0.24 0.224 0.294 0.396 0.294 0.507 0 0.111 -0.055 0.283 -0.294 0.506 -0.241 0.225 -0.623 0.455 -1.148 0.662 -1.045 0.413 -2.532 0.682 -4.206 0.682 -1.673 0 -3.16 -0.27 -4.205 -0.682C1.11 2.93 0.728 2.7 0.487 2.475 0.247 2.252 0.193 2.08 0.193 1.97Zm11.422 1.76c-0.323 0.22 -0.7 0.41 -1.11 0.571 -1.225 0.484 -2.874 0.769 -4.665 0.769 -1.79 0 -3.44 -0.285 -4.664 -0.769a5.746 5.746 0 0 1 -1.11 -0.57v2.584c0.04 0.093 0.118 0.208 0.266 0.343 0.248 0.226 0.642 0.458 1.183 0.666 1.076 0.414 2.605 0.683 4.325 0.683 1.72 0 3.25 -0.27 4.326 -0.683 0.54 -0.208 0.935 -0.44 1.183 -0.666a1.02 1.02 0 0 0 0.266 -0.343V3.73ZM0.065 9.89V8.006c0.3 0.183 0.637 0.343 1 0.483 1.253 0.482 2.942 0.767 4.775 0.767 1.834 0 3.522 -0.285 4.775 -0.767l0.03 -0.011 -1.733 1.949 -0.528 -0.396a2 2 0 0 0 -3.065 2.322C2.374 12.242 0.066 11.18 0.066 9.89Zm13.68 -0.76a0.75 0.75 0 1 0 -1.121 -0.996l-3.542 3.984 -1.448 -1.086a0.75 0.75 0 0 0 -0.9 1.2l2 1.5a0.75 0.75 0 0 0 1.01 -0.102l4 -4.5Z"/>', '<path d="M10 18h.01" /><path d="M12 2v8" /><rect x="2" y="14" width="20" height="8" rx="2" /><path d="M6 18h.01" /><path d="m15 5-3-3-3 3" />'],
    "Calendar": ["0.625 0.5 12.75 12.75", '<path fill-rule="evenodd" d="M2.25 2H11.75A1.5 1.5 0 0 1 13.25 3.5V11.75A1.5 1.5 0 0 1 11.75 13.25H2.25A1.5 1.5 0 0 1 0.75 11.75V3.5A1.5 1.5 0 0 1 2.25 2ZM3.25 0.5H4.5V2H3.25ZM9.5 0.5H10.75V2H9.5ZM2.25 6H4.75V8.25H2.25ZM5.75 6H8.25V8.25H5.75ZM9.25 6H11.75V8.25H9.25ZM2.25 9.5H4.75V11.75H2.25ZM5.75 9.5H8.25V11.75H5.75Z"></path>', '<path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" />'],
    "Hourglass": ["0.5 0.5 13 13", '<path fill-rule="evenodd" d="M2.625 0.5H11.375A0.625 0.625 0 0 1 12 1.125V1.125A0.625 0.625 0 0 1 11.375 1.75H2.625A0.625 0.625 0 0 1 2 1.125V1.125A0.625 0.625 0 0 1 2.625 0.5ZM2.625 12.25H11.375A0.625 0.625 0 0 1 12 12.875V12.875A0.625 0.625 0 0 1 11.375 13.5H2.625A0.625 0.625 0 0 1 2 12.875V12.875A0.625 0.625 0 0 1 2.625 12.25ZM3 1.75H11V3.2C11 5 8.4 6.2 8.4 7C8.4 7.8 11 9 11 10.8V12.25H3V10.8C3 9 5.6 7.8 5.6 7C5.6 6.2 3 5 3 3.2ZM4.4 2.9H9.6C9.3 4.1 7.5 5.1 7 5.7C6.5 5.1 4.7 4.1 4.4 2.9Z"></path>', '<path d="M5 22h14" /><path d="M5 2h14" /><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" /><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />'],
    "SignOut": ["0 0 14 14", '<path fill-rule="evenodd" d="M0 1.5C0 0.671573 0.671573 0 1.5 0h7c0.82843 0 1.5 0.671573 1.5 1.5v1.93863c-0.40264 0.32239 -0.66907 0.7919 -0.73437 1.31135H5.75c-1.24264 0 -2.25 1.00735 -2.25 2.25 0 1.24264 1.00736 2.25 2.25 2.25h3.51563c0.06528 0.51946 0.33172 0.98902 0.73437 1.31142V12.5c0 0.8284 -0.67157 1.5 -1.5 1.5h-7C0.671573 14 0 13.3284 0 12.5v-11Zm10.963 2.80711c-0.2803 0.11609 -0.463 0.38957 -0.463 0.69291v1H5.75c-0.55228 0 -1 0.44772 -1 1 0 0.55229 0.44772 1 1 1h4.75v1c0 0.30335 0.1827 0.57683 0.463 0.69291 0.2802 0.11609 0.6028 0.05192 0.8173 -0.16258l2 -2c0.2929 -0.29289 0.2929 -0.76777 0 -1.06066l-2 -2c-0.2145 -0.2145 -0.5371 -0.27866 -0.8173 -0.16258Z" clip-rule="evenodd"/>', '<path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />'],
    "Copy": ["2 2 20 20", '<path d="M20.926 7.074a3.67 3.67 0 0 1 1.074 2.593v8.666a3.667 3.667 0 0 1 -3.667 3.667h-8.666a3.667 3.667 0 0 1 -3.667 -3.667v-8.666q 0 -.053 .005 -.102a3.66 3.66 0 0 1 3.662 -3.565h8.666c.973 0 1.905 .386 2.593 1.074"/><path d="M17.374 3.514a1 1 0 1 1 -1.748 .972c-.221 -.398 -.342 -.486 -.626 -.486h-10c-.548 0 -1 .452 -1 1v9.998c0 .36 .194 .692 .507 .87a1 1 0 1 1 -.99 1.738a3 3 0 0 1 -1.517 -2.606v-10c0 -1.652 1.348 -3 3 -3h10c1.094 0 1.828 .533 2.374 1.514"/>', '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />'],
    "Restore": ["0 0 14 14", '<path fill-rule="evenodd" d="M8 0c-0.55228 0 -1 0.447715 -1 1 0 0.55228 0.44772 1 1 1h1.5c0.27614 0 0.5 0.22386 0.5 0.5v6H8.5c-0.20223 0 -0.38455 0.12182 -0.46194 0.30866 -0.07739 0.18684 -0.03461 0.40189 0.10839 0.54489l2.49995 2.50005c0.1953 0.1952 0.5119 0.1952 0.7072 0l2.5 -2.50005c0.143 -0.143 0.1857 -0.35805 0.1083 -0.54489C13.8845 8.62182 13.7022 8.5 13.5 8.5H12v-6C12 1.11929 10.8807 0 9.5 0H8ZM3.35355 2.14645c-0.19526 -0.19527 -0.51184 -0.19527 -0.7071 0l-2.500003 2.5c-0.14299938 0.143 -0.1857772 0.35805 -0.1083868 0.54489C0.115451 5.37818 0.297769 5.5 0.5 5.5H2v6C2 12.8807 3.11929 14 4.5 14H6c0.55228 0 1 -0.4477 1 -1s-0.44772 -1 -1 -1H4.5c-0.27614 0 -0.5 -0.2239 -0.5 -0.5v-6h1.5c0.20223 0 0.38455 -0.12182 0.46194 -0.30866 0.07739 -0.18684 0.03461 -0.40189 -0.10839 -0.54489l-2.5 -2.5Z"/>', '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />'],
    "Download": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 14c3.866 0 7 -3.134 7 -7 0 -3.86599 -3.134 -7 -7 -7 -3.86599 0 -7 3.13401 -7 7 0 3.866 3.13401 7 7 7Zm3.1464 -5.68958L7.3535 11.1033c-0.19526 0.1953 -0.51184 0.1953 -0.7071 0L3.8535 8.31042c-0.31498 -0.31499 -0.09189 -0.85356 0.35356 -0.85356h1.79289l0 -3.70686c0 -0.55228 0.44772 -1 1 -1 0.55229 0 1 0.44772 1 1l0 3.70686h1.79289c0.44546 0 0.66856 0.53857 0.35356 0.85356Z"/>', '<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />'],
    "Close": ["0 0 14 14", '<path fill-rule="evenodd" d="M11.957 13.716 L12.056 13.789 L12.272 13.905 L12.506 13.976 L12.75 14 L12.994 13.976 L13.228 13.905 L13.444 13.789 L13.543 13.716 L13.716 13.543 L13.789 13.444 L13.905 13.228 L13.976 12.994 L14 12.75 L13.976 12.506 L13.905 12.272 L13.852 12.161 L13.789 12.056 L13.634 11.866 L8.768 7 L13.716 2.043 L13.789 1.944 L13.905 1.728 L13.976 1.494 L14 1.25 L13.976 1.006 L13.905 0.772 L13.789 0.556 L13.716 0.457 L13.543 0.284 L13.339 0.148 L13.113 0.054 L12.873 0.006 L12.627 0.006 L12.387 0.054 L12.272 0.095 L12.056 0.211 L11.866 0.366 L7 5.232 L2.043 0.284 L1.839 0.148 L1.613 0.054 L1.494 0.024 L1.25 0 L1.127 0.006 L0.887 0.054 L0.661 0.148 L0.457 0.284 L0.284 0.457 L0.211 0.556 L0.095 0.772 L0.024 1.006 L0 1.25 L0.024 1.494 L0.095 1.728 L0.211 1.944 L0.366 2.134 L5.232 7 L0.284 11.957 L0.211 12.056 L0.095 12.272 L0.024 12.506 L0 12.75 L0.024 12.994 L0.095 13.228 L0.211 13.444 L0.284 13.543 L0.457 13.716 L0.661 13.852 L0.772 13.905 L1.006 13.976 L1.25 14 L1.494 13.976 L1.728 13.905 L1.944 13.789 L2.134 13.634 L7 8.768Z"/>', '<path d="M18 6 6 18" /><path d="m6 6 12 12" />'],
    "Warning": ["0.003 0.006 13.994 13.994", '<path fill-rule="evenodd" d="M6.21769 0.226033c0.23555 -0.1439857 0.50627 -0.22017362 0.78234 -0.22017362 0.27607 0 0.54678 0.07618792 0.78233 0.22017362 0.23555 0.143986 0.42679 0.350183 0.55267 0.595886l0.00223 0.004362 -0.00002 0.000011L13.8365 11.8249l0.0004 0.0007c0.1148 0.2281 0.1695 0.4819 0.1588 0.7371 -0.0107 0.2555 -0.0865 0.504 -0.2203 0.7219 -0.1338 0.2179 -0.321 0.398 -0.544 0.5232 -0.2229 0.1252 -0.4742 0.1913 -0.7299 0.1921l-0.0015 0H1.50003l-0.00152 0c-0.25569 -0.0008 -0.506947 -0.0669 -0.729898 -0.1921 -0.22295 -0.1252 -0.410196 -0.3053 -0.543955 -0.5232 -0.1337584 -0.2179 -0.2095892 -0.4664 -0.22029075 -0.7219 -0.01068905 -0.2552 0.04395355 -0.5089 0.15874275 -0.737l0.000404 -0.0008L5.66281 0.826292 5.665 0.821908l0.00003 0.000011c0.12587 -0.245703 0.31712 -0.4519 0.55266 -0.595886ZM7 4.125c0.41421 0 0.75 0.33579 0.75 0.75v3.25c0 0.41421 -0.33579 0.75 -0.75 0.75s-0.75 -0.33579 -0.75 -0.75v-3.25c0 -0.41421 0.33579 -0.75 0.75 -0.75Zm1 6.75c0 0.5523 -0.44772 1 -1 1s-1 -0.4477 -1 -1 0.44772 -1 1 -1 1 0.4477 1 1Z"/>', '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />'],
    "Check": ["0.3 0.549 13.399 13.399", '<path fill-rule="evenodd" d="M4.381 12.219 L4.574 12.378 L4.793 12.497 L5.032 12.572 L5.155 12.592 L5.405 12.596 L5.651 12.552 L5.884 12.461 L6.096 12.328 L6.278 12.157 L13.457 3.957 L13.584 3.736 L13.666 3.495 L13.699 3.242 L13.683 2.988 L13.656 2.863 L13.566 2.625 L13.431 2.408 L13.257 2.222 L13.05 2.074 L12.936 2.016 L12.695 1.934 L12.442 1.901 L12.188 1.917 L11.942 1.983 L11.713 2.096 L11.511 2.251 L5.238 9.399 L2.519 6.681 L2.425 6.595 L2.213 6.454 L1.977 6.356 L1.854 6.325 L1.6 6.3 L1.346 6.325 L1.223 6.356 L0.987 6.454 L0.775 6.595 L0.595 6.775 L0.454 6.987 L0.399 7.103 L0.325 7.346 L0.3 7.6 L0.306 7.727 L0.356 7.977 L0.399 8.097 L0.519 8.322 L0.681 8.519Z"/>', '<path d="M20 6 9 17l-5-5" />'],
    "Eye": ["0 0 14 14", '<path fill-rule="evenodd" d="M2.9327 3.49099C4.0559 2.68177 5.4556 2 7 2c1.54441 0 2.9441 0.68177 4.0673 1.49099 1.1273 0.81215 2.0197 1.78397 2.5599 2.4369l0.0045 0.00553c0.2413 0.3002 0.3683 0.68062 0.3683 1.06664 0 0.38601 -0.127 0.76644 -0.3683 1.06664l-0.0045 0.00553c-0.5402 0.65292 -1.4326 1.62475 -2.5599 2.43687 -1.1232 0.8092 -2.52289 1.491 -4.0673 1.491 -1.5444 0 -2.9441 -0.6818 -4.0673 -1.491C1.80544 9.69698 0.913028 8.72515 0.37279 8.07223L0.36828 8.0667C0.127025 7.7665 0 7.38607 0 7.00006c0 -0.38602 0.127025 -0.76644 0.36828 -1.06664l0.00451 -0.00553c0.540238 -0.65293 1.43265 -1.62475 2.55991 -2.4369ZM7 9.25c1.24264 0 2.25 -1.00736 2.25 -2.25S8.24264 4.75 7 4.75 4.75 5.75736 4.75 7 5.75736 9.25 7 9.25Z"/>', '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" />'],
    "EyeOff": ["0.044 0.044 13.912 13.912", '<path fill-rule="evenodd" d="M0.263638 1.32434c-0.2928929 -0.2929 -0.2928929 -0.767771 0 -1.060664 0.292894 -0.2928929 0.767772 -0.2928929 1.060662 0L3.95291 2.89228c0.90784 -0.49884 1.93998 -0.85203 3.04708 -0.85203 1.53199 0 2.92043 0.67629 4.03461 1.479 1.1182 0.80562 2.0034 1.76963 2.5393 2.41731l0.0045 0.00548c0.2393 0.29779 0.3653 0.67515 0.3653 1.05806s-0.126 0.76028 -0.3653 1.05806l-0.0045 0.00549c-0.4886 0.59054 -1.2677 1.44407 -2.2489 2.20075l2.4114 2.4113c0.2929 0.2929 0.2929 0.7678 0 1.0607 -0.2929 0.2929 -0.7678 0.2929 -1.0607 0L0.263638 1.32434ZM9.01713 7.95651c0.13771 -0.2899 0.21477 -0.61419 0.21477 -0.95649 0 -1.23264 -0.99926 -2.2319 -2.23191 -2.2319 -0.34229 0 -0.66659 0.07705 -0.95649 0.21476l2.97363 2.97363ZM0.426074 5.93656c0.319448 -0.38609 0.763036 -0.88458 1.306096 -1.39491l7.10402 7.10405c-0.58062 0.1961 -1.19587 0.3143 -1.8362 0.3143 -1.53198 0 -2.92042 -0.6763 -4.03459 -1.479C1.8472 9.67534 0.961967 8.71133 0.426074 8.06365L0.4216 8.05816C0.182285 7.76038 0.0562814 7.38301 0.0562814 7.0001S0.182285 6.23983 0.4216 5.94204l0.004474 -0.00548Z"/>', '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />'],
    "Schedules": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 14c3.866 0 7 -3.134 7 -7 0 -3.86599 -3.134 -7 -7 -7 -3.86599 0 -7 3.13401 -7 7 0 3.866 3.13401 7 7 7Zm0.625 -9.5c0 -0.34518 -0.27982 -0.625 -0.625 -0.625s-0.625 0.27982 -0.625 0.625V7c0 0.14621 0.05126 0.28779 0.14486 0.40012l2.5 2.99998c0.22098 0.2652 0.61508 0.301 0.88026 0.08 0.26518 -0.2209 0.30098 -0.61504 0.08002 -0.88022L7.625 6.77372V4.5Z"/>', '<path d="M16 2v3" /><path d="M17 15.5v1.7l1 .625" /><path d="M21 8.936V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h3.935" /><path d="M3 9h9.873" /><path d="M8 2v3" /><circle cx="17" cy="17" r="5" />'],
    "Log": ["0 0 14 14", '<path fill-rule="evenodd" d="M1.43934 0.43934C1.72064 0.158035 2.10218 0 2.5 0h6c0.13261 0 0.25979 0.0526784 0.35355 0.146447L12.8536 4.14645c0.0937 0.09376 0.1464 0.22094 0.1464 0.35355v8c0 0.3978 -0.158 0.7794 -0.4393 1.0607S11.8978 14 11.5 14h-9c-0.39783 0 -0.77936 -0.158 -1.06066 -0.4393C1.15804 13.2794 1 12.8978 1 12.5v-11c0 -0.39782 0.15804 -0.779356 0.43934 -1.06066Zm4.59099 5.53033c0.29289 0.29289 0.29289 0.76777 0 1.06066L4.56066 8.5l1.46967 1.46967c0.29289 0.29293 0.29289 0.76773 0 1.06063 -0.29289 0.2929 -0.76777 0.2929 -1.06066 0l-2 -1.99997c-0.29289 -0.29289 -0.29289 -0.76777 0 -1.06066l2 -2c0.29289 -0.29289 0.76777 -0.29289 1.06066 0Zm1.93934 1.06066c-0.29289 -0.29289 -0.29289 -0.76777 0 -1.06066s0.76777 -0.29289 1.06066 0l1.99997 2c0.2929 0.29289 0.2929 0.76777 0 1.06066L9.03033 11.0303c-0.29289 0.2929 -0.76777 0.2929 -1.06066 0s-0.29289 -0.7677 0 -1.06063L9.43934 8.5 7.96967 7.03033Z" clip-rule="evenodd"/>', '<path d="M15 12h-5" /><path d="M15 8h-5" /><path d="M19 17V5a2 2 0 0 0-2-2H4" /><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />'],
    "ShieldOn": ["0 -0.018 14 14", '<path fill-rule="evenodd" d="M14 4.809 L14 1.504 L13.957 1.142 L13.834 0.812 L13.711 0.615 L13.561 0.44 L13.386 0.29 L13.189 0.167 L12.86 0.043 L12.499 0 L1.396 0.004 L1.157 0.039 L0.932 0.111 L0.724 0.216 L0.536 0.351 L0.371 0.512 L0.233 0.697 L0.124 0.903 L0.047 1.125 L0 1.486 L0.001 5.032 L0.018 5.517 L0.075 6.116 L0.217 6.938 L0.429 7.737 L0.708 8.509 L1.053 9.25 L1.277 9.658 L1.521 10.054 L1.784 10.437 L2.066 10.807 L2.366 11.163 L2.683 11.503 L3.017 11.828 L3.368 12.137 L3.735 12.429 L4.117 12.702 L4.513 12.958 L4.924 13.194 L5.349 13.41 L5.787 13.605 L6.238 13.779 L6.7 13.929 L6.933 13.964 L7.168 13.954 L7.284 13.933 L7.63 13.825 L8.085 13.657 L8.527 13.468 L8.955 13.258 L9.37 13.027 L10.062 12.578 L10.708 12.073 L11.305 11.515 L11.623 11.175 L11.923 10.82 L12.405 10.165 L12.83 9.47 L13.193 8.739 L13.492 7.977 L13.725 7.186 L13.889 6.37 L13.972 5.655ZM3.428 7.272 L3.262 7.048 L3.191 6.876 L3.15 6.6 L3.168 6.415 L3.262 6.152 L3.366 5.997 L3.497 5.866 L3.736 5.722 L4.007 5.655 L4.193 5.655 L4.464 5.722 L4.628 5.81 L4.772 5.928 L6.174 7.331 L9.303 3.954 L9.443 3.831 L9.603 3.737 L9.779 3.676 L9.964 3.651 L10.241 3.681 L10.416 3.746 L10.646 3.903 L10.769 4.043 L10.863 4.203 L10.941 4.471 L10.938 4.75 L10.891 4.93 L10.757 5.174 L6.897 9.346 L6.754 9.472 L6.588 9.567 L6.313 9.643 L6.123 9.647 L5.935 9.612 L5.676 9.492 L5.528 9.372Z"/>', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" />'],
    "ShieldAlert": ["0 -0.018 14 14", '<path fill-rule="evenodd" d="M14 4.809 L14 1.504 L13.957 1.142 L13.834 0.812 L13.711 0.615 L13.561 0.44 L13.386 0.29 L13.189 0.167 L12.86 0.043 L12.499 0 L1.396 0.004 L1.157 0.039 L0.932 0.111 L0.724 0.216 L0.536 0.351 L0.371 0.512 L0.233 0.697 L0.124 0.903 L0.047 1.125 L0 1.486 L0.001 5.032 L0.018 5.517 L0.075 6.116 L0.217 6.938 L0.429 7.737 L0.708 8.509 L1.053 9.25 L1.277 9.658 L1.521 10.054 L1.784 10.437 L2.066 10.807 L2.366 11.163 L2.683 11.503 L3.017 11.828 L3.368 12.137 L3.735 12.429 L4.117 12.702 L4.513 12.958 L4.924 13.194 L5.349 13.41 L5.787 13.605 L6.238 13.779 L6.7 13.929 L6.933 13.964 L7.168 13.954 L7.284 13.933 L7.63 13.825 L8.085 13.657 L8.527 13.468 L8.955 13.258 L9.37 13.027 L10.062 12.578 L10.708 12.073 L11.305 11.515 L11.623 11.175 L11.923 10.82 L12.405 10.165 L12.83 9.47 L13.193 8.739 L13.492 7.977 L13.725 7.186 L13.889 6.37 L13.972 5.655ZM7 3a0.8 0.8 0 0 1 0.8 0.8v3.3a0.8 0.8 0 0 1 -1.6 0V3.8A0.8 0.8 0 0 1 7 3Zm0 5.15a0.95 0.95 0 1 1 0 1.9 0.95 0.95 0 0 1 0 -1.9Z"/>', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M12 8v4" /><path d="M12 16h.01" />'],
    "Shield": ["0 -0.018 14 14", '<path fill-rule="evenodd" d="M14 4.809 L14 1.504 L13.957 1.142 L13.834 0.812 L13.711 0.615 L13.561 0.44 L13.386 0.29 L13.189 0.167 L12.86 0.043 L12.499 0 L1.396 0.004 L1.157 0.039 L0.932 0.111 L0.724 0.216 L0.536 0.351 L0.371 0.512 L0.233 0.697 L0.124 0.903 L0.047 1.125 L0 1.486 L0.001 5.032 L0.018 5.517 L0.075 6.116 L0.217 6.938 L0.429 7.737 L0.708 8.509 L1.053 9.25 L1.277 9.658 L1.521 10.054 L1.784 10.437 L2.066 10.807 L2.366 11.163 L2.683 11.503 L3.017 11.828 L3.368 12.137 L3.735 12.429 L4.117 12.702 L4.513 12.958 L4.924 13.194 L5.349 13.41 L5.787 13.605 L6.238 13.779 L6.7 13.929 L6.933 13.964 L7.168 13.954 L7.284 13.933 L7.63 13.825 L8.085 13.657 L8.527 13.468 L8.955 13.258 L9.37 13.027 L10.062 12.578 L10.708 12.073 L11.305 11.515 L11.623 11.175 L11.923 10.82 L12.405 10.165 L12.83 9.47 L13.193 8.739 L13.492 7.977 L13.725 7.186 L13.889 6.37 L13.972 5.655Z"/>', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />'],
    "Grip": ["1 1 12 12", '<path d="M4.5 1a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3ZM9.5 1a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3ZM4.5 5.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3ZM9.5 5.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3ZM4.5 10a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3ZM9.5 10a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0 -3Z"/>', '<circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" />'],
    "Sort": ["0.042 0 14 14", '<path fill-rule="evenodd" d="M3.75002 0c0.55229 0 1 0.447715 1 1v9h1.5c0.30335 0 0.57683 0.1827 0.69291 0.463 0.11609 0.2802 0.05192 0.6028 -0.16258 0.8173l-2.5 2.5c-0.29289 0.2929 -0.76776 0.2929 -1.06066 0l-2.499998 -2.5c-0.214499 -0.2145 -0.278665 -0.5371 -0.16258 -0.8173 0.116086 -0.2803 0.389563 -0.463 0.692908 -0.463h1.5V1c0 -0.552285 0.44772 -1 1 -1Zm8.16678 0.75c0 -0.414214 -0.3358 -0.75 -0.75 -0.75s-0.75 0.335786 -0.75 0.75c0 0.27614 -0.2239 0.5 -0.50001 0.5h-0.41667c-0.41421 0 -0.75 0.33579 -0.75 0.75s0.33579 0.75 0.75 0.75h0.41667c0.17261 0 0.34021 -0.02188 0.50001 -0.06301V5h-0.91668c-0.41421 0 -0.75 0.33579 -0.75 0.75s0.33579 0.75 0.75 0.75h3.33338c0.4142 0 0.75 -0.33579 0.75 -0.75s-0.3358 -0.75 -0.75 -0.75h-0.9167V0.75Zm-0.8384 9.3438 -0.6563 0c-0.371 0 -0.67185 -0.30085 -0.67185 -0.67191s0.30085 -0.67187 0.67185 -0.67187l0.6562 -0.00001c0.3695 0 0.6692 0.29811 0.6719 0.66689v0.00997c-0.0027 0.36877 -0.3024 0.66693 -0.6718 0.66693Zm-0.0001 -2.84379c1.1105 -0.00001 2.0264 0.83342 2.1562 1.9089 0.0103 0.04958 0.0157 0.10095 0.0157 0.15359v0.10042l0 0.00897 0 0.00896v2.50665c0 1.1391 -0.9234 2.0625 -2.0625 2.0625h-0.875c-0.89918 0 -1.66215 -0.575 -1.94492 -1.3751 -0.13804 -0.3905 0.06666 -0.819 0.45719 -0.957 0.39054 -0.1381 0.81903 0.0666 0.95707 0.4572 0.07757 0.2194 0.28696 0.3749 0.53066 0.3749h0.875c0.3107 0 0.5625 -0.2518 0.5625 -0.5625v-0.4497c-0.2116 0.0688 -0.4374 0.106 -0.6718 0.106l-0.6563 0c-1.19947 0 -2.17185 -0.9724 -2.17185 -2.17192 0 -1.19948 0.97237 -2.17186 2.17185 -2.17186l0.6562 -0.00001Z"/>', '<path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" />'],
    "Star": ["1.007 0.513 21.972 21.972", '<path d="M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z"/>', '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />'],
    "Containers": ["0 0 24 24", '<path d="M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z"/>', '<path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z" /><path d="M10 21.9V14L2.1 9.1" /><path d="m10 14 11.9-6.9" /><path d="M14 19.8v-8.1" /><path d="M18 17.5V9.4" />'],
    "Add": ["0.006 0.006 13.988 13.988", '<path fill-rule="evenodd" d="M5.756 12.873 L5.774 12.994 L5.845 13.228 L5.961 13.444 L6.034 13.543 L6.207 13.716 L6.411 13.852 L6.522 13.905 L6.756 13.976 L6.877 13.994 L7.123 13.994 L7.244 13.976 L7.478 13.905 L7.694 13.789 L7.793 13.716 L7.966 13.543 L8.102 13.339 L8.155 13.228 L8.226 12.994 L8.25 12.75 L8.25 8.25 L12.75 8.25 L12.994 8.226 L13.228 8.155 L13.444 8.039 L13.543 7.966 L13.716 7.793 L13.789 7.694 L13.905 7.478 L13.976 7.244 L13.994 7.123 L13.994 6.877 L13.976 6.756 L13.905 6.522 L13.789 6.306 L13.634 6.116 L13.444 5.961 L13.228 5.845 L12.994 5.774 L12.75 5.75 L8.25 5.75 L8.25 1.25 L8.226 1.006 L8.155 0.772 L8.039 0.556 L7.884 0.366 L7.793 0.284 L7.589 0.148 L7.478 0.095 L7.363 0.054 L7.123 0.006 L6.877 0.006 L6.637 0.054 L6.411 0.148 L6.306 0.211 L6.116 0.366 L5.961 0.556 L5.845 0.772 L5.774 1.006 L5.75 1.25 L5.75 5.75 L1.25 5.75 L1.006 5.774 L0.887 5.804 L0.661 5.898 L0.556 5.961 L0.366 6.116 L0.211 6.306 L0.148 6.411 L0.054 6.637 L0.006 6.877 L0.006 7.123 L0.054 7.363 L0.148 7.589 L0.284 7.793 L0.457 7.966 L0.661 8.102 L0.772 8.155 L1.006 8.226 L1.25 8.25 L5.75 8.25Z"/>', '<path d="M5 12h14" /><path d="M12 5v14" />'],
    "Upload": ["0 0 14 14", '<path fill-rule="evenodd" d="M7 14A7 7 0 1 0 7 0a7 7 0 0 0 0 14Zm3.146 -8.31L7.353 2.895a0.5 0.5 0 0 0 -0.707 0L3.854 5.69a0.5 0.5 0 0 0 0.353 0.854H6l0 3.707a1 1 0 0 0 2 0l0 -3.707h1.793a0.5 0.5 0 0 0 0.353 -0.854Z"/>', '<path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />'],
    "Save": ["3 3 18 18", '<path d="M15,9H5V5H15M12,19A3,3 0 0,1 9,16A3,3 0 0,1 12,13A3,3 0 0,1 15,16A3,3 0 0,1 12,19M17,3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V7L17,3Z"/>', '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />'],
    "Back": ["4.25 3.6 12.8 12.8", '<path d="M6.6 10 13 3.6l1.7 1.7L10 10l4.7 4.7-1.7 1.7L6.6 10Z"/>', '<path d="m12 19-7-7 7-7" /><path d="M19 12H5" />'],
    "SelectAll": ["0 0 14 14", '<path fill-rule="evenodd" d="M3.5 0C1.567 0 0 1.567 0 3.5v7C0 12.433 1.567 14 3.5 14h7c1.933 0 3.5 -1.567 3.5 -3.5v-7C14 1.567 12.433 0 10.5 0h-7Zm7.0028 5.21852c0.2587 -0.32345 0.2063 -0.79541 -0.1172 -1.05417 -0.3234 -0.25876 -0.79538 -0.20632 -1.05414 0.11713L5.78557 8.71384 4.36711 7.65c-0.33137 -0.24853 -0.80147 -0.18137 -1.05 0.15 -0.24852 0.33137 -0.18137 0.80147 0.15 1.05l2 1.5c0.32408 0.2431 0.7826 0.1848 1.03566 -0.1315l4.00003 -4.99998Z"/>', '<path d="M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344" /><path d="m9 11 3 3L22 4" />'],
    "ClearSelection": ["0 0 14 14", '<path fill-rule="evenodd" d="M3.5 0C1.567 0 0 1.567 0 3.5v7C0 12.433 1.567 14 3.5 14h7c1.933 0 3.5 -1.567 3.5 -3.5v-7C14 1.567 12.433 0 10.5 0h-7ZM4 6.25c-0.41421 0 -0.75 0.33579 -0.75 0.75s0.33579 0.75 0.75 0.75h6c0.4142 0 0.75 -0.33579 0.75 -0.75s-0.3358 -0.75 -0.75 -0.75H4Z"/>', '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />'],
    "Prune": ["0 -0.027 14 14", '<path fill-rule="evenodd" d="M11.0761 3.53792v-0.79453c0 -0.26522 -0.1054 -0.51957 -0.2929 -0.70711L9.03978 0.292894C8.85224 0.105357 8.59789 0 8.33267 0H3.42395c-0.27614 0 -0.5 0.223858 -0.5 0.5v3.03792h8.15215ZM0.470422 5.13255C0.755714 4.89179 1.12702 4.76749 1.5 4.76749h11c0.373 0 0.7443 0.1243 1.0296 0.36506 0.2878 0.2429 0.4704 0.59238 0.4704 0.97885v3.79759c0 0.38651 -0.1826 0.73591 -0.4704 0.97881 -0.2853 0.2408 -0.6566 0.3651 -1.0296 0.3651h-0.7005c0.0098 -0.0454 0.0149 -0.092 0.0149 -0.1391V7.9824c0 -0.18455 -0.078 -0.36155 -0.2169 -0.49205 -0.1389 -0.13051 -0.3273 -0.20382 -0.5238 -0.20382H2.92634c-0.19644 0 -0.38483 0.07331 -0.52373 0.20382 -0.13891 0.1305 -0.21694 0.3075 -0.21694 0.49205v3.1314c0 0.0471 0.00507 0.0937 0.01494 0.1391H1.5c-0.37298 0 -0.744286 -0.1243 -1.029578 -0.3651C0.182585 10.6449 0 10.2955 0 9.90899V6.1114c0 -0.38646 0.182585 -0.73595 0.470422 -0.97885ZM7.75 9c0 -0.41421 -0.33579 -0.75 -0.75 -0.75s-0.75 0.33579 -0.75 0.75v4.197c0 0.4142 0.33579 0.75 0.75 0.75s0.75 -0.3358 0.75 -0.75V9Zm-3.46102 -0.75c0.41422 0 0.75 0.33579 0.75 0.75v2.6617c0 0.5353 -0.21262 1.0486 -0.5911 1.4271 -0.37848 0.3785 -0.89181 0.5911 -1.42707 0.5911 -0.41421 0 -0.75 -0.3358 -0.75 -0.75s0.33579 -0.75 0.75 -0.75c0.13743 0 0.26923 -0.0546 0.36641 -0.1518 0.09717 -0.0971 0.15176 -0.2289 0.15176 -0.3664V9c0 -0.41421 0.33579 -0.75 0.75 -0.75ZM10.4608 9c0 -0.41421 -0.3358 -0.75 -0.74998 -0.75 -0.41422 0 -0.75 0.33579 -0.75 0.75v2.6617c0 0.5353 0.21262 1.0486 0.5911 1.4271 0.37848 0.3785 0.89178 0.5911 1.42708 0.5911 0.4142 0 0.75 -0.3358 0.75 -0.75s-0.3358 -0.75 -0.75 -0.75c-0.1374 0 -0.2692 -0.0546 -0.3664 -0.1518 -0.0972 -0.0971 -0.1518 -0.2289 -0.1518 -0.3664V9Z"/>', '<circle cx="6" cy="6" r="3" /><path d="M8.12 8.12 12 12" /><path d="M20 4 8.12 15.88" /><circle cx="6" cy="18" r="3" /><path d="M14.8 14.8 20 20" />'],
    "Accounts": ["3.15 3.3 13.7 13.7", '<circle cx="10" cy="6.5" r="3.2"/><path d="M10 11c-3.6 0-6.5 2.5-6.5 5.5 0 .3.2.5.5.5h12a.5.5 0 0 0 .5-.5c0-3-2.9-5.5-6.5-5.5Z"/>', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />'],
    "Key": ["0 0 14 14", '<path fill-rule="evenodd" d="M10.2929 1.29289c0.3905 -0.390521 1.0237 -0.390521 1.4142 0l2 2c0.3905 0.39053 0.3905 1.02369 0 1.41422 -0.3905 0.39052 -1.0237 0.39052 -1.4142 0L11 3.41421l-1.08578 1.0858 1.29288 1.29288c0.3905 0.39053 0.3905 1.02369 0 1.41422 -0.3905 0.39052 -1.0237 0.39052 -1.41421 0L8.50001 5.91422 7.44619 6.96804C7.79807 7.56355 8 8.2582 8 9c0 2.2091 -1.79086 4 -4 4s-4 -1.7909 -4 -4c0 -2.20914 1.79086 -4 4 -4 0.74181 0 1.43646 0.20193 2.03198 0.55383l1.75731 -1.75732 0.0036 -0.00362 0.00362 -0.0036 2.49639 -2.4964ZM2 9c0 -1.10457 0.89543 -2 2 -2s2 0.89543 2 2c0 1.1046 -0.89543 2 -2 2s-2 -0.8954 -2 -2Z"/>', '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" /><circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />'],
    "Move": ["0 0 14 14", '<path fill-rule="evenodd" d="M13.85355 6.64645C14.04882 6.84171 14.04882 7.15829 13.85355 7.35355L10.35355 10.8536C10.21055 10.9966 9.9955 11.0393 9.80866 10.9619C9.62182 10.8845 9.5 10.7022 9.5 10.5L9.5 8L1 8C0.4477 8 0 7.55228 0 7C0 6.44771 0.4477 6 1 6L9.5 6L9.5 3.5C9.5 3.29777 9.62182 3.11545 9.80866 3.03806C9.9955 2.96067 10.21055 3.00345 10.35355 3.14645L13.85355 6.64645Z"/>', '<path d="M12 2v20" /><path d="m15 19-3 3-3-3" /><path d="m19 9 3 3-3 3" /><path d="M2 12h20" /><path d="m5 9-3 3 3 3" /><path d="m9 5 3-3 3 3" />'],
    "Compute": ["0 0 14 14", '<path fill-rule="evenodd" d="M3.5 0H10.5A2 2 0 0 1 12.5 2V12A2 2 0 0 1 10.5 14H3.5A2 2 0 0 1 1.5 12V2A2 2 0 0 1 3.5 0ZM4.25 2H9.75A0.75 0.75 0 0 1 10.5 2.75V4.25A0.75 0.75 0 0 1 9.75 5H4.25A0.75 0.75 0 0 1 3.5 4.25V2.75A0.75 0.75 0 0 1 4.25 2ZM3.9 6.5H4.85A0.4 0.4 0 0 1 5.25 6.9V7.85A0.4 0.4 0 0 1 4.85 8.25H3.9A0.4 0.4 0 0 1 3.5 7.85V6.9A0.4 0.4 0 0 1 3.9 6.5ZM6.525 6.5H7.475A0.4 0.4 0 0 1 7.875 6.9V7.85A0.4 0.4 0 0 1 7.475 8.25H6.525A0.4 0.4 0 0 1 6.125 7.85V6.9A0.4 0.4 0 0 1 6.525 6.5ZM9.15 6.5H10.1A0.4 0.4 0 0 1 10.5 6.9V7.85A0.4 0.4 0 0 1 10.1 8.25H9.15A0.4 0.4 0 0 1 8.75 7.85V6.9A0.4 0.4 0 0 1 9.15 6.5ZM3.9 8.75H4.85A0.4 0.4 0 0 1 5.25 9.15V10.1A0.4 0.4 0 0 1 4.85 10.5H3.9A0.4 0.4 0 0 1 3.5 10.1V9.15A0.4 0.4 0 0 1 3.9 8.75ZM6.525 8.75H7.475A0.4 0.4 0 0 1 7.875 9.15V10.1A0.4 0.4 0 0 1 7.475 10.5H6.525A0.4 0.4 0 0 1 6.125 10.1V9.15A0.4 0.4 0 0 1 6.525 8.75ZM9.15 8.75H10.1A0.4 0.4 0 0 1 10.5 9.15V10.1A0.4 0.4 0 0 1 10.1 10.5H9.15A0.4 0.4 0 0 1 8.75 10.1V9.15A0.4 0.4 0 0 1 9.15 8.75ZM3.9 11H4.85A0.4 0.4 0 0 1 5.25 11.4V12.35A0.4 0.4 0 0 1 4.85 12.75H3.9A0.4 0.4 0 0 1 3.5 12.35V11.4A0.4 0.4 0 0 1 3.9 11ZM6.525 11H7.475A0.4 0.4 0 0 1 7.875 11.4V12.35A0.4 0.4 0 0 1 7.475 12.75H6.525A0.4 0.4 0 0 1 6.125 12.35V11.4A0.4 0.4 0 0 1 6.525 11ZM9.15 11H10.1A0.4 0.4 0 0 1 10.5 11.4V12.35A0.4 0.4 0 0 1 10.1 12.75H9.15A0.4 0.4 0 0 1 8.75 12.35V11.4A0.4 0.4 0 0 1 9.15 11Z"/>', '<rect width="16" height="20" x="4" y="2" rx="2" /><line x1="8" x2="16" y1="6" y2="6" /><line x1="16" x2="16" y1="14" y2="18" /><path d="M16 10h.01" /><path d="M12 10h.01" /><path d="M8 10h.01" /><path d="M12 14h.01" /><path d="M8 14h.01" /><path d="M12 18h.01" /><path d="M8 18h.01" />'],
    "Confirm": ["0.047 0.047 13.905 13.905", '<path fill-rule="evenodd" d="M4.41074 12.9614c0.33597 0.1601 0.70344 0.2432 1.07562 0.2432l5.34604 0c1.2317 0 2.2798 -0.897 2.47 -2.1138l0.6259 -4.00329c0.1896 -1.213 -0.7483 -2.30892 -1.976 -2.30892l-3.28374 0 0 -2.35762c0 -0.8976 -0.72765 -1.625248 -1.62525 -1.625248 -0.5883 0 -1.13068 0.317918 -1.41809 0.831238L3.54788 5.33703c-0.12537 0.2239 -0.1912 0.47621 -0.1912 0.73282l0 5.44245c0 0.5783 0.33252 1.1052 0.85463 1.354l0.19943 0.0951ZM1.04363 5.52027c-0.264251 0 -0.517678 0.10497 -0.704531 0.29182 -0.186853 0.18686 -0.2918263 0.44028 -0.2918263 0.70453l5e-7 5.11258c0 0.2643 0.1049728 0.5177 0.2918258 0.7046 0.186852 0.1868 0.440279 0.2918 0.704531 0.2918l0.00021 0 0.49636 -0.0002c0.27606 -0.0001 0.49978 -0.224 0.49978 -0.5l0 -6.10534c0 -0.13265 -0.05271 -0.25986 -0.14652 -0.35363 -0.09382 -0.09378 -0.22105 -0.14643 -0.35369 -0.14637l-0.49614 0.00021Z" clip-rule="evenodd"/>', '<circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" />'],
    "Apply": ["0 0 14 14", '<path fill-rule="evenodd" d="M5.5 0c-0.55228 0 -1 0.447716 -1 1v0.5c0 0.55229 0.44772 1 1 1h3c0.55229 0 1 -0.44771 1 -1V1c0 -0.552285 -0.44771 -1 -1 -1h-3ZM3.24997 1H2.75c-0.82843 0 -1.5 0.67157 -1.5 1.5v10c0 0.8284 0.67157 1.5 1.5 1.5h8.5c0.8284 0 1.5 -0.6716 1.5 -1.5v-10c0 -0.82843 -0.6716 -1.5 -1.5 -1.5h-0.5v0.5c0 1.24264 -1.00739 2.25 -2.25003 2.25h-3c-1.24264 0 -2.25 -1.00736 -2.25 -2.25V1ZM9.95 5.9c0.3314 0.24853 0.3985 0.71863 0.15 1.05l-3 4c-0.23883 0.3184 -0.68483 0.3948 -1.01603 0.174l-1.5 -1c-0.34464 -0.22973 -0.43777 -0.69538 -0.20801 -1.04003 0.22977 -0.34464 0.69542 -0.43777 1.04007 -0.20801l0.90966 0.60645L8.9 6.05c0.24853 -0.33137 0.71863 -0.39853 1.05 -0.15Z" clip-rule="evenodd"/>', '<path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" />'],
    "Retry": ["0 0 14 14", '<path fill-rule="evenodd" d="M9.35355 0.146447c-0.143 -0.14299938 -0.35805 -0.1857772 -0.54489 -0.1083868C8.62182 0.115451 8.5 0.297769 8.5 0.5V2h-6C1.11929 2 0 3.11929 0 4.5V6c0 0.55228 0.447715 1 1 1 0.55228 0 1 -0.44772 1 -1V4.5c0 -0.27614 0.22386 -0.5 0.5 -0.5h6v1.5c0 0.20223 0.12182 0.38455 0.30866 0.46194 0.18684 0.07739 0.40189 0.03461 0.54489 -0.10839l2.50005 -2.5c0.1952 -0.19526 0.1952 -0.51184 0 -0.7071L9.35355 0.146447ZM5.19134 8.03806C5.37818 8.11545 5.5 8.29777 5.5 8.5V10h6c0.2761 0 0.5 -0.22386 0.5 -0.5V8c0 -0.55228 0.4477 -1 1 -1s1 0.44772 1 1v1.5c0 1.3807 -1.1193 2.5 -2.5 2.5h-6v1.5c0 0.2022 -0.12182 0.3845 -0.30866 0.4619 -0.18684 0.0774 -0.40189 0.0347 -0.54489 -0.1083l-2.5 -2.5c-0.19527 -0.1953 -0.19527 -0.5119 0 -0.7072l2.5 -2.49995c0.143 -0.143 0.35805 -0.18578 0.54489 -0.10839Z" clip-rule="evenodd"/>', '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />'],
    "Install": ["0.046 0.046 13.908 13.908", '<path fill-rule="evenodd" d="M1.54614 2.81527v9.43413c0 0.1129 0.09153 0.2044 0.20444 0.2044H12.2494c0.1129 0 0.2044 -0.0915 0.2044 -0.2044V2.81527H1.54614ZM1.75058 0.0461426C0.809244 0.0461426 0.0461426 0.809244 0.0461426 1.75058V12.2494c0 0.9413 0.7631014 1.7044 1.7044374 1.7044H12.2494c0.9413 0 1.7044 -0.7631 1.7044 -1.7044V1.75058c0 -0.941336 -0.7631 -1.7044374 -1.7044 -1.7044374H1.75058ZM3.75 7.74994c0 -0.41421 0.33579 -0.75 0.75 -0.75h1.75v-1.75c0 -0.41421 0.33579 -0.75 0.75 -0.75s0.75 0.33579 0.75 0.75v1.75H9.5c0.41421 0 0.75 0.33579 0.75 0.75s-0.33579 0.75 -0.75 0.75H7.75v1.74996c0 0.4143 -0.33579 0.75 -0.75 0.75s-0.75 -0.3357 -0.75 -0.75V8.49994H4.5c-0.41421 0 -0.75 -0.33579 -0.75 -0.75Z" clip-rule="evenodd"/>', '<path d="M12 22V12" /><path d="M16 17h6" /><path d="M19 14v6" /><path d="M21 10.535V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.675-.955" /><path d="M3.29 7 12 12l8.71-5" /><path d="m7.5 4.27 8.997 5.148" />'],
    "Update": ["0.013 0.013 13.974 13.974", '<path fill-rule="evenodd" d="M7.88332 0.0461506c-0.99185 -0.1202249 -1.99495 0.1032134 -2.842 0.6330544C4.253 1.17231 3.64418 1.90305 3.30086 2.76333c-0.42873 0.0473 -0.84627 0.1694 -1.23354 0.36115 -0.43457 0.21516 -0.8225 0.51382 -1.141648 0.87891 -0.644549 0.73733 -0.9697938 1.70051 -0.904186 2.67764 0.0656077 0.97714 0.516694 1.88819 1.254024 2.53274 0.38065 0.33275 0.8215 0.5804 1.29338 0.73311C2.94178 7.83768 4.78379 6.2356 7 6.2356c0.8376 0 1.62279 0.22956 2.29462 0.62841 0.65599 -0.24741 1.40648 -0.13529 1.96588 0.31874 0.6634 0.53852 0.9115 1.43908 0.6173 2.24137l-0.2064 0.56274c0.4578 -0.1352 0.8836 -0.37126 1.2443 -0.69532 0.588 -0.52837 0.9618 -1.254 1.0507 -2.03949 0.0889 -0.7855 -0.1133 -1.57633 -0.5684 -2.22274 -0.4174 -0.593 -1.021 -1.02671 -1.7119 -1.23428 -0.1253 -0.92329 -0.543 -1.78423 -1.1943 -2.45516C9.79584 0.622997 8.87518 0.166376 7.88332 0.0461506ZM7 8.9856c-0.9665 0 -1.75 0.7835 -1.75 1.75s0.7835 1.75 1.75 1.75c0.43241 0 0.82649 -0.1559 1.13202 -0.4154 0.3157 -0.2681 0.78901 -0.2296 1.05717 0.0861 0.26815 0.3157 0.22961 0.789 -0.08609 1.0572 -0.56647 0.4811 -1.30177 0.7721 -2.1031 0.7721 -1.79493 0 -3.25 -1.4551 -3.25 -3.25 0 -1.79493 1.45507 -3.25 3.25 -3.25 0.85134 0 1.62578 0.32711 2.20498 0.86245l0.39752 -0.24845c0.27174 -0.16984 0.6214 -0.14827 0.8702 0.05368 0.2488 0.20194 0.3418 0.53965 0.2315 0.84051l-0.5455 1.48751c-0.01 0.0289 -0.0218 0.057 -0.0352 0.0843 -0.0357 0.073 -0.0823 0.1383 -0.13726 0.1944 -0.0849 0.087 -0.19164 0.1542 -0.31391 0.1919 -0.05606 0.0175 -0.11447 0.0284 -0.17414 0.0322 -0.06555 0.0043 -0.13016 -0.0001 -0.19252 -0.0123l-1.4331 -0.2471c-0.30649 -0.0529 -0.54857 -0.2894 -0.60851 -0.5946 -0.05994 -0.30515 0.0747 -0.61567 0.33844 -0.7805l0.23845 -0.14903C7.59128 9.06353 7.30463 8.9856 7 8.9856Z" clip-rule="evenodd"/>', '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />'],
    "Sync": ["0 -0.228 14 14", '<path fill-rule="evenodd" d="M4 5.5429 4 4.25l-1 0c-0.55229 0 -1 0.44772 -1 1l0 3.5c0 0.55229 0.44772 1 1 1l1 0c0.55228 0 1 0.4477 1 1s-0.44772 1 -1 1l-1 0C1.34315 11.75 -1.371e-7 10.4069 -2.095e-7 8.75l-1.53e-7 -3.5C-4.35e-7 3.59315 1.34314 2.25 3 2.25l1 0L4 0.95711c0 -0.445452 0.53857 -0.668537 0.85355 -0.353555l2.2929 2.292895c0.19526 0.19526 0.19526 0.51184 0 0.70711l-2.2929 2.29289C4.53857 6.21143 4 5.98835 4 5.5429Zm6 6.2071 0 1.2929c0 0.4454 -0.53857 0.6685 -0.85355 0.3536l-2.2929 -2.2929c-0.19526 -0.1953 -0.19526 -0.5119 0 -0.7072l2.2929 -2.29284c0.31498 -0.31499 0.85355 -0.0919 0.85355 0.35355L10 9.75l1 0c0.5523 0 1 -0.44771 1 -1l0 -3.5c0 -0.55228 -0.4477 -1 -1 -1l-1 0c-0.55229 0 -1 -0.44771 -1 -1 0 -0.55228 0.44771 -1 1 -1l1 0c1.6569 0 3 1.34315 3 3l0 3.5c0 1.6569 -1.3431 3 -3 3l-1 0Z"/>', '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" />'],
    "Empty": ["0 0 14 14", '<path fill-rule="evenodd" d="M5.5 0c-0.55228 0 -1 0.447716 -1 1v0.5c0 0.55229 0.44772 1 1 1h3c0.55229 0 1 -0.44771 1 -1V1c0 -0.552285 -0.44771 -1 -1 -1h-3ZM3.24997 1H2.75c-0.82843 0 -1.5 0.67157 -1.5 1.5v10c0 0.8284 0.67157 1.5 1.5 1.5h8.5c0.8284 0 1.5 -0.6716 1.5 -1.5v-10c0 -0.82843 -0.6716 -1.5 -1.5 -1.5h-0.5v0.5c0 1.24264 -1.00739 2.25 -2.25003 2.25h-3c-1.24264 0 -2.25 -1.00736 -2.25 -2.25V1Zm0.5 7.5c0 -0.41421 0.33579 -0.75 0.75 -0.75h5c0.41421 0 0.75003 0.33579 0.75003 0.75s-0.33582 0.75 -0.75003 0.75h-5c-0.41421 0 -0.75 -0.33579 -0.75 -0.75Z" clip-rule="evenodd"/>', '<path d="M16 5H3" /><path d="M11 12H3" /><path d="M16 19H3" /><path d="m15.5 9.5 5 5" /><path d="m20.5 9.5-5 5" />'],
    "Import": ["0 0 14 14", '<path fill-rule="evenodd" d="M1.44 0.44A1.5 1.5 0 0 1 2.5 0h6a0.5 0.5 0 0 1 0.354 0.146l4 4A0.5 0.5 0 0 1 13 4.5v8a1.5 1.5 0 0 1 -1.5 1.5h-9A1.5 1.5 0 0 1 1 12.5v-11c0 -0.398 0.158 -0.78 0.44 -1.06Zm5.747 2.993 0.104 0.104c0.116 0.076 0.216 0.176 0.292 0.292l1.854 1.854a0.625 0.625 0 0 1 -0.442 1.067h-1.25v3.625a1 1 0 1 1 -2 0V6.75h-1.25a0.625 0.625 0 0 1 -0.442 -1.067L5.907 3.83c0.076 -0.116 0.176 -0.216 0.292 -0.292l0.104 -0.104a0.625 0.625 0 0 1 0.884 0Z" clip-rule="evenodd"/>', '<path d="M12 3v12" /><path d="m8 11 4 4 4-4" /><path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4" />'],
    "Export": ["0 0 14 14", '<path fill-rule="evenodd" d="M1.44 0.44A1.5 1.5 0 0 1 2.5 0h6a0.5 0.5 0 0 1 0.354 0.146l4 4A0.5 0.5 0 0 1 13 4.5v8a1.5 1.5 0 0 1 -1.5 1.5h-9A1.5 1.5 0 0 1 1 12.5v-11c0 -0.398 0.158 -0.78 0.44 -1.06Zm5.747 10.502 0.104 -0.104c0.116 -0.076 0.216 -0.176 0.292 -0.292l1.854 -1.854a0.625 0.625 0 0 0 -0.442 -1.067h-1.25V4a1 1 0 0 0 -2 0v3.625h-1.25a0.625 0.625 0 0 0 -0.442 1.067l1.854 1.854c0.076 0.116 0.176 0.216 0.292 0.292l0.104 0.104a0.625 0.625 0 0 0 0.884 0Z" clip-rule="evenodd"/>', '<path d="M14 2v5a1 1 0 001 1h5" /><path d="M4 9.344V4a2 2 0 012-2h8a2.4 2.4 0 011.706.706l3.588 3.588A2.4 2.4 0 0120 8v12a2 2 0 01-2 2H6a2 2 0 01-1.821-1.172" /><path d="m7 12-3 3" /><path d="m7 18-3-3h8" />'],
    "Github": ["0 0 24 24", '<path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />'],
    "Expand": ["3.6 2.95 12.8 12.8", '<path d="M10 13.4 3.6 7l1.7-1.7L10 10l4.7-4.7L16.4 7 10 13.4Z" />', '<path d="m6 9 6 6 6-6" />'],
    "UpToDate": ["0.013 -0.306 13.974 13.974", '<path fill-rule="evenodd" d="M7.88332 0.11451c-0.99185 -0.12022494 -1.99495 0.103213 -2.842 0.633054C4.253 1.24066 3.64418 1.97141 3.30086 2.83169c-0.42873 0.0473 -0.84627 0.1694 -1.23354 0.36115 -0.43457 0.21516 -0.8225 0.51382 -1.141648 0.87891 -0.644549 0.73733 -0.9697938 1.7005 -0.904186 2.67764 0.0656077 0.97714 0.516694 1.88819 1.254024 2.53274 0.31549 0.27578 0.67232 0.49311 1.0539 0.64638 0.02237 -0.03391 0.04589 -0.06735 0.07059 -0.10028 0.66274 -0.88366 1.91634 -1.06274 2.8 -0.4l0.52779 0.39584L8.50518 6.6995c0.73384 -0.82556 1.99802 -0.89993 2.82352 -0.16609 0.8256 0.73384 0.9 1.99798 0.1661 2.82355l-0.7382 0.83044h0.0163l0.003 0c0.7905 -0.0047 1.5518 -0.29913 2.1398 -0.8275 0.588 -0.52837 0.9618 -1.254 1.0507 -2.03949 0.0889 -0.7855 -0.1133 -1.57633 -0.5684 -2.22274 -0.4174 -0.59301 -1.021 -1.02671 -1.7119 -1.23428 -0.1253 -0.92329 -0.543 -1.78423 -1.1943 -2.45516C9.79584 0.691356 8.87518 0.234735 7.88332 0.11451ZM10.5606 8.5265c0.2751 -0.30959 0.2473 -0.78364 -0.0623 -1.05883 -0.3096 -0.27519 -0.78367 -0.2473 -1.05886 0.06229L5.89792 11.5142 4.45 10.4282c-0.33137 -0.2485 -0.80147 -0.1813 -1.05 0.15 -0.24853 0.3314 -0.18137 0.8015 0.15 1.05l2 1.5c0.31205 0.2341 0.75141 0.1898 1.01056 -0.1017l4.00004 -4.5Z" clip-rule="evenodd"/>', '<path d="M21.801 10A10 10 0 1 1 17 3.335" /><path d="m9 11 3 3L22 4" />'],
    "UpdateAvailable": ["0 0.096 14 14", '<path fill-rule="evenodd" d="M5.25 3.49994 11.9563 0.794702C12.9396 0.412306 14 1.13767 14 2.19271v8.22609c0 1.0238 -1.003 1.7468 -1.9743 1.423L5.25 9.49994v-6ZM3 3.5h1v7c0 0.5523 0.44772 1 1 1h0.5c0.55228 0 1 0.4477 1 1s-0.44772 1 -1 1H5c-1.65685 0 -3 -1.3431 -3 -3V9.32929C0.834808 8.91746 0 7.80622 0 6.5c0 -1.65685 1.34315 -3 3 -3Z" clip-rule="evenodd"/>', '<circle cx="12" cy="12" r="10" /><path d="m16 12-4-4-4 4" /><path d="M12 16V8" />'],
    "WhatsNew": ["0 0.255 14 14", '<path d="M4.657 0.626a0.75 0.75 0 1 0 -0.804 1.267l0.958 0.607H1.5C0.778 2.5 0 2.989 0 3.806v1.416c0 0.762 0.677 1.24 1.354 1.3a0.497 0.497 0 0 0 -0.017 0.005h5.038V3.884h1.25v2.643h5.038a0.493 0.493 0 0 0 -0.018 -0.006C13.324 6.461 14 5.984 14 5.222V3.806c0 -0.817 -0.778 -1.306 -1.5 -1.306H9.189l0.958 -0.607A0.75 0.75 0 0 0 9.344 0.626L7 2.112 4.657 0.626Z"/><path d="M13 7.777H7.625l0 6.223 3.875 0a1.5 1.5 0 0 0 1.5 -1.5V7.777Z"/><path d="M6.375 7.777H1V12.5A1.5 1.5 0 0 0 2.5 14l3.875 0 0 -6.223Z"/><path d="M4.697 2.755H9.197A0.625 0.625 0 0 1 9.197 4.005H4.697A0.625 0.625 0 0 1 4.697 2.755Z"/>', '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" />']
  };
  // The markup for one glyph, sized by the font size of whatever holds it (.tt-glyph in Tokens.css),
  // in the ink of its control. A glyph with a line drawing carries both, as GlimStone's glyphArt()
  // does: on the line set's grid, with the filled one scaled onto it from its own viewBox, so
  // Glyphs.css can show the one data-tt-glyphs asks for without a redraw. A picture that never meets
  // the page's sheets, such as a data URL, names the style and gets that drawing alone.
  function glyph(name, style) {
    var d = GLYPHS[name];
    if (!d) return "";
    var box = d[0], art = d[1];
    if (d[2] && style !== "filled") {
      var b = box.split(" ").map(Number), s = 24 / b[2], fit = function (n) { return +n.toFixed(4); };
      box = "0 0 24 24";
      art = (style === "line" ? "" : '<g class="tt-glyph-filled" transform="matrix(' + [fit(s), 0, 0, fit(s), fit(-b[0] * s), fit(-b[1] * s)].join(" ") + ')">' + d[1] + "</g>") +
        '<g class="tt-glyph-line" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + d[2] + "</g>";
    }
    return '<svg class="tt-glyph" viewBox="' + box + '" fill="currentColor" aria-hidden="true" focusable="false">' + art + "</svg>";
  }

  // One trash can for every icon-only destructive control, GlimStone's Trash at the 15px these
  // controls were measured with.
  var TT_TRASH_SVG = glyph("Trash").replace('class="tt-glyph"', 'width="15" height="15"');

  // The icon-only delete badge that stands in for a native remove control. A span rather than a
  // button, which Unraid's global CSS would bloat, so it carries the role and keys itself.
  function delIcon(label, run) {
    var b = document.createElement("span");
    b.className = "tt-b-del tt-b-delicon";
    b.innerHTML = TT_TRASH_SVG;
    b.setAttribute("role", "button"); b.tabIndex = 0;
    b.setAttribute("title", label); b.setAttribute("aria-label", label);
    b.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); run(); });
    b.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); run(); } });
    return b;
  }

  // The icon pipeline. Ink-flattening (feColorMatrix to one flat colour) looks sharp on a real
  // glyph but turns a full-colour icon with a coloured background and a mark on top into one blob.
  // Luminance tinting (pixel luminance x target) is safe on anything but never looks as crisp. So
  // the pipeline works out what kind of picture an icon is, and finds a better one when needed:
  //   1. Measure the luminance spread over the opaque pixels on a canvas. A low spread means the
  //      artwork is one tone and flattening loses nothing. It is local, so it runs first.
  //   2. Look for a simple-icons (CC0-1.0) glyph, which is monochrome by construction.
  //   3. Otherwise tint the best colour source: dashboard-icons (Apache-2.0) before the
  //      container's own icon.
  // The engine answers steps 2 and 3 from its cache and fetches only on its own workers (see
  // internal/iconsrc), so the browser never waits on a CDN. It also marks a container whose icon
  // differs from the one its template ships (see internal/tmplicon): the user set that icon, so
  // steps 2 and 3 never replace it, and step 1 and the mode below colour it.
  //
  // tt.iconmode is the global default and tt.iconov holds per-item pins:
  //   auto    the chain above (default)
  //   native    no recolouring, but a curated colour icon still beats a poor shipped one
  //   flat      always flatten, whatever the heuristic says
  //   tint      always tint
  //   original  the item's own icon, never swapped, coloured by the global mode like any other;
  //             offered per item only, and "native" is the way to leave an icon uncoloured
  var ICON_PROXY = "/plugins/towertorch/server/ttapi.php";
  var ICON_MODES = ["auto", "native", "flat", "tint", "original"];
  // Luminance spread on a 0-255 scale, measured over the 55 containers of a real box. The values
  // are bimodal: flat glyphs land at 0.0-3.4 (Plex 0.53, Nginx 0.79), anything with
  // internal structure at 17.3 and up (CrowdSec 17.3, Unraid's question.png 19.8, OpenCloud 39.0),
  // and 12 sits in the empty gap. Borderline icons get tinted, because flattening one that needed
  // a tint destroys it: at 32 question.png lost its "?" and became a white disc.
  var ICON_SIMPLE_MAX = 12;
  var ICON_ALPHA_MIN = 20;    // a pixel counts as "content" above this alpha
  var icoRes = {};            // normalised name -> {kind, source, slug}
  var icoApp = {};            // normalised name -> the app the engine looks it up as
  var icoWant = {};           // names asked for but not yet answered
  var icoInflight = false, icoTimer = null, icoLast = 0;
  var icoListeners = [];
  var icoSimple = {};         // icon URL -> { s: luminance stddev or -1, t: tile or null }
  var icoMeasuring = {};

  function icoNorm(n) { return String(n == null ? "" : n).trim().toLowerCase(); }
  function icoValidMode(m) { return ICON_MODES.indexOf(m) >= 0 ? m : null; }
  // The global default. Anything unrecognised (or unset) is "auto", and so is "original", which
  // takes its colouring from here.
  function iconGlobalMode() { var m = icoValidMode(g("tt.iconmode", "auto")); return m && m !== "original" ? m : "auto"; }
  // Per-item pins share one tt.* key, keyed "<scope>:<lowercased name>", so the settings sync
  // carries them.
  function iconOverrides() { try { var j = JSON.parse(g("tt.iconov", "null")); return (j && typeof j === "object") ? j : {}; } catch (e) { return {}; } }
  function iconOverride(scope, name) { return icoValidMode(iconOverrides()[scope + ":" + icoNorm(name)]) || ""; }
  function setIconOverride(scope, name, mode) {
    var all = iconOverrides(), k = scope + ":" + icoNorm(name);
    if (icoValidMode(mode)) all[k] = mode; else delete all[k];
    s("tt.iconov", JSON.stringify(all));
  }
  // The mode actually in force for one item: its own pin, else the global default.
  function iconMode(scope, name) { return iconOverride(scope, name) || iconGlobalMode(); }

  // Steps 2 and 3: one batched POST per page, answered from the engine's cache. Names still being
  // looked up come back "pending" and are asked for again later. apps maps a name to the app its
  // container's image runs, which the engine looks up in the name's place. A caller that passes no
  // apps leaves the ones it has alone.
  function iconWant(names, apps) {
    var fresh = false;
    for (var i = 0; i < (names || []).length; i++) {
      var k = icoNorm(names[i]);
      if (!k) continue;
      var app = apps ? icoNorm(apps[names[i]]) : icoApp[k] || "";
      if ((icoApp[k] || "") !== app) {
        if (app) icoApp[k] = app; else delete icoApp[k];
        delete icoRes[k];
      }
      if (icoRes[k] || icoWant[k]) continue;
      icoWant[k] = 1; fresh = true;
    }
    // Pending names are asked for at most every 6s, so a page full of them does not hammer the
    // engine while its workers warm the cache.
    var pending = false, kk;
    for (kk in icoRes) { if (icoRes[kk] && icoRes[kk].kind === "pending") { pending = true; break; } }
    if (fresh || (pending && Date.now() - icoLast > 6000)) icoFlush();
  }
  function icoFlush() {
    if (icoInflight) return;
    var names = [], apps = {}, k;
    for (k in icoWant) names.push(k);
    for (k in icoRes) { if (icoRes[k] && icoRes[k].kind === "pending") names.push(k); }
    if (!names.length) return;
    names.forEach(function (n) { if (icoApp[n]) apps[n] = icoApp[n]; });
    icoInflight = true; icoLast = Date.now();
    var tok = "";
    try {
      if (typeof window.csrf_token === "string" && window.csrf_token) tok = window.csrf_token;
      else { var f = document.querySelector('input[name="csrf_token"]'); if (f && f.value) tok = f.value; else { var m = (document.cookie || "").match(/csrf_token=([0-9A-Za-z]+)/); if (m) tok = m[1]; } }
    } catch (e) {}
    fetch(ICON_PROXY + "?path=icons", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: (tok ? "csrf_token=" + encodeURIComponent(tok) + "&" : "") + "data=" + encodeURIComponent(JSON.stringify({ names: names, apps: apps }))
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      icoInflight = false;
      // A 502 from the proxy (engine stopped) or an engine without the icons endpoint: settle
      // every name on "none" so the page keeps its native icons and stops asking until a reload.
      if (!j || typeof j !== "object") { icoSettleNone(); return; }
      var changed = false;
      Object.keys(j).forEach(function (n) {
        var key = icoNorm(n), v = j[n] || {};
        var was = icoRes[key];
        if (!was || was.kind !== v.kind || was.own !== !!v.own) changed = true;
        icoRes[key] = { kind: v.kind || "none", source: v.source || "", slug: v.slug || "", own: !!v.own };
        delete icoWant[key];
      });
      // The engine skips a name it normalises to nothing; left waiting, it would be asked for again
      // at once by icoDrain, without end.
      names.forEach(function (key) {
        if (!icoWant[key]) return;
        delete icoWant[key];
        if (!icoRes[key]) { icoRes[key] = { kind: "none", source: "", slug: "" }; changed = true; }
      });
      if (changed) { icoPolls = 0; icoNotify(); }
      icoDrain();
    }).catch(function () { icoInflight = false; icoSettleNone(); icoDrain(); });
  }
  // icoFlush skips names asked for while a batch is in flight, and the Plugins tab asks row by
  // row, so drain the queue after each batch and keep asking while anything is pending.
  function icoDrain() {
    if (Object.keys(icoWant).length) { setTimeout(icoFlush, 0); return; }
    icoPoll();
  }
  // The Plugins and VM tabs do not repaint on their own, so the pipeline polls for pending names
  // itself. It stops once nothing is pending or after icoPollMax tries, so a name the engine can
  // never resolve does not poll forever.
  var icoPollT = null, icoPolls = 0, icoPollMax = 10;
  function icoPoll() {
    if (icoPollT || icoPolls >= icoPollMax) return;
    var pending = false;
    for (var k in icoRes) { if (icoRes[k] && icoRes[k].kind === "pending") { pending = true; break; } }
    if (!pending) return;
    icoPollT = setTimeout(function () { icoPollT = null; icoPolls++; icoFlush(); }, 4000);
  }
  // On failure every name still waited on becomes "none", which means the native icon.
  function icoSettleNone() {
    var changed = false;
    Object.keys(icoWant).forEach(function (key) { if (!icoRes[key]) { icoRes[key] = { kind: "none", source: "", slug: "" }; changed = true; } delete icoWant[key]; });
    if (changed) icoNotify();
  }
  function icoNotify() {
    clearTimeout(icoTimer);
    icoTimer = setTimeout(function () { icoListeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }, 30);
  }
  // An area script registers one repaint callback. It fires only when an answer changed, so it
  // cannot become a render loop.
  function onIconsResolved(fn) { if (typeof fn === "function" && icoListeners.indexOf(fn) < 0) icoListeners.push(fn); }
  function iconResult(name) { return icoRes[icoNorm(name)] || null; }
  // The engine serves its cached artwork as image/svg+xml through the same-origin proxy, so an
  // <img> can point at it and the canvas heuristic can read it back without tainting. The browser
  // keeps that artwork for a day, so the URL names the answer and a corrected one is not hidden.
  function iconSvgUrl(name) {
    var k = icoNorm(name), r = icoRes[k], url = ICON_PROXY + "?path=iconsvg&name=" + encodeURIComponent(icoApp[k] || k);
    return r && r.slug ? url + "&v=" + encodeURIComponent(r.source + "/" + r.slug) : url;
  }

  // Step 1: draw the icon small and take the standard deviation of luminance over its opaque
  // pixels, cached per URL. Until a measurement lands the caller uses the safe tint, and the
  // repaint callback upgrades it afterwards. The same pass tells whether the picture is a tile
  // (see iconTileOf), so the two never need a second load.
  function iconSpread(url) {
    var m = icoMeasure(url);
    return m && m.s >= 0 ? m.s : null;
  }
  function iconTile(url) {
    var m = icoMeasure(url);
    return m && m.t ? m.t : null;
  }
  function icoMeasure(url) {
    if (!url) return null;
    if (icoSimple[url] != null) return icoSimple[url];
    try { var c = sessionStorage.getItem("ttico2:" + url); if (c != null) { icoSimple[url] = JSON.parse(c); return icoSimple[url]; } } catch (e) {}
    if (icoMeasuring[url]) return null;
    icoMeasuring[url] = 1;
    var probe = new Image();
    var done = function (v) {
      icoSimple[url] = v; delete icoMeasuring[url];
      try { sessionStorage.setItem("ttico2:" + url, JSON.stringify(v)); } catch (e2) {}
      icoNotify();
    };
    probe.onerror = function () { done({ s: -1 }); };
    probe.onload = function () {
      try {
        var W = 48, cv = document.createElement("canvas"); cv.width = cv.height = W;
        var cx = cv.getContext("2d", { willReadFrequently: true });
        var nw = probe.naturalWidth || W, nh = probe.naturalHeight || W;
        var sc = Math.min(W / nw, W / nh), dw = nw * sc, dh = nh * sc;
        cx.drawImage(probe, (W - dw) / 2, (W - dh) / 2, dw, dh);
        done(iconMeasurePixels(cx.getImageData(0, 0, W, W).data, W));
      } catch (e3) { done({ s: -1 }); }     // a tainted canvas (cross-origin icon) lands here
    };
    probe.src = url;
    return null;
  }
  // Pure over an RGBA buffer, so a test can feed it pictures. s is the luminance spread (-1 when
  // there is too little content to judge), t the tile description or null.
  function iconMeasurePixels(d, W) {
    var n = 0, sum = 0, sq = 0, lum = [], span = 0;
    for (var y = 0; y < W; y++) {
      var first = -1, last = -1;
      for (var x = 0; x < W; x++) {
        var i = (y * W + x) * 4;
        if (d[i + 3] <= ICON_ALPHA_MIN) continue;
        var L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        n++; sum += L; sq += L * L; lum.push(L);
        if (first < 0) first = x;
        last = x;
      }
      if (first >= 0) span += last - first + 1;
    }
    if (n < 16) return { s: -1 };
    var mean = sum / n, varc = Math.max(0, sq / n - mean * mean);
    return { s: Math.round(Math.sqrt(varc) * 100) / 100, t: iconTileOf(lum, n / span) };
  }
  // A tile is artwork drawn onto an opaque plate, such as a rounded square, a disc or a chip seen
  // at an angle, rather than cut out of transparency. Flattening keeps only the outline, so a
  // tile flattens to a blank shape. What carries the picture is the mark's contrast against the
  // plate: bg and mk are the plate's and the mark's luminance (0-1), mark says which is lighter.
  // fill is the share of each row's run from its first to its last opaque pixel that is opaque: a
  // plate of any outline fills its rows, a glyph has gaps between its strokes.
  var ICON_TILE_FILL = 0.9;
  var ICON_TILE_STEP = 48;     // luminance a pixel must differ from the plate by to count as mark
  function iconTileOf(lum, fill) {
    if (fill < ICON_TILE_FILL) return null;
    var hist = [], b, best = 0;
    for (b = 0; b < 16; b++) hist[b] = 0;
    lum.forEach(function (L) { hist[Math.min(15, Math.floor(L / 16))]++; });
    for (b = 1; b < 16; b++) if (hist[b] > hist[best]) best = b;
    var plate = 0, pn = 0, light = 0, dark = 0;
    lum.forEach(function (L) {
      var k = Math.min(15, Math.floor(L / 16));
      if (Math.abs(k - best) <= 1) { plate += L; pn++; }
    });
    plate /= pn;
    var lsum = 0, dsum = 0;
    lum.forEach(function (L) { if (L > plate + ICON_TILE_STEP) { light++; lsum += L; } else if (L < plate - ICON_TILE_STEP) { dark++; dsum += L; } });
    if (Math.max(light, dark) < lum.length * 0.03) return null;   // a plain plate: nothing to keep
    var r2 = function (v) { return Math.round(v / 255 * 100) / 100; };
    return light >= dark ? { bg: r2(plate), mk: r2(lsum / light), mark: "light" } : { bg: r2(plate), mk: r2(dsum / dark), mark: "dark" };
  }

  // Pure but for the global mode an original logo follows, so a DOM test can pin every branch
  // without a browser.
  //   treat: "flat" | "tint" | "native"      what to do to the pixels
  //   src:   "native" | "glyph" | "color"    which picture to do it to
  //   tile:  the tile iconTile() found, for "knock"
  // own is the engine's mark on an icon the user set. It and "original" keep the item's own
  // picture by ignoring the curated kind, and nothing else changes.
  // A glyph is only chosen when it will be inked, since an un-inked monochrome glyph on a dark
  // card is a black square. A tile is never flattened whole: "knock" inks its mark and drops the
  // plate, the flat look without the blank square.
  function iconPlan(mode, kind, spread, tile, own) {
    if (mode === "original") { mode = iconGlobalMode(); own = true; }
    if (own) kind = "";
    if (mode === "native") return { treat: "native", src: kind === "color" ? "color" : "native", why: "mode:native" };
    if (mode === "tint") return { treat: "tint", src: kind === "color" ? "color" : "native", why: "mode:tint" };
    if (mode === "flat") {
      if (kind === "glyph") return { treat: "flat", src: "glyph", why: "mode:flat" };
      if (tile) return { treat: "knock", src: "native", why: "mode:flat tile", tile: tile };
      if (spread == null) return { treat: "tint", src: "native", why: "mode:flat unmeasured" };
      return { treat: "flat", src: "native", why: "mode:flat" };
    }
    if (spread != null && spread < ICON_SIMPLE_MAX) {
      if (tile) return { treat: "knock", src: "native", why: "simple tile:" + spread, tile: tile };
      return { treat: "flat", src: "native", why: "simple:" + spread };
    }
    if (kind === "glyph") return { treat: "flat", src: "glyph", why: "glyph" };
    if (kind === "color") return { treat: "tint", src: "color", why: "color" };
    return { treat: "tint", src: "native", why: spread == null ? "unmeasured" : "complex:" + spread };
  }

  // The filter for "knock": the mark's contrast against the plate becomes alpha, ramping from a
  // fifth of the way to the mark up to two thirds, and the picture's own alpha masks the result.
  // Both levels are rounded to sixteenths to keep the filters on a page few. Without an ink it
  // answers "", like the flat filter, and the icon stays native. A strength below 100 lays the
  // knocked mark over the faded original, in tenths for the same reason.
  function iconKnockFilter(ink, tile, strength) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(ink || "").replace(/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i, "#$1$1$2$2$3$3"));
    if (!m || !tile) return "";
    var q = function (v) { return Math.round(Math.max(0, Math.min(1, v)) * 16); };
    var bq = q(tile.bg), mq = q(tile.mk), sq = Math.round(Math.max(10, Math.min(100, strength || 100)) / 10);
    var id = "tt-knock-" + bq + "-" + mq + "-" + (m[1] + m[2] + m[3]).toLowerCase() + (sq < 10 ? "-s" + sq : "");
    var host = document.getElementById("tt-knock-svg");
    if (!host) {
      host = document.createElement("div"); host.id = "tt-knock-svg"; host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      document.body.appendChild(host);
      icoKnock = {};
    }
    if (!icoKnock[id]) {
      // alpha = c * luminance + d; c turns negative for a mark darker than its plate
      var bg = bq / 16, mk = mq / 16, from = bg + (mk - bg) / 5, to = bg + (mk - bg) * 2 / 3;
      var c = 1 / (to - from), d = -c * from;
      var ch = function (h) { return (parseInt(h, 16) / 255).toFixed(4); };
      var f = function (x) { return x.toFixed(4); };
      var vals = "0 0 0 0 " + ch(m[1]) + " 0 0 0 0 " + ch(m[2]) + " 0 0 0 0 " + ch(m[3]) + " " + f(c * 0.2126) + " " + f(c * 0.7152) + " " + f(c * 0.0722) + " 0 " + f(d);
      var blend = sq < 10 ? '<feComponentTransfer in="kk" result="top"><feFuncA type="linear" slope="' + sq / 10 + '"/></feComponentTransfer><feComponentTransfer in="SourceGraphic" result="under"><feFuncA type="linear" slope="' + (10 - sq) / 10 + '"/></feComponentTransfer><feMerge><feMergeNode in="under"/><feMergeNode in="top"/></feMerge>' : "";
      icoKnock[id] = '<filter id="' + id + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="' + vals + '" result="k"/><feComposite in="k" in2="SourceGraphic" operator="in"' + (blend ? ' result="kk"' : "") + "/>" + blend + "</filter>";
      host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + Object.keys(icoKnock).map(function (k) { return icoKnock[k]; }).join("") + "</svg>";
    }
    return "url(#" + id + ")";
  }
  var icoKnock = {};

  // Unraid's stand-in for a container without an icon is a grey disc with a question mark, which
  // reads as an error and flattens to a blank disc. TowerTorch shows GlimStone's container glyph instead,
  // in a neutral grey that the tint and the flat filter recolour like any other one-tone icon, or
  // the logo of the app the container runs when the caller knows one.
  var ICON_PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + GLYPHS.Containers[0] + '" width="96" height="96" fill="#8a8a8a">' + GLYPHS.Containers[1] + "</svg>");
  function iconPlaceholder(src, logo) {
    return /\/dynamix\.docker\.manager\/images\/question\.png(\?|$)/.test(String(src || "")) ? logo || ICON_PLACEHOLDER : "";
  }

  // The room every window, menu and bubble keeps from the viewport's edges, 16px and 24px on a wide
  // screen. Tokens.css carries the same numbers as --tt-edge for the size caps.
  function edge() {
    return window.innerWidth >= 1440 ? 24 : 16;   // the viewport width, as in the min-width query beside --tt-edge
  }
  // left and top for a box of w by h under the anchor rect r, or above it when the page ends first,
  // kept edge() inside the viewport. alignEnd lines its right edge up with the anchor's.
  function placeAt(r, w, h, gap, alignEnd) {
    var m = edge(), vw = document.documentElement.clientWidth || window.innerWidth, vh = document.documentElement.clientHeight || window.innerHeight;
    var top = r.bottom + gap + h > vh - m && r.top - gap - h >= m ? r.top - gap - h : r.bottom + gap;
    var left = alignEnd ? r.right - w : r.left;
    return { left: Math.max(m, Math.min(left, vw - w - m)), top: Math.max(m, Math.min(top, vh - h - m)) };
  }

  // TowerTorch's colour picker, drawn in the page, so no colour field opens the system's
  // own picker window. Its presets are GlimStone's accent presets, the same eight in the same order
  // in every app of the family, so Blue here is the Blue of the next app. Only the offer changes: a
  // saved tt.accent is never rewritten, whichever preset it came from.
  var PRESETS = ["#FCC419", "#1D99F3", "#6FDC8C", "#FF8389", "#BE95FF", "#FF832B", "#3DDBD9", "#FF7EB6"];
  function hexToHsv(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return null;
    var n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); }
    if (h < 0) h += 360;
    return { h: h, s: mx ? d / mx : 0, v: mx };
  }
  function hsvToHex(h, s, v) {
    var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    var f = function (u) { return ("0" + Math.round((u + m) * 255).toString(16)).slice(-2); };
    return "#" + f(r) + f(g) + f(b);
  }
  function normHex(s) { var v = String(s || "").trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = "#" + v; return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : ""; }
  function div(cls) { var n = document.createElement("div"); n.className = cls; return n; }
  // A saturation square and a hue bar; _set(hex) syncs it and _get() reads it back.
  function inlinePicker(hex, onChange) {
    var box = div("tt-ip"), sv = div("tt-ip-sv"), dot = document.createElement("span"), hue = div("tt-ip-hue"), hdot = document.createElement("span");
    dot.className = "tt-ip-dot"; hdot.className = "tt-ip-hdot";
    sv.appendChild(dot); hue.appendChild(hdot); box.appendChild(sv); box.appendChild(hue);
    var st = hexToHsv(hex) || { h: 220, s: 0.8, v: 0.9 };
    function paint() {
      sv.style.background = "linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, hsl(" + Math.round(st.h) + ",100%,50%))";
      dot.style.left = (st.s * 100) + "%"; dot.style.top = ((1 - st.v) * 100) + "%";
      hdot.style.left = (st.h / 360 * 100) + "%";
    }
    function emit() { onChange(hsvToHex(st.h, st.s, st.v)); }
    function drag(target, apply2) {
      function mv(e) {
        var r = target.getBoundingClientRect();
        var cx = e.touches ? e.touches[0].clientX : e.clientX, cy = e.touches ? e.touches[0].clientY : e.clientY;
        apply2(Math.min(1, Math.max(0, (cx - r.left) / r.width)), Math.min(1, Math.max(0, (cy - r.top) / r.height)));
        paint(); emit(); e.preventDefault();
      }
      function up() { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); document.removeEventListener("touchmove", mv); document.removeEventListener("touchend", up); }
      function down(e) { mv(e); document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up); document.addEventListener("touchmove", mv); document.addEventListener("touchend", up); }
      target.addEventListener("mousedown", down); target.addEventListener("touchstart", down);
    }
    drag(sv, function (x, y) { st.s = x; st.v = 1 - y; });
    drag(hue, function (x) { st.h = Math.min(359.9, x * 360); });
    box._set = function (h2) { var p = hexToHsv(h2); if (p) { st = p; paint(); } };
    box._get = function () { return hsvToHex(st.h, st.s, st.v); };
    paint(); return box;
  }
  function swTick(c) { return "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M3 8.5l3.2 3.2L13 5' fill='none' stroke='" + encodeURIComponent(c) + "' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/></svg>\")"; }
  // Every colour row draws the same swatch, so the picked one is marked the same way everywhere.
  // The box never changes size, since a scaled swatch reads as a different size from its
  // neighbours; the mark is a tick on the fill, and that tick needs an ink contrasting with this
  // swatch's own colour, so the class and the ink are always set together.
  function swMark(sw, on, colour) {
    if (!sw) return;
    sw.classList.toggle("tt-set-sw-on", !!on);
    if (on) sw.style.setProperty("--tt-sw-tick", swTick(idealText(colour || sw.dataset.c || "")));
    else sw.style.removeProperty("--tt-sw-tick");
  }
  // Marks the swatch in `row` whose colour matches and unmarks the rest; dataset.c is the one
  // attribute every preset swatch carries.
  function swMarkRow(row, colour) {
    if (!row) return;
    var want = String(colour || "").toLowerCase();
    Array.prototype.slice.call(row.querySelectorAll(".tt-set-sw")).forEach(function (sw) {
      var c = (sw.dataset.c || "").toLowerCase();
      swMark(sw, !!c && c === want, sw.dataset.c);
    });
  }
  // The picker, and under it the GlimStone presets in one row with the hex field as its last
  // cell, the row as wide as the picker. onPick gets "#rrggbb", or "" when opts.clearable lets the
  // hex field be emptied. _set(hex, shown) repaints it without calling onPick, the picker on shown
  // while hex is empty.
  function colorPicker(hex, onPick, opts) {
    opts = opts || {};
    var valid = function (v) { return /^#[0-9a-f]{6}$/i.test(v || ""); };
    var box = div("tt-set-pickrow");
    var hx = document.createElement("input"); hx.className = "tt-set-hexin"; hx.type = "text"; hx.value = hex || ""; hx.maxLength = 7; hx.spellcheck = false;
    hx.placeholder = opts.placeholder || "#FCC419"; hx.setAttribute("aria-label", german() ? "Farbe als Hex-Wert" : "Colour as a hex value");
    var row = div("tt-set-swatches tt-fill" + (opts.rowClass ? " " + opts.rowClass : ""));
    var pk = inlinePicker(valid(hex) ? hex : (opts.fallback || "#FCC419"), function (v) { hx.value = v; swMarkRow(row, v); onPick(v); });
    function pick(c) { pk._set(c); hx.value = c; swMarkRow(row, c); onPick(c); }
    PRESETS.forEach(function (c) {
      var sw = pressable(document.createElement("span")); sw.className = "tt-set-sw";
      sw.addEventListener("click", function () { pick(c); });
      sw.setAttribute("data-tip", c); sw.setAttribute("aria-label", c); sw.style.background = c; sw.dataset.c = c;
      row.appendChild(sw);
    });
    row.appendChild(hx);
    hx.addEventListener("input", function () {
      var v = normHex(hx.value);
      if (v) { pk._set(v); swMarkRow(row, v); onPick(v); }
      else if (!hx.value && opts.clearable) { swMarkRow(row, ""); onPick(""); }
    });
    box.appendChild(pk); box.appendChild(row);
    swMarkRow(row, hex);
    box._set = function (v, shown) { var p = valid(v) ? v : shown; if (valid(p)) pk._set(p); hx.value = v || ""; swMarkRow(row, v); };
    box._get = pk._get;
    box._row = row;
    box._hex = hx;
    return box;
  }
  // Floats `pop` under `anchor`, one panel at a time: a click beside it, a scroll outside it or a
  // resize closes it, and Escape closes it and gives the focus back to the anchor. Returns the
  // panel's close(refocus).
  var cpOpen = null;
  function floatPop(anchor, pop) {
    if (cpOpen) cpOpen.close(false);
    // A jQuery UI dialog hands the focus back to itself when it moves to a node outside it.
    (anchor.closest(".ui-dialog") || document.body).appendChild(pop);
    var at = placeAt(anchor.getBoundingClientRect(), pop.offsetWidth, pop.offsetHeight, 6);
    pop.style.left = at.left + "px"; pop.style.top = at.top + "px";
    function outside(ev) { if (!pop.contains(ev.target) && !anchor.contains(ev.target)) close(false); }
    function key(ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); close(true); } }
    function scrolled(ev) { if (!pop.contains(ev.target)) close(false); }
    function resized() { close(false); }
    function close(refocus) {
      if (cpOpen !== entry) return;
      cpOpen = null;
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", resized);
      if (pop.parentNode) pop.parentNode.removeChild(pop);
      anchor.setAttribute("aria-expanded", "false");
      if (refocus) try { anchor.focus(); } catch (e) {}
    }
    var entry = { anchor: anchor, close: close };
    cpOpen = entry;
    pop.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", resized);
    anchor.setAttribute("aria-expanded", "true");
    return close;
  }
  // A second press on the anchor of the open panel closes it instead of opening it again.
  function toggledShut(anchor) {
    var again = !!cpOpen && cpOpen.anchor === anchor;
    if (again) cpOpen.close(false);
    return again;
  }
  function pickerPanel(label) {
    var pop = div("tt-cpop"); pop.setAttribute("role", "dialog"); pop.setAttribute("data-tt-own-keys", "1");
    if (label) pop.setAttribute("aria-label", label);
    return pop;
  }
  // A colour field in someone else's form, a hex text field or an <input type=color>, gets a
  // swatch that opens the picker in a panel under it. The field keeps the value and hears input
  // and change on every pick, so the form still submits it; opts.hash writes the leading #, and an
  // <input type=color> always has one.
  function colorSwatch(inp, opts) {
    opts = opts || {};
    var native = inp.type === "color", hash = native || !!opts.hash;
    var sw = native ? inp : pressable(document.createElement("span"));
    sw.classList.add("tt-colpick");
    if (opts.label) { sw.setAttribute("aria-label", opts.label); sw.setAttribute("data-tip", opts.label); }
    sw.setAttribute("aria-haspopup", "dialog"); sw.setAttribute("aria-expanded", "false");
    function current() { var v = String(inp.value || "").trim().replace(/^#/, ""); if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/(.)/g, "$1$1"); return normHex(v); }
    function paint() { var c = current(); if (c) sw.style.setProperty("--tt-cp", c); else sw.style.removeProperty("--tt-cp"); }
    function write(c) {
      c = c.toLowerCase();
      inp.value = hash ? c : c.slice(1);
      paint();
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function open(e) {
      e.preventDefault(); e.stopPropagation();
      if (toggledShut(sw)) return;
      var pop = pickerPanel(opts.label), field = colorPicker(current(), write, { fallback: opts.fallback });
      pop.appendChild(field);
      floatPop(sw, pop);
      try { field._hex.focus(); } catch (e3) {}
    }
    sw.addEventListener("click", open);
    // An <input type=color> opens the system picker on Enter and Space as well as on a click.
    if (native) sw.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") open(e); });
    else inp.parentNode.insertBefore(sw, inp);
    inp.addEventListener("input", paint); inp.addEventListener("change", paint);
    paint();
    return sw;
  }
  // The picker behind the own swatch of a colour row (GlimStone's AccentChoice and ToneChoice). It
  // opens on the colour in force and changes nothing until Apply, or Enter in the hex field.
  function colorPop(anchor, hex, onApply, label) {
    if (toggledShut(anchor)) return;
    var draft = normHex(hex) || "#fcc419";
    var pop = pickerPanel(label), field = colorPicker(draft, function (v) { draft = v; });
    var act = div("tt-win-act"), go = pressable(document.createElement("span"));
    go.className = "tt-win-btn tt-win-go";
    labelled(go, "Confirm", german() ? "Übernehmen" : "Apply");
    function apply() { close(true); onApply(draft); }
    go.addEventListener("click", apply);
    field._hex.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); apply(); } });
    act.appendChild(go); pop.appendChild(field); pop.appendChild(act);
    var close = floatPop(anchor, pop);
    try { field._hex.focus(); } catch (e) {}
  }

  // The per-item mode picker as an anchored popover, for tabs such as Plugins that have no
  // per-item settings window. Docker offers the same options in its Startplan window and the VM
  // tab in its limits editor. It floats dark like TowerTorch's other windows, so it reads the
  // dark ramp's tokens on every theme.
  function iconPopover(anchor, scope, name, onChange) {
    var de = german();
    var old = document.getElementById("tt-icm-pop"); if (old) old.remove();
    var ov = document.createElement("div"); ov.id = "tt-icm-pop";
    ov.style.cssText = "position:fixed;inset:0;z-index:99999";
    var card = document.createElement("div");
    card.style.cssText = "position:absolute;background:var(--tt-dark-window);color:var(--tt-dark-text);border-radius:var(--tt-radius-card);padding:12px 14px;width:250px;max-width:92vw;box-shadow:var(--tt-dark-elev-2);font-size:var(--tt-text-subline);line-height:1.5;font-family:inherit";
    var h = document.createElement("div");
    h.textContent = (de ? "Icon-Färbung" : "Icon colouring") + ": " + name;
    h.style.cssText = "font-size:var(--tt-text-subline);font-weight:700;margin:0 0 8px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    card.appendChild(h);
    var opts = de
      ? [["", "folgt globaler Einstellung"], ["auto", "Automatisch"], ["native", "Natives Icon"], ["flat", "Nachzeichnen"], ["tint", "Tönen"], ["original", "Original-Logo"]]
      : [["", "follows the global setting"], ["auto", "Automatic"], ["native", "Native icon"], ["flat", "Redraw"], ["tint", "Tone"], ["original", "Original logo"]];
    var sel = document.createElement("select");
    sel.style.cssText = "width:100%;background:var(--tt-dark-3);color:var(--tt-dark-text);border:none;border-radius:var(--tt-radius-control);padding:6px 10px;font-size:var(--tt-text-subline);outline:none";
    var cur = iconOverride(scope, name);
    opts.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; if (o[0] === cur) op.selected = true; sel.appendChild(op); });
    sel.addEventListener("change", function () { setIconOverride(scope, name, sel.value); if (typeof onChange === "function") { try { onChange(); } catch (e2) {} } });
    card.appendChild(sel);
    ov.appendChild(card); document.body.appendChild(ov);
    try {
      var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
      var cw = card.offsetWidth || 250, ch = card.offsetHeight || 90;
      if (r && (r.width || r.height)) {
        var at = placeAt(r, cw, ch, 6);
        card.style.left = at.left + "px"; card.style.top = at.top + "px";
      } else { card.style.left = "50%"; card.style.top = "20vh"; card.style.transform = "translateX(-50%)"; }
    } catch (e3) { card.style.left = "50%"; card.style.top = "20vh"; }
    ov.addEventListener("click", function (ev) { if (ev.target === ov) ov.remove(); });
    return ov;
  }

  // The one toast every area uses (GlimStone, "Toasts"). Each lasts four seconds, a new one stacks
  // under the last instead of replacing it, and hover or focus pauses the countdown and keeps what
  // is left of it, so a toast under a resting pointer still expires once the pointer leaves. A
  // click dismisses it. kind "error" or "ok" colours the text. The returned handle can rewrite the
  // toast, which turns a progress note into its result without stacking a second toast.
  var TOAST_MS = 4000;
  function toast(msg, kind) {
    if (!document.body || !msg) return null;
    var stack = document.getElementById("tt-toasts");
    if (!stack) {
      stack = document.createElement("div"); stack.id = "tt-toasts";
      stack.setAttribute("role", "status"); stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var el = document.createElement("div");
    var left = TOAST_MS, started = 0, timer = 0, hover = false, focus = false, closed = false;
    function paint(m, k) { el.className = "tt-toast" + (k === "error" ? " tt-toast-err" : k === "ok" ? " tt-toast-ok" : ""); el.textContent = m; }
    function run() { if (closed || timer || hover || focus) return; started = Date.now(); timer = setTimeout(close, left); }
    function pause() { if (!timer) return; clearTimeout(timer); timer = 0; left = Math.max(0, left - (Date.now() - started)); }
    function close() {
      if (closed) return;
      closed = true; clearTimeout(timer); timer = 0;
      el.classList.add("tt-toast-out");
      // The fade-out reads its length from the motion level, none at "off".
      var d = parseFloat(getComputedStyle(el).animationDuration) || 0;
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, d * 1000);
    }
    paint(msg, kind);
    el.tabIndex = 0;
    el.addEventListener("mouseenter", function () { hover = true; pause(); });
    el.addEventListener("mouseleave", function () { hover = false; run(); });
    el.addEventListener("focus", function () { focus = true; pause(); });
    el.addEventListener("blur", function () { focus = false; run(); });
    el.addEventListener("click", close);
    stack.appendChild(el);
    run();
    return {
      update: function (m, k) { if (closed) return false; paint(m, k); clearTimeout(timer); timer = 0; left = TOAST_MS; run(); return true; },
      close: close,
      isOpen: function () { return !closed; }
    };
  }

  // Makes a bar's fill slosh at its end (Tokens.css, .tt-slosh-edge), or takes the slosh off with
  // on === false. The phase is the time since the page loaded, so a bar that is drawn again
  // swings on from where the one before it was. A fill that already sloshes is left untouched,
  // which keeps a MutationObserver that calls this from waking itself. An empty bar holds no
  // liquid, and on a bar thinner than SLOSH_MIN the surge reads as a twitch, so neither sloshes.
  // A fill that is not laid out yet measures 0 and keeps what the caller asked for. A caller that
  // stamps many bars reads their heights first and passes each in, since a read after a stamp lays
  // the page out again.
  var SLOSH_MIN = 12;
  function slosh(fill, on, high) {
    if (!fill || !fill.classList) return fill;
    if (high == null) high = fill.getBoundingClientRect().height;
    if (!(parseFloat(fill.style.width) > 0) || (high > 0 && high < SLOSH_MIN)) on = false;
    var sloshing = fill.classList.contains("tt-slosh-edge");
    if (on === false) {
      if (!sloshing) return fill;
      fill.classList.remove("tt-slosh-edge"); fill.style.removeProperty("--tt-slosh-phase");
      return fill;
    }
    if (sloshing) return fill;
    fill.classList.add("tt-slosh-edge");
    fill.style.setProperty("--tt-slosh-phase", (-performance.now() / 1000).toFixed(3) + "s");
    return fill;
  }

  // A control that could not do what was asked shakes once (GlimStone, "Failure feedback"). The
  // class comes off and goes back on across a forced layout, which restarts the animation, so a
  // second refusal in a row shakes again. The timeout clears it where no animationend arrives.
  function shake(el) {
    if (!el || !el.classList) return;
    el.classList.remove("tt-shake");
    void el.offsetWidth;
    el.classList.add("tt-shake");
    var done = function (e) {
      if (e && e.animationName && e.animationName.indexOf("tt-shake") !== 0) return;   // a child's animation bubbling up
      el.classList.remove("tt-shake"); el.removeEventListener("animationend", done);
    };
    el.addEventListener("animationend", done);
    clearTimeout(el.ttShakeT); el.ttShakeT = setTimeout(done, 600);
  }
  // Every failure reports through both channels at once: the message in a toast and a shake on the
  // control that was used, when there is one.
  function fail(el, msg) { shake(el); return toast(msg, "error"); }
  // A control that is off or locked shakes the same way when it is pressed anyway, with no toast:
  // its (i) already says why. Where nothing may move, tt-deny swaps the opacity pulse for the
  // accent halo a focus wears.
  function deny(el) {
    if (!el || !el.classList) return;
    el.classList.add("tt-deny");
    shake(el);
    clearTimeout(el.ttDenyT); el.ttDenyT = setTimeout(function () { el.classList.remove("tt-deny"); }, 600);
  }

  // A span that acts as a button: reachable with Tab, pressed with Enter or Space. TowerTorch draws its
  // buttons as spans because Unraid's global button rules would restyle a real one.
  // The keyboard of a dropdown built from a hidden <select>, as GlimStone's Select has it: Home and
  // End open a closed one on its first or last option, and the open list answers the arrows, Home,
  // End, Enter, Space and Escape. A disabled option is passed over, and the builder's own click
  // handlers open, pick and close, so a key does what the pointer does.
  function listKeys(sel, wrap, trig, panel, opt) {
    panel.setAttribute("role", "listbox");
    Array.prototype.forEach.call(panel.querySelectorAll(opt), function (c) { c.setAttribute("role", "option"); c.setAttribute("tabindex", "-1"); });
    function choices() {
      return Array.prototype.filter.call(panel.querySelectorAll(opt), function (c) { var o = sel.options[+c.getAttribute("data-i")]; return o && !o.disabled; });
    }
    function openAt(last) {
      if (!wrap.classList.contains("tt-open")) trig.click();
      var c = choices(), to = last ? c[c.length - 1] : c[0];
      if (to) to.focus();
    }
    trig.addEventListener("keydown", function (e) {
      if ((e.key !== "Home" && e.key !== "End") || sel.disabled) return;
      e.preventDefault();
      openAt(e.key === "End");
    });
    panel.addEventListener("keydown", function (e) {
      var c = choices(), at = c.indexOf(document.activeElement), to = -1;
      if (e.key === "ArrowDown") to = Math.min(c.length - 1, at + 1);
      else if (e.key === "ArrowUp") to = Math.max(0, at - 1);
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = c.length - 1;
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); if (at >= 0) c[at].click(); return; }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (wrap.classList.contains("tt-open")) trig.click(); trig.focus(); return; }
      else return;
      e.preventDefault();
      if (c[to]) c[to].focus();
    });
  }
  function pressable(el) {
    if (!el || el.ttPressable) return el;
    el.ttPressable = true;
    el.setAttribute("role", "button");
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); el.click(); } });
    return el;
  }

  function wouldStep(input, dir) {
    var step = Number(input.step) || 1;
    var raw = input.value === "" ? Number(input.min) || 0 : Number(input.value);
    var next = raw + dir * step;
    return dir > 0 ? (input.max === "" || next <= Number(input.max)) : (input.min === "" || next >= Number(input.min));
  }
  // GlimStone's number field: the browser's spinner goes, and two arrows of our own sit inside the
  // box and call stepUp and stepDown, so min, max and step stay on the input. The wheel steps only
  // while the field has focus, so scrolling past it changes nothing. Returns the wrapper to place
  // in the row; a .tt-port width moves onto it, since it now holds the field's box.
  function numberField(input) {
    var wrap = document.createElement("span"), stack = document.createElement("span");
    wrap.className = "tt-num-wrap";
    if (input.classList.contains("tt-port")) { input.classList.remove("tt-port"); wrap.classList.add("tt-port"); }
    input.classList.add("tt-num-input");
    stack.className = "tt-num-steps";
    // The input already carries the value and the arrow keys, so these stay out of the tab order
    // and away from a screen reader.
    stack.setAttribute("aria-hidden", "true");
    function move(dir) {
      if (!wouldStep(input, dir)) return;
      if (dir > 0) input.stepUp(); else input.stepDown();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function arrow(dir, path) {
      var b = document.createElement("span");
      b.className = "tt-num-step";
      b.innerHTML = '<svg viewBox="0 0 10 6" width="10" height="6"><path d="' + path + '" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });   // the field keeps the focus
      b.addEventListener("click", function () { move(dir); });
      stack.appendChild(b);
      return b;
    }
    var up = arrow(1, "M5 1.7 L8.6 4.6 L1.4 4.6 Z"), down = arrow(-1, "M5 4.3 L1.4 1.4 L8.6 1.4 Z");
    function sync() {
      up.classList.toggle("tt-num-off", !wouldStep(input, 1));
      down.classList.toggle("tt-num-off", !wouldStep(input, -1));
    }
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    // A window can fill a field after it opens, which fires no event.
    wrap.addEventListener("mouseenter", sync);
    // Non-passive, or the page scrolls along with the value.
    input.addEventListener("wheel", function (e) {
      if (document.activeElement !== input || !e.deltaY) return;
      e.preventDefault();
      move(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    wrap.appendChild(input);
    wrap.appendChild(stack);
    sync();
    return wrap;
  }

  // One of TowerTorch's own buttons with its glyph before its words, shown as the label mode asks
  // (sheets/TowerTorch.Labels.css). Called again, it changes both. The words stay the accessible
  // name in every mode, and in glyph mode they are the bubble unless the button has one of its own.
  function labelled(el, name, text) {
    el.classList.add("tt-lb");
    el.textContent = "";
    var g = document.createElement("span"), l = document.createElement("span");
    g.className = "tt-lb-g"; g.innerHTML = glyph(name);
    l.className = "tt-lb-l"; l.textContent = text;
    el.appendChild(g); el.appendChild(l);
    labelTip(el);
    return el;
  }
  function labelTip(el) {
    var l = el.querySelector(".tt-lb-l");
    if (!l || (el.hasAttribute("data-tip") && !el.ttLbTip)) return;
    if (document.documentElement.getAttribute("data-tt-labels-buttons") === "glyph") {
      el.setAttribute("data-tip", l.textContent); el.ttLbTip = true;
    } else if (el.ttLbTip) {
      el.removeAttribute("data-tip"); el.ttLbTip = false;
    }
  }

  // Every TowerTorch window is modal (GlimStone rule 15): the page behind it is darkened and
  // blurred by a scrim, focus moves into the window and Tab cycles inside it, Escape and a click on
  // the scrim dismiss it, and focus goes back to the control that opened it. Windows stack, so a
  // question asked from inside a window answers Escape before the window does.
  var winStack = [], winSeq = 0;
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  // The control a window or menu hands the focus back to may have been drawn again while it was
  // open, as the card view's gear is on every stats tick. One that carries data-tt-focus-key is
  // found again by that key.
  function refind(node) {
    if (!node || document.contains(node)) return node;
    var key = node.getAttribute && node.getAttribute("data-tt-focus-key");
    return (key && document.querySelector('[data-tt-focus-key="' + key + '"]')) || null;
  }
  function focusables(win) {
    return Array.prototype.filter.call(win.querySelectorAll(FOCUSABLE), function (n) { return n.getClientRects().length > 0; });
  }
  function onWinKey(e) {
    var top = winStack[winStack.length - 1];
    if (!top) return;
    // A panel the window opened, such as the time picker, answers Escape and Tab itself.
    if (e.target && e.target.closest && e.target.closest("[data-tt-own-keys]")) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); top.dismiss(); return; }
    if (e.key !== "Tab") return;
    var f = focusables(top.win), a = document.activeElement;
    if (!f.length) { e.preventDefault(); top.win.focus(); return; }
    var first = f[0], last = f[f.length - 1];
    if (!top.win.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
  function german() {
    try { return /de/i.test(document.documentElement.lang || "") || (localStorage.getItem("locale") || "").indexOf("de") === 0; } catch (e) { return false; }
  }
  // The way out of every window, a square badge in its top right corner, so the button row at the
  // bottom holds only the actions.
  function closeBadge(run) {
    var b = pressable(document.createElement("span"));
    b.className = "tt-win-x";
    b.innerHTML = glyph("Close");
    var label = german() ? "Schließen" : "Close";
    b.setAttribute("aria-label", label); b.setAttribute("data-tip", label);
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); run(); });
    return b;
  }
  // win has to be in the document already. opts.onDismiss runs on Escape, on a scrim click and on
  // the close badge and is expected to end in close(); without it those close the window outright.
  function modal(win, opts) {
    opts = opts || {};
    var opener = opts.opener || document.activeElement, closed = false;
    var scrim = document.createElement("div"); scrim.className = "tt-scrim";
    var z = parseInt(getComputedStyle(win).zIndex, 10);
    if (z > 0) scrim.style.zIndex = String(z - 1);
    win.parentNode.insertBefore(scrim, win);
    win.setAttribute("role", "dialog"); win.setAttribute("aria-modal", "true");
    if (!win.hasAttribute("tabindex")) win.setAttribute("tabindex", "-1");
    var title = win.querySelector(".tt-win-title");
    if (title) { if (!title.id) title.id = "tt-win-t" + (++winSeq); win.setAttribute("aria-labelledby", title.id); }
    function close() {
      if (closed) return;
      closed = true;
      var i = winStack.indexOf(entry); if (i >= 0) winStack.splice(i, 1);
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
      if (win.parentNode) win.parentNode.removeChild(win);
      if (!winStack.length) document.removeEventListener("keydown", onWinKey, true);
      try { var back = refind(opener); if (back && back.focus) back.focus(); } catch (e) {}
    }
    var entry = { win: win, dismiss: function () { if (opts.onDismiss) opts.onDismiss(); else close(); } };
    scrim.addEventListener("click", function (e) { e.stopPropagation(); entry.dismiss(); });
    win.appendChild(closeBadge(function () { entry.dismiss(); }));
    if (win.classList.contains("tt-win")) paintWin(win);
    if (!winStack.length) document.addEventListener("keydown", onWinKey, true);
    winStack.push(entry);
    // The first field or switch in the content, else the first button in the bottom row; never
    // the (i) beside the title, whose bubble would open the moment the window does, and never the
    // close badge.
    var into = opts.focus;
    if (!into) {
      var f = focusables(win).filter(function (n) { return !n.classList.contains("tt-info") && !n.classList.contains("tt-win-x"); });
      into = f.filter(function (n) { return n.closest(".tt-win-card, .tt-pop-mid"); })[0] || f[0] || win;
    }
    try { into.focus(); } catch (e) {}
    return { close: close };
  }

  // The title badge first, then each button and the close badge, one palette slot after another in
  // rainbow, a delete keeping off the red slot as on the rows. Under the reactive mode the main
  // button rests grey; the title, a heading, keeps its colour.
  function paintWin(win) {
    var rb = g("tt.theming", "1") !== "0" && g("tt.rainbow", "0") === "1";
    win.classList.toggle("tt-win-reactive", g("tt.theming", "1") !== "0" && g("tt.rbmode", "all") === "active");
    var p = surfacePalette(palette(), null), off = g("tt.rainbowrot", "1") === "0" ? 0 : rbSeed(p.length);
    Array.prototype.forEach.call(win.querySelectorAll(".tt-win-title, .tt-win-btn, .tt-win-x"), function (el, i) {
      if (!rb) { el.style.removeProperty("--tt-rb-c"); el.style.removeProperty("--tt-rb-ct"); return; }
      var c = el.classList.contains("tt-win-del") ? deleteSlot(p, i + off) : p[(i + off) % p.length];
      el.style.setProperty("--tt-rb-c", c); el.style.setProperty("--tt-rb-ct", idealText(c));
    });
  }

  // A question in its own window, in place of window.confirm and window.prompt. o.input asks for a
  // name, which Enter takes and an empty one refuses; o.danger marks a deleting answer, which looks
  // like Cancel rather than red and leaves the focus on Cancel, the safe choice. o.onOk gets the
  // trimmed name. o.glyph is the answer's glyph and o.cancelGlyph the other one's. Without
  // o.cancel the answer stands alone. o.body is a node shown under the text, such as a preview.
  function ask(o) {
    var win = document.createElement("div"); win.className = "tt-win tt-dlg";
    var title = document.createElement("div"); title.className = "tt-win-title"; title.textContent = o.title; win.appendChild(title);
    var card = document.createElement("div"); card.className = "tt-win-card";
    if (o.text) { var p = document.createElement("p"); p.className = "tt-win-text"; p.textContent = o.text; card.appendChild(p); }
    if (o.body) card.appendChild(o.body);
    var input = null;
    if (o.input) {
      input = document.createElement("input"); input.type = "text"; input.className = "tt-win-in";
      input.value = o.input.value || ""; input.setAttribute("aria-label", o.input.label || o.title);
      if (o.input.placeholder) input.placeholder = o.input.placeholder;
      input.setAttribute("autocomplete", "off");
      card.appendChild(input);
    }
    if (card.childNodes.length) win.appendChild(card);
    var act = document.createElement("div"); act.className = "tt-win-act";
    var no = pressable(document.createElement("span")); no.className = "tt-win-btn"; labelled(no, o.cancelGlyph || "Close", o.cancel);
    var yes = pressable(document.createElement("span")); yes.className = "tt-win-btn " + (o.danger ? "tt-win-del" : "tt-win-go"); labelled(yes, o.glyph || (o.danger ? "Trash" : "Confirm"), o.ok);
    if (o.cancel != null) act.appendChild(no);
    act.appendChild(yes); win.appendChild(act);
    document.body.appendChild(win);
    paintWin(win);
    var done = false;
    function finish(ok) {
      if (done) return;
      var val = input ? input.value.trim() : "";
      if (ok && input && !val) { shake(input); input.focus(); return; }
      done = true; h.close();
      if (ok && o.onOk) o.onOk(val);
    }
    var h = modal(win, { opener: o.opener, focus: input || (o.danger ? no : yes), onDismiss: function () { finish(false); } });
    if (input) input.select();
    no.addEventListener("click", function () { finish(false); });
    yes.addEventListener("click", function () { finish(true); });
    win.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.target === no || e.target === yes) return;
      e.preventDefault(); finish(true);
    });
    return { close: function () { finish(false); } };
  }

  // The menu a row's More opens (GlimStone, "Page actions"): the rare actions, each with its glyph
  // and its words. The arrow keys, Home and End move, Enter and Space run, and Escape, Tab, a press
  // outside, a page scroll or a resize close it, with the focus back on the control. One is open at
  // a time; a second press on the same control closes it. An item is { glyph, label, run, del },
  // and del keeps it off the rainbow's red slot as on the rows.
  var rowMenu = null;
  function menu(anchor, items) {
    if (rowMenu) { var again = rowMenu.anchor === anchor; rowMenu.close(false); if (again) return null; }
    var m = document.createElement("div"); m.className = "tt-rowmenu"; m.setAttribute("role", "menu");
    var rb = g("tt.theming", "1") !== "0" && g("tt.rainbow", "0") === "1";
    var p = surfacePalette(palette(), null), off = g("tt.rainbowrot", "1") === "0" ? 0 : rbSeed(p.length);
    var nodes = items.map(function (it, i) {
      var n = document.createElement("div"); n.className = "tt-rowmenu-it"; n.setAttribute("role", "menuitem"); n.tabIndex = -1;
      n.innerHTML = glyph(it.glyph);
      var l = document.createElement("span"); l.textContent = it.label; n.appendChild(l);
      if (rb) { var c = it.del ? deleteSlot(p, i + off) : p[(i + off) % p.length]; n.style.setProperty("--tt-rb-c", c); n.style.setProperty("--tt-rb-ct", idealText(c)); }
      n.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); close(true); it.run(); });
      m.appendChild(n);
      return n;
    });
    function move(to) { var k = (to + nodes.length) % nodes.length; if (nodes[k]) nodes[k].focus(); }
    m.addEventListener("keydown", function (e) {
      var at = nodes.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); move(at + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(at < 0 ? -1 : at - 1); }
      else if (e.key === "Home") { e.preventDefault(); move(0); }
      else if (e.key === "End") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (at >= 0) nodes[at].click(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === "Tab") close(true);   // the Tab itself then moves on from the control
    });
    function outside(e) { if (!m.contains(e.target) && !anchor.contains(e.target)) close(false); }
    function scrolled(e) { if (!m.contains(e.target)) close(false); }
    function resized() { close(false); }
    function close(refocus) {
      if (rowMenu !== entry) return;
      rowMenu = null;
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", resized);
      if (m.parentNode) m.parentNode.removeChild(m);
      anchor.setAttribute("aria-expanded", "false");
      if (refocus) try { anchor.focus(); } catch (e) {}
    }
    var entry = { anchor: anchor, close: close };
    rowMenu = entry;
    anchor.setAttribute("aria-haspopup", "menu"); anchor.setAttribute("aria-expanded", "true");
    document.body.appendChild(m);
    // Under the control and flush with its right edge, or above it when the page ends first, and
    // kept off the viewport's edges either way.
    var at = placeAt(anchor.getBoundingClientRect(), m.offsetWidth, m.offsetHeight, 6, true);
    m.style.left = at.left + "px"; m.style.top = at.top + "px";
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", resized);
    move(0);
    return entry;
  }
  // /Tools reads tt.styletools and ttt.*. An install that only has the /Settings keys gets them
  // copied once, the exception and every tts.* value, so /Tools keeps its look; a set
  // tt.styletools marks the copy as done. store.LoadConfig makes the same copy in the
  // engine's mirror, which a browser on another origin adopts.
  function splitToolsKeys(ls) {
    if (ls.getItem("tt.styletools") != null) return;
    var keys = [];
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf("tts.") === 0) keys.push(k); }
    keys.forEach(function (k) { var t = "ttt." + k.slice(4); if (ls.getItem(t) == null) ls.setItem(t, ls.getItem(k)); });
    ls.setItem("tt.styletools", ls.getItem("tt.stylesettings") || "1");
  }
  try { splitToolsKeys(localStorage); } catch (e) {}
  // An install that adopts the badge colours gets the tile and tint switches turned on once,
  // globally and for every area with colours of its own, so its logos keep the tile and the ink
  // adopting gave them. tt.iconadoptsplit marks it done and a switch turned off later stays off.
  // store.LoadConfig runs the same step on the engine's mirror.
  function keepAdoptedTiles(ls) {
    var adopt = ls.getItem("tt.iconbgrainbow");
    if (adopt == null || ls.getItem("tt.iconadoptsplit")) return;
    if (adopt === "1") {
      ls.setItem("tt.iconbg", "1"); ls.setItem("tt.icontint", "1");
      [["tt.styledocker", "ttd."], ["tt.stylevms", "ttv."], ["tt.styleplugin", "ttp."]].forEach(function (a) {
        if (ls.getItem(a[0]) === "0") { ls.setItem(a[1] + "iconbg", "1"); ls.setItem(a[1] + "icontint", "1"); }
      });
    }
    ls.setItem("tt.iconadoptsplit", "1");
  }
  try { keepAdoptedTiles(localStorage); } catch (e) {}
  // The Settings and Tools grids take the same step under a marker of their own, so an install
  // that has already run the one above gets it for them as well. Without it a grid with colours
  // of its own shows neither tiles nor tint while the other areas show both.
  function keepAdoptedGridTiles(ls) {
    var adopt = ls.getItem("tt.iconbgrainbow");
    if (adopt == null || ls.getItem("tt.iconadoptgrid")) return;
    if (adopt === "1") {
      [["tt.stylesettings", "tts."], ["tt.styletools", "ttt."]].forEach(function (a) {
        if (ls.getItem(a[0]) === "0") { ls.setItem(a[1] + "iconbg", "1"); ls.setItem(a[1] + "icontint", "1"); }
      });
    }
    ls.setItem("tt.iconadoptgrid", "1");
  }
  try { keepAdoptedGridTiles(localStorage); } catch (e) {}

  // Unassigned Devices names its three tables usb_mounts, samba_mounts and usb_absent, UD Next
  // usb-mounts, samba-mounts and usb-absent. Both keep the tbody ids, so each table is stamped by its
  // tbody with tt-udt and its part, and the sheets name the stamp.
  var UD_PARTS = { "disk-table-body": "tt-udt-disks", "remotes-table-body": "tt-udt-remotes", "historical-table-body": "tt-udt-historical" };
  function stampUdTables() {
    Array.prototype.forEach.call(document.querySelectorAll("#displaybox #disk-table-body, #displaybox #remotes-table-body, #displaybox #historical-table-body"), function (tb) {
      tb.parentNode.classList.add("tt-udt", UD_PARTS[tb.getAttribute("id")]);
    });
  }

  // Each page's area switch and its default. An area that styles other pages too, as Shares does
  // their tab strips, asks this first, so a switched-off area's pages stay native. A page outside
  // every area follows the master switch alone.
  var PAGE_AREAS = [
    [/^\/(Docker(\/|$)|Apps\/(AddContainer|UpdateContainer)\/?$)/, "tt.enable.docker", "1"],
    [/^\/Plugins(\/|$)/, "tt.enable.plugins", "1"],
    [/^\/VMs(\/|$)/, "tt.enable.vms", "1"],
    [/^\/Main(\/|$)/, "tt.enable.main", "0"],
    [/^\/(Shares|Browse|Stats)(\/|$)/, "tt.enable.shares", "0"],
    [/^\/(Settings|Tools|Users)(\/|$)/, "tt.enable.settings", "1"],
    [/^\/Favorites(\/|$)/, "tt.enable.favorites", "1"],
    [/^\/Dashboard(\/|$)/, "tt.enable.header", "0"]
  ];
  function pageAreaOn() {
    if (g("tt.theming", "1") === "0") return false;
    for (var i = 0; i < PAGE_AREAS.length; i++) if (PAGE_AREAS[i][0].test(location.pathname)) return g(PAGE_AREAS[i][1], PAGE_AREAS[i][2]) !== "0";
    return true;
  }

  window.TTTheme = {
    backupWithCurrentKeys: backupWithCurrentKeys, pageAreaOn: pageAreaOn, stampUdTables: stampUdTables,
    RB: RB, idealText: idealText, accentInks: accentInks, accentHovers: accentHovers, accentRaised: accentRaised, darkenTo: darkenTo, lightenTo: lightenTo, paintAccentInks: paintAccentInks, motionLevel: motionLevel, shapeName: shapeName, rbSeed: rbSeed, palette: palette, rbColor: rbColor, paintSelects: paintSelects,
    registerSelectSync: registerSelectSync, nextSelIndex: nextSelIndex, wheelStepSelect: wheelStepSelect,
    gfonts: GFONTS, loadGFonts: loadGFonts, primaryFamily: primaryFamily,
    TT_INFO_SVG: TT_INFO_SVG, infoIcon: infoIcon, TT_TRASH_SVG: TT_TRASH_SVG, delIcon: delIcon,
    lumOf: lumOf, LUM_FLOOR: LUM_FLOOR, liftDark: liftDark, liftLight: liftLight, lightTheme: lightTheme,
    liftSurface: liftSurface, surfacePalette: surfacePalette, isRed: isRed, deleteSlot: deleteSlot, toast: toast, shake: shake, fail: fail, deny: deny,
    pressable: pressable, listKeys: listKeys, numberField: numberField, modal: modal, closeBadge: closeBadge,
    PRESETS: PRESETS, colorPicker: colorPicker, colorSwatch: colorSwatch, colorPop: colorPop, swMark: swMark, swMarkRow: swMarkRow, refind: refind, paintWin: paintWin, ask: ask, glyph: glyph, labelled: labelled, labelTip: labelTip, menu: menu, slosh: slosh,
    edge: edge, placeAt: placeAt,
    icons: {
      MODES: ICON_MODES, SIMPLE_MAX: ICON_SIMPLE_MAX,
      globalMode: iconGlobalMode, mode: iconMode, override: iconOverride, overrides: iconOverrides, setOverride: setIconOverride,
      want: iconWant, result: iconResult, svgUrl: iconSvgUrl, spread: iconSpread, tile: iconTile,
      measurePixels: iconMeasurePixels, plan: iconPlan, knock: iconKnockFilter, placeholder: iconPlaceholder,
      onResolved: onIconsResolved, popover: iconPopover
    }
  };

  // Syncs tt.* settings across browsers and origins, since localStorage is per origin and per
  // browser. docker.js and settings.js mirror every tt.* write into the engine's
  // config.ui_settings on their own pages and adopt it back on load; this covers every other page
  // and skips those two, so localStorage.setItem is not wrapped twice.
  (function () {
    if (/^\/Docker(\/|$)/.test(location.pathname) || /^\/Settings\/TowerTorch(\/|$)/.test(location.pathname)) return;
    var PROXY = "/plugins/towertorch/server/ttapi.php";
    function apiGet(path) {
      return fetch(PROXY + "?path=" + encodeURIComponent(path), { headers: { Accept: "application/json" } })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
    function csrfToken() {
      try {
        if (typeof window.csrf_token === "string" && window.csrf_token) return window.csrf_token;
        var f = document.querySelector('input[name="csrf_token"]'); if (f && f.value) return f.value;
        var m = (document.cookie || "").match(/csrf_token=([0-9A-Za-z]+)/); if (m) return m[1];
      } catch (e) {}
      return "";
    }
    function apiPut(path, body) {
      var tok = csrfToken();
      return fetch(PROXY + "?path=" + encodeURIComponent(path), {
        method: "PUT", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: (tok ? "csrf_token=" + encodeURIComponent(tok) + "&" : "") + "data=" + encodeURIComponent(JSON.stringify(body || {}))
      }).catch(function () {});
    }
    var pending = {}, syncT = null;
    try {
      if (!window.__ttLS) {
        var protoSet = window.__ttNativeSet || (window.__ttNativeSet = Storage.prototype.setItem);
        var orig = function (k, v) { protoSet.call(localStorage, k, v); };
        window.__ttLS = orig;
        // Firefox keeps an assignment to localStorage.setItem as an item named "setItem" and never
        // calls it, so the hook sits on the prototype and lets sessionStorage through.
        Storage.prototype.setItem = function (k, v) {
          if (this !== localStorage) return protoSet.call(this, k, v);
          // Writing the value already stored gives the engine nothing to hear, and the pages rewrite
          // some keys unchanged on every render, the settings tab among them.
          var same = false; try { same = localStorage.getItem(k) === String(v); } catch (e) {}
          orig(k, v);
          try { if (!same && /^tt[a-z]*\./.test(String(k)) && k !== "tt.stateCache" && !(String(k) === "tt.theming" && localStorage.getItem("towertorch.off") === "1")) { pending[k] = 1; clearTimeout(syncT); syncT = setTimeout(push, 800); } } catch (e) {}
        };
      }
    } catch (e) {}
    // A removed key is queued too, and push() deletes it on the server; otherwise the next
    // adopt() would bring the old value back.
    try {
      if (!window.__ttLSRemove) {
        var protoRm = window.__ttNativeRemove || (window.__ttNativeRemove = Storage.prototype.removeItem);
        var origRm = function (k) { protoRm.call(localStorage, k); };
        window.__ttLSRemove = origRm;
        Storage.prototype.removeItem = function (k) {
          if (this !== localStorage) return protoRm.call(this, k);
          origRm(k);
          try { if (/^tt[a-z]*\./.test(String(k)) && k !== "tt.stateCache" && !(String(k) === "tt.theming" && localStorage.getItem("towertorch.off") === "1")) { pending[k] = 1; clearTimeout(syncT); syncT = setTimeout(push, 800); } } catch (e) {}
        };
      }
    } catch (e) {}
    // In Firefox a function assigned to localStorage.setItem or removeItem lands as an item of that
    // name, and such an item is never a setting.
    try { ["setItem", "removeItem"].forEach(function (k) { if (localStorage.getItem(k) !== null && window.__ttNativeRemove) window.__ttNativeRemove.call(localStorage, k); }); } catch (e) {}
    // the writes header.js made before this wrapper existed, see syncedSet() there
    var early = Object.keys(window.__ttLSEarly || {});
    early.forEach(function (k) { pending[k] = 1; });
    if (early.length) syncT = setTimeout(push, 800);
    delete window.__ttLSEarly;
    // One push at a time; a write landing while one is out queues another for when it returns. The
    // keys a push carries stay unsynced until its PUT has landed, so adopt() leaves them alone.
    var sending = {}, pushing = false, queued = false;
    function push() {
      if (pushing) { queued = true; return; }
      var keys = Object.keys(pending); if (!keys.length) return;
      pushing = true;
      // Only the changed keys go out, merged by the engine, so a fresh browser cannot write its
      // defaults over the rest of the engine's copy.
      var body = {};
      keys.forEach(function (k) { sending[k] = 1; delete pending[k]; body[k] = localStorage.getItem(k); });
      apiPut("uisettings", body).then(function (r) { if (!r || !r.ok) keys.forEach(function (k) { pending[k] = 1; }); }).then(function () {
        pushing = false; sending = {};
        if (queued) { queued = false; push(); }
      });
    }
    // A write in the last moments before the page goes away would wait out the debounce and die
    // with the page. On pagehide what is still unsynced goes out
    // in one keepalive request that the engine merges into the config itself.
    window.addEventListener("pagehide", function () {
      var keys = Object.keys(pending).concat(Object.keys(sending));
      if (!keys.length) return;
      var body = {};
      keys.forEach(function (k) { body[k] = localStorage.getItem(k); });
      var tk = csrfToken();
      try {
        fetch(PROXY + "?path=uisettings", {
          method: "PUT", keepalive: true, headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: (tk ? "csrf_token=" + encodeURIComponent(tk) + "&" : "") + "data=" + encodeURIComponent(JSON.stringify(body))
        });
      } catch (e) {}
    });
    function unsynced() { var o = {}; Object.keys(pending).concat(Object.keys(sending)).forEach(function (k) { o[k] = 1; }); return o; }
    function adopt(u, busy) {
      var changed = false, skip = unsynced();
      Object.keys(busy || {}).forEach(function (k) { skip[k] = 1; });
      try { Object.keys(u || {}).forEach(function (k) { if (/^tt[a-z]*\./.test(k) && k !== "tt.stateCache" && !(k === "tt.theming" && localStorage.getItem("towertorch.off") === "1") && !skip[k] && localStorage.getItem(k) !== u[k]) { (window.__ttLS || localStorage.setItem.bind(localStorage))(k, u[k]); changed = true; } }); } catch (e) {}
      return changed;
    }
    // adopt() corrects localStorage from the server copy after the page has already drawn itself
    // with the old values, so call the repaint hooks the area scripts expose for live toggles and
    // the correction shows without another reload.
    var TT_AREA_APPLY_HOOKS = ["ttHeaderApply", "ttSharesApply", "ttDisksApply", "ttVmsApply", "ttPluginsApply", "ttFavoritesApply", "ttSettingsGridApply"];
    function rerenderAdoptedAreas() {
      TT_AREA_APPLY_HOOKS.forEach(function (fnName) {
        try { if (typeof window[fnName] === "function") window[fnName](); } catch (e) {}
      });
    }
    var bootBusy = unsynced();
    apiGet("config").then(function (c) {
      if (!c || typeof c !== "object") return;
      if (adopt(c.ui_settings, bootBusy)) rerenderAdoptedAreas();
      if (!c.ui_settings || !Object.keys(c.ui_settings).length) {
        var seed = {};
        try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && /^tt[a-z]*\./.test(k) && k !== "tt.stateCache" && !(k === "tt.theming" && localStorage.getItem("towertorch.off") === "1")) seed[k] = localStorage.getItem(k); } } catch (e) {}
        if (Object.keys(seed).length) { Object.keys(seed).forEach(function (k) { pending[k] = 1; }); push(); }
      }
    });
  })();
})();
