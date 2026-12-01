/* TowerTorch: GlimStone's label engine for the Unraid buttons TowerTorch draws as badges.
 *
 * Loaded on every page through TowerTorch.Labels.page. tt.labels.buttons holds how much of a
 * button shows: its caption (text), glyph and caption (textGlyph, the default), the glyph alone
 * (glyph), or the glyph with the caption opening under the pointer and on keyboard focus
 * (reactive). The mode goes onto <html> as data-tt-labels-buttons, and
 * sheets/TowerTorch.Labels.css draws it.
 *
 * A caption listed in GLYPHS gets that glyph; any other caption keeps its text in every mode. An
 * <input type=button> cannot hold an element, so the glyph is a background layer of the button
 * itself, drawn in the button's ink. It moves, hides and fades with the button, and a <button> is
 * drawn the same way so both kinds line up. The button stays Unraid's control: its value, its
 * form, its disabled state and its accessible name are untouched.
 */
(function () {
  "use strict";
  if (window.ttLabelsApply) return;
  var root = document.documentElement;
  var KEY = "tt.labels.buttons", ATTR = "data-tt-labels-buttons";
  var MODES = ["text", "textGlyph", "glyph", "reactive"];
  var GAP = 6;

  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }

  // Unraid's captions in English and in the German language pack, lower case, by glyph.
  var BY_GLYPH = {
    Apply: ["apply", "anwenden", "übernehmen"],
    Save: ["save", "speichern", "save changes", "änderungen speichern", "save raw config"],
    Confirm: ["done", "fertig", "ok", "i understand"],
    Check: ["check", "prüfen"],
    Close: ["cancel", "abbrechen", "close", "schließen"],
    Back: ["back", "zurück"],
    Refresh: ["reset", "zurücksetzen", "default", "standard"],
    Restore: ["restore", "wiederherstellen", "restore backup"],
    SelectAll: ["select all", "alles auswählen", "alle auf der seite auswählen"],
    ClearSelection: ["select none", "alles abwählen", "reset selection", "auswahl zurücksetzen"],
    Trash: ["delete", "löschen", "remove", "entfernen", "erase", "delete pool", "pool löschen", "remove pool", "pool entfernen",
      "delete tunnel", "tunnel löschen", "delete peer", "peer löschen", "remove selected plugins", "ausgewählte plugins entfernen"],
    Empty: ["clear", "empty", "leeren", "clear stats", "statistiken löschen", "clear log", "protokoll leeren"],
    Add: ["add", "hinzufügen", "create", "erstellen", "add share", "freigabe hinzufügen", "add user", "benutzer hinzufügen",
      "add vm", "vm hinzufügen", "add container", "container hinzufügen", "add pool", "pool hinzufügen", "add peer",
      "peer hinzufügen", "add tunnel", "tunnel hinzufügen", "add route", "route hinzufügen", "add new script",
      "add remote smb/nfs share", "remote-smb/nfs-freigabe hinzufügen", "add iso file share", "iso-datei-freigabe hinzufügen",
      "add root share", "root-freigabe hinzufügen"],
    Download: ["download", "herunterladen", "download log"],
    Upload: ["upload", "hochladen"],
    Install: ["install", "installieren", "install selected", "ausgewählte installieren"],
    // The Add Share page reads another share's settings in and writes its own out to others.
    Import: ["read", "lesen"],
    Export: ["write", "schreiben"],
    // Checking for updates and updating wear the two arrows; the cloud stays for a section about updates.
    Sync: ["update", "aktualisieren", "update all", "alle aktualisieren", "alle plugins aktualisieren",
      "check for updates", "nach aktualisierungen suchen"],
    Update: ["aktualisierung"],
    Retry: ["refresh", "neu laden", "restart", "neustart"],
    Search: ["search", "suche", "suchen", "find", "browse", "durchsuchen", "rescan", "neu prüfen", "erneut scannen"],
    Play: ["start", "starten", "start all", "alle starten", "spin up", "platten anlaufen lassen", "run script"],
    Resume: ["resume", "fortsetzen", "resume all", "alle fortsetzen"],
    Pause: ["pause", "pausieren", "pause all", "alle pausieren"],
    Stop: ["stop", "stopp", "stoppen", "stop all", "alle stoppen"],
    Sleep: ["spin down", "platten anhalten"],
    Power: ["shutdown", "herunterfahren", "reboot", "neu starten"],
    Pencil: ["edit", "bearbeiten", "change", "ändern", "rename", "umbenennen"],
    Copy: ["copy", "kopieren"],
    Move: ["move", "verschieben", "move now", "jetzt verschieben"],
    Compute: ["compute", "berechnen", "compute all", "alle berechnen", "calculate"],
    Prune: ["clean up", "aufräumen"],
    Eye: ["show", "anzeigen", "view"],
    Log: ["view log", "protokoll anzeigen", "show log"],
    Info: ["info", "php info", "php-info"],
    Schedules: ["history", "verlauf"],
    BackupNow: ["boot device backup"],
    Accounts: ["owner", "eigentümer"],
    Key: ["permission", "berechtigung", "set password", "passwort festlegen", "install key", "lizenz installieren"],
    ViewList: ["jobs", "aufträge"]
  };
  var GLYPHS = {};
  Object.keys(BY_GLYPH).forEach(function (g) { BY_GLYPH[g].forEach(function (c) { GLYPHS[c] = g; }); });

  // The places TowerTorch draws Unraid's buttons as badges, the same gates its sheets key on.
  var SCOPE = [
    "html.tt-forms-on #displaybox",
    "html.tt-tools-on #displaybox",
    "html.tt-shares-on:is(.tt-on-main, .tt-on-shares, .tt-on-browse, .tt-on-stats) #displaybox",
    "html[data-tt-page=\"vmform\"] #displaybox",
    "html.tt-vms-on #displaybox",
    "html.tt-docker-on #displaybox div.js-actions",
    "html.tt-docker-on.tt-on-addct #canvas",
    "html.tt-ctout-on #displaybox .content",
    "html.tt-popups-on .multi_installDiv",
    "html.tt-on-plugins #tt-plugbtns"
  ];
  // The share page's Delete is Unraid's label, which shares.js draws as a badge in the button row.
  var TEXTUAL = 'button:not([role="tab"]), a.button, label.tt-b-del';
  var CONTROL = 'input[type="button"], input[type="submit"], input[type="reset"], ' + TEXTUAL;
  var IN_SCOPE = SCOPE.map(function (s) { return s + " :is(" + CONTROL + ")"; }).join(", ");
  // Unraid's web components and the boot editor draw their own buttons, and so does TowerTorch in
  // its windows and its own badges.
  var SKIP = ".unapi, .main-content, #tt-settings, .tt-pop, .tt-win, .sweet-alert, .ui-dialog";
  var NATIVE = ["tt-xbtn", "tt-fm-primary", "tt-b-del"];
  function managed(el) {
    if (el.closest(SKIP)) return false;
    if (el.tagName === "INPUT") return true;
    var own = (el.className || "").split(/\s+/).filter(function (c) { return /^tt-/.test(c) && NATIVE.indexOf(c) < 0; });
    if (own.length) return false;
    // A button that brings its own icon keeps it.
    return !el.querySelector("*:not(br)");
  }

  function mode() { var v = get(KEY, "textGlyph"); return MODES.indexOf(v) < 0 ? "textGlyph" : v; }
  function enabled() { return get("tt.theming", "1") !== "0" && !!(window.TTTheme && window.TTTheme.glyph); }
  function caption(el) { return String(el.tagName === "INPUT" ? el.value : el.textContent).replace(/\s+/g, " ").trim(); }
  function glyphFor(text) { return GLYPHS[text.toLowerCase().replace(/[\s:.…]+$/, "")] || ""; }

  // Unraid renames a button by setting its value, which no observer sees, so every input in scope
  // reports its own value changes. The getter and setter are the browser's own.
  var VALUE = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  var hooked = [];
  function hook(el) {
    if (el.tagName !== "INPUT" || el.ttLblHook || !VALUE) return;
    el.ttLblHook = true; hooked.push(el);
    Object.defineProperty(el, "value", {
      configurable: true,
      get: function () { return VALUE.get.call(this); },
      set: function (v) { VALUE.set.call(this, v); if (caption(this) !== this.ttLblCap) later(); }
    });
  }
  function unhookAll() { hooked.forEach(function (el) { delete el.value; el.ttLblHook = false; }); hooked = []; }

  // What the button looks like without the engine, read with the engine's rules switched off for
  // it, so the glyph can sit where its own padding and caption leave room. Coming back, the button
  // settles without a transition, or a reactive button would replay its opening on every pass.
  var ctx = null;
  function textWidth(el, cs) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    var t = caption(el);
    if (cs.textTransform === "uppercase") t = t.toUpperCase();
    ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(" ");
    return ctx.measureText(t).width + (parseFloat(cs.letterSpacing) || 0) * t.length;
  }
  function measure(el) {
    giveBack(el);
    el.setAttribute("data-tt-lbl-off", "");
    var cs = getComputedStyle(el);
    var m = {
      pl: parseFloat(cs.paddingLeft) || 0, pr: parseFloat(cs.paddingRight) || 0,
      fs: parseFloat(cs.fontSize) || 13, h: el.offsetHeight, w: el.offsetWidth, tw: Math.ceil(textWidth(el, cs))
    };
    el.setAttribute("data-tt-lbl-still", "");
    el.removeAttribute("data-tt-lbl-off");
    return {
      "--tt-lbl-pl": m.pl + "px", "--tt-lbl-pr": m.pr + "px", "--tt-lbl-tw": m.tw + "px", "--tt-lbl-gs": m.fs + "px",
      "--tt-lbl-h": m.h + "px", "--tt-lbl-w": (m.w + m.fs + GAP) + "px", "--tt-lbl-gap": GAP + "px"
    };
  }
  function settle(el) { if (el.hasAttribute("data-tt-lbl-still")) { void getComputedStyle(el).width; el.removeAttribute("data-tt-lbl-still"); } }

  // The layer's place and size and the padding beside it come from the sheet, per mode and state.
  // They are set here inline because the area scripts paint some buttons with an inline
  // background shorthand, which would reset every layer the sheet adds, and give the plugin bar
  // its padding inline. That padding is kept, put back while measuring and when the engine lets go.
  var LAYER = { "background-image": "var(--tt-lbl-img)", "background-repeat": "no-repeat", "background-origin": "border-box",
    "background-size": "var(--tt-lbl-bs)", "background-position": "var(--tt-lbl-bp)",
    "padding-left": "var(--tt-lbl-ps)", "padding-right": "var(--tt-lbl-pe)" };
  var PROPS = Object.keys(LAYER).concat(["--tt-lbl-img", "--tt-lbl-pl", "--tt-lbl-pr", "--tt-lbl-tw", "--tt-lbl-gs", "--tt-lbl-h", "--tt-lbl-w", "--tt-lbl-gap"]);
  function layer(el) {
    if (el.style.getPropertyValue("padding-left") !== LAYER["padding-left"]) {
      var s = el.style, sh = s.getPropertyValue("padding");
      el.ttLblPad = sh ? [["padding", sh, s.getPropertyPriority("padding")]]
        : ["padding-left", "padding-right"].filter(function (p) { return s.getPropertyValue(p); }).map(function (p) { return [p, s.getPropertyValue(p), s.getPropertyPriority(p)]; });
      // A shorthand written with var() loses its other two sides once two are taken out of it.
      if (sh) { var cs = getComputedStyle(el); s.setProperty("padding-top", cs.paddingTop, s.getPropertyPriority("padding")); s.setProperty("padding-bottom", cs.paddingBottom, s.getPropertyPriority("padding")); }
    }
    for (var p in LAYER) if (el.style.getPropertyValue(p) !== LAYER[p] || el.style.getPropertyPriority(p) !== "important") el.style.setProperty(p, LAYER[p], "important");
  }
  function giveBack(el) {
    if (el.style.getPropertyValue("padding-left") !== LAYER["padding-left"]) return;
    el.style.removeProperty("padding-left"); el.style.removeProperty("padding-right");
    (el.ttLblPad || []).forEach(function (d) { el.style.setProperty(d[0], d[1], d[2]); });
  }

  // The glyph is drawn in the button's ink, which changes with hover, focus, the disabled state and
  // the colour mode, so it is redrawn every frame while such a change may be under way. An image
  // never meets Glyphs.css, so it takes the one drawing the glyph style asks for.
  function paint(el) {
    var name = el.getAttribute("data-tt-lbl"); if (!name) return;
    var ink = getComputedStyle(el).color, style = root.getAttribute("data-tt-glyphs") === "line" ? "line" : "filled";
    if (el.ttLblInk === ink + name + style) return;
    el.ttLblInk = ink + name + style;
    var svg = window.TTTheme.glyph(name, style).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, ink);
    el.style.setProperty("--tt-lbl-img", 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
  }
  function follow(el) {
    if (!el.hasAttribute("data-tt-lbl")) return;
    el.ttLblUntil = performance.now() + 450;
    if (el.ttLblRaf) return;
    (function step() {
      paint(el);
      el.ttLblRaf = performance.now() < el.ttLblUntil ? requestAnimationFrame(step) : 0;
    })();
  }

  // In glyph mode the caption is the bubble, ahead of whatever the bubble said before, as
  // GlimStone's buttons do it; reactive shows the words themselves and keeps the bubble only on a
  // disabled button, which never opens. The bubble it replaced comes back, title included.
  var TIP_FROM = ["data-tt-tip", "data-tip", "title"];
  function tip(el, m) {
    var want = m === "glyph" || (m === "reactive" && el.disabled);
    if (want) {
      if (!el.ttLblTip) {
        var from = TIP_FROM.filter(function (a) { return el.getAttribute(a); })[0] || "";
        el.ttLblTip = { from: from, text: from ? el.getAttribute(from) : "" };
        if (from === "title") el.removeAttribute("title");
      } else if (el.getAttribute("title")) {
        // Unraid writes some titles later, the share page's reason why Delete is not possible
        el.ttLblTip.text = el.getAttribute("title"); el.ttLblTip.from = el.ttLblTip.from || "title";
        el.removeAttribute("title");
      }
      var was = el.ttLblTip.text, cap = caption(el), t = was && was !== cap ? cap + ": " + was : cap;
      if (el.getAttribute("data-tt-tip") !== t) el.setAttribute("data-tt-tip", t);
    } else if (el.ttLblTip) {
      var o = el.ttLblTip;
      el.ttLblTip = null;
      el.removeAttribute("data-tt-tip");
      if (o.from) el.setAttribute(o.from, o.text);
    }
  }

  // A button is measured again when its caption, its classes or its visibility change, or when the
  // page classes or the fonts do, which is when its own look can have changed. One that is not
  // rendered has nothing to measure; the resize observer brings it back when it shows.
  var epoch = 0;
  function stamp(el, name, m) {
    if (el.getAttribute("data-tt-lbl") !== name) el.setAttribute("data-tt-lbl", name);
    el.ttLblShown = el.getClientRects().length > 0;
    var key = [el.ttLblCap, epoch, el.className, el.ttLblShown].join("\n");
    if (el.ttLblShown && el.ttLblKey !== key) {
      el.ttLblKey = key;
      var v = measure(el);
      for (var k in v) if (el.style.getPropertyValue(k) !== v[k]) el.style.setProperty(k, v[k]);
    }
    layer(el);
    tip(el, m);
    paint(el);
    settle(el);
  }
  function unstamp(el) {
    el.removeAttribute("data-tt-lbl");
    giveBack(el);
    PROPS.forEach(function (p) { if (!/^padding/.test(p)) el.style.removeProperty(p); });
    el.ttLblKey = el.ttLblInk = "";
    tip(el, "text");
  }

  var stamped = [];
  // TowerTorch's own buttons draw glyph and words as two spans. In reactive mode each keeps the
  // width it has with its words open, as GlimStone's reactive buttons keep their width stage, so
  // the words open inside it and a row that wraps never moves it out from under the pointer. The
  // width is read with the words open and no transition running, and held as --tt-lb-w.
  function holdWidth(el, reactive) {
    if (!reactive) { el.style.removeProperty("--tt-lb-w"); el.removeAttribute("data-tt-lb-fit"); return; }
    if (!el.isConnected || !el.getClientRects().length) return;
    el.setAttribute("data-tt-lb-still", "");
    el.style.removeProperty("--tt-lb-w");
    el.setAttribute("data-tt-lb-measure", "");
    var open = el.offsetWidth;
    el.removeAttribute("data-tt-lb-measure");
    var rest = el.offsetWidth, cs = getComputedStyle(el), w = open;
    if (cs.boxSizing !== "border-box") {
      w -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    }
    el.style.setProperty("--tt-lb-w", Math.ceil(w) + "px");
    if (open > rest) el.setAttribute("data-tt-lb-fit", ""); else el.removeAttribute("data-tt-lb-fit");
    // The still mark goes once the button has its resting style, or its words would fade out.
    void el.offsetWidth;
    el.removeAttribute("data-tt-lb-still");
  }
  function sweep() {
    var m = enabled() ? mode() : null;
    if (m) { if (root.getAttribute(ATTR) !== m) root.setAttribute(ATTR, m); } else root.removeAttribute(ATTR);
    // TowerTorch's own buttons draw their glyph themselves and take the bubble and, in reactive
    // mode, their held width from here.
    document.querySelectorAll(".tt-lb").forEach(function (el) {
      if (window.TTTheme && window.TTTheme.labelTip) window.TTTheme.labelTip(el);
      if (ro && !el.ttLbSeen) { el.ttLbSeen = true; ro.observe(el); }
      var key = [m, epoch, el.textContent].join("\n");
      if (el.ttLbKey !== key && (m !== "reactive" || el.getClientRects().length)) { el.ttLbKey = key; holdWidth(el, m === "reactive"); }
    });
    var keep = [];
    if (m) {
      var els = document.querySelectorAll(IN_SCOPE);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!managed(el)) continue;
        hook(el);
        if (ro && !el.ttLblSeen) { el.ttLblSeen = true; ro.observe(el); }
        el.ttLblCap = caption(el);
        var name = m === "text" ? "" : glyphFor(el.ttLblCap);
        if (!name) continue;
        stamp(el, name, m);
        keep.push(el);
      }
    }
    stamped.forEach(function (el) { if (keep.indexOf(el) < 0) unstamp(el); });
    stamped = keep;
    if (!m) unhookAll();
    if (mo) mo.takeRecords();
  }

  var queued = false;
  function later() {
    if (queued) return;
    queued = true;
    Promise.resolve().then(function () { queued = false; try { sweep(); } catch (e) {} });
  }

  // Only what can change a button: its own attributes and caption, buttons coming and going, and
  // the page classes on <html> that open or close the areas.
  function relevant(r) {
    var t = r.target;
    if (t === root) return true;
    // A button's style changes with every redraw of its glyph; it only matters when another
    // script replaced the layer.
    if (r.type === "attributes") {
      if (!t.matches || !t.matches(CONTROL)) return false;
      if (r.attributeName !== "style" || !t.hasAttribute("data-tt-lbl")) return true;
      for (var p in LAYER) if (t.style.getPropertyValue(p) !== LAYER[p]) return true;
      return false;
    }
    if (r.type === "characterData") return !!(t.parentElement && t.parentElement.closest(TEXTUAL + ", .tt-lb"));
    if (t.closest && t.closest(TEXTUAL + ", .tt-lb")) return true;
    var lists = [r.addedNodes, r.removedNodes];
    for (var l = 0; l < 2; l++) {
      for (var i = 0; i < lists[l].length; i++) {
        var n = lists[l][i];
        if (n.nodeType === 1 && (n.matches(CONTROL) || n.querySelector(CONTROL) || n.matches(".tt-lb") || n.querySelector(".tt-lb"))) return true;
      }
    }
    return false;
  }
  var mo = null, ro = null;
  function boot() {
    if (window.ResizeObserver) ro = new ResizeObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var el = entries[i].target, r = entries[i].contentRect;
        if (el.hasAttribute("data-tt-lbl") && (r.width > 0 || r.height > 0) !== el.ttLblShown) { later(); return; }
        // An own button measured while it was not shown is measured once it is.
        if (el.ttLbSeen && (r.width > 0 || r.height > 0) && root.getAttribute(ATTR) === "reactive" && !el.style.getPropertyValue("--tt-lb-w")) { later(); return; }
      }
    });
    try { sweep(); } catch (e) {}
    mo = new MutationObserver(function (recs) {
      var run = false;
      for (var i = 0; i < recs.length; i++) {
        if (recs[i].target === root) epoch++;
        if (!run) run = relevant(recs[i]);
      }
      if (run) try { sweep(); } catch (e) {}
    });
    mo.observe(root, { attributes: true, attributeFilter: ["class", "data-tt-page", "data-tt-glyphs"] });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["value", "class", "style", "disabled", "hidden", "title"] });
    ["pointerover", "pointerout", "focusin", "focusout", "transitionrun", "transitionend"].forEach(function (ev) {
      document.addEventListener(ev, function (e) { if (e.target && e.target.nodeType === 1) follow(e.target); }, true);
    });
    window.addEventListener("storage", function (e) { if (!e.key || e.key === KEY || e.key === "tt.theming") later(); });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { epoch++; later(); });
  }
  window.ttLabelsApply = later;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
