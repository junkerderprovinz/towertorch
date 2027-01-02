/* TowerTorch: restyles Unraid's Plugins tab in place, like the Docker tab. The plugin cell
 * gets a container-sized logo, the name and a support badge; the description keeps its own
 * column, version and changelog badges are stacked, and status and remove become pills, all in
 * the accent or rainbow colours. Idempotent on top of the native #plugin_table
 * (dynamix.plugin.manager/Plugins.page, include/ShowPlugins.php; the name is the <strong> in the
 * README markdown). */
(function () {
  "use strict";
  if (window.__ttPlug) return; window.__ttPlug = 1;
  // The update button pin loop is registered before any other top-level statement, so a throw
  // further down this file cannot take it down.
  function plugPinTick() {
    try {
      var db = document.getElementById("displaybox");
      if (!db || !document.querySelector("#plugin_table, table.tt-plug")) {
        // Not the Plugins page. Once the DOM is complete without a plugin table there never will
        // be one, so stop the 600 ms wakeup; the Plugins page keeps it because its layout shifts.
        if (_pinIv && document.readyState === "complete") { clearInterval(_pinIv); _pinIv = null; }
        return;
      }
      if (localStorage.getItem("tt.theming") === "0" || localStorage.getItem("tt.enable.plugins") === "0") return;
      showUpdateAll();
      // The anchor. The Plugins page uses Unraid's older radio+label tab markup without
      // button[role=tab] or .tabs-container, so labels come first and the modern variants are
      // fallbacks. In section view docker.css hides every tab button, so .tt-card-head, which
      // only exists there, goes first.
      var tab = null, cands = db.querySelectorAll(".tt-card-head, div.tab input[type=radio] + label, .tabbed input[type=radio] + label, div.tab label, .tabbed label, div.tabs label, .tabs label, button[role='tab'], .tabs-container > *");   // div.tab and .tabbed are the wrapper classes docker.css styles
      for (var i = 0; i < cands.length; i++) { var cr0 = cands[i].getBoundingClientRect(); if (cands[i].offsetHeight && cr0.width) { tab = cands[i]; break; } }
      var _ttNoTab = false;
      if (!tab) {
        // The non-tabbed plugin view has no tab strip, so the table's top edge is the anchor and
        // the buttons still pin above the list.
        tab = document.querySelector("#plugin_table, table.tt-plug, #plugin_list");
        if (!tab) return;
        _ttNoTab = true;
      }
      var host = document.getElementById("tt-plugbtns");
      if (!host) { host = document.createElement("div"); host.id = "tt-plugbtns"; }
      // At phone width the tab row has no room on its right, so the buttons stand in the flow under
      // it, where they can wrap, instead of being pinned over the tabs.
      var narrow = window.matchMedia && window.matchMedia("(max-width: 600px)").matches;
      var strip = narrow && !_ttNoTab ? tab.closest("nav.tabs, div.tabs, .tabs") : null;
      if (strip) {
        if (host.previousSibling !== strip) strip.parentNode.insertBefore(host, strip.nextSibling);
        ["position", "top", "right", "z-index"].forEach(function (p) { host.style.removeProperty(p); });
      } else if (host.parentNode !== db) db.appendChild(host);
      var spans = document.querySelectorAll("#displaybox span.status.vhshift, #displaybox span.vhshift, #checkall, #updateall, #removeall");
      for (var sp = 0; sp < spans.length; sp++) { var s = spans[sp]; if (s !== host && !host.contains(s) && s.parentNode !== host) host.appendChild(s); }
      if (!host.firstChild) {
        // Some Unraid builds wrap the three controls differently, so adopt any button whose
        // handler or label looks like an update check (German or English).
        var ins = db.querySelectorAll("input[type='button'], input[type='submit'], button");
        for (var q = 0; q < ins.length; q++) {
          var oc = ((ins[q].getAttribute("onclick") || "") + " " + (ins[q].value || ins[q].textContent || ""));
          if (/checkall|updateall|removeall|check\s*for\s*updates|aktualisierungen/i.test(oc)) {
            var we = ins[q].closest("span") || ins[q];
            if (we !== host && !host.contains(we) && we.parentNode !== host) host.appendChild(we);
          }
        }
      }
      if (!host.firstChild) return;
      // Update.css offsets the span by 13px, so the inner margins go and the bar's gap is the only
      // spacing.
      var inn = host.querySelectorAll(":scope > span, :scope > span > input, :scope > span > button");
      for (var n2 = 0; n2 < inn.length; n2++) ["margin-top", "margin-bottom", "margin-left", "margin-right"].forEach(function (m) { inn[n2].style.setProperty(m, "0", "important"); });
      ["position", "top", "right", "display", "align-items", "gap", "margin", "z-index", "flex-wrap"].forEach(function (pr) { host.style.removeProperty(pr); });
      // A phone keeps the buttons in the flow under the tabs, where they wrap. A wider window docks
      // them at the page foot with the summary at their start, the bar the Docker tab has.
      host.classList.toggle("tt-dock", !strip);
      if (!strip) dockMeasure(host);
      var top = document.getElementById("tt-plugtop");
      if (!top) { top = document.createElement("div"); top.id = "tt-plugtop"; }
      if (strip) {
        if (top.previousSibling !== strip) strip.parentNode.insertBefore(top, strip.nextSibling);
        ["position", "top", "right", "z-index"].forEach(function (pr) { top.style.removeProperty(pr); });
      } else {
        if (top.parentNode !== db) db.appendChild(top);
        if (top.firstChild) pinTop(top, tab, db, _ttNoTab);
      }
    } catch (e) {}
  }
  // The view switch keeps the right end of the tab row, where it stands on /Main and /Shares: on the
  // tabs' centre and flush with the rightmost menu bar icon.
  function pinTop(host, tab, db, noTab) {
    host.style.removeProperty("flex-wrap");
    db.style.setProperty("position", "relative", "important");
    host.style.setProperty("position", "absolute", "important");
    host.style.setProperty("display", "inline-flex", "important");
    host.style.setProperty("align-items", "center", "important");
    host.style.setProperty("gap", "12px", "important");
    host.style.setProperty("margin", "0", "important");
    host.style.setProperty("z-index", "3", "important");
    // Align the visible button rather than the host box, since an inner offset (Update.css's
    // 13px vhshift on the span) pushes the content down inside it. The inner margins go, the
    // host's gap is the only spacing, and the host is nudged until the button's centre sits
    // on the tab row's centre.
    var inn = host.querySelectorAll("span, input, button");
    for (var n2 = 0; n2 < inn.length; n2++) {
      inn[n2].style.setProperty("margin-top", "0", "important"); inn[n2].style.setProperty("margin-bottom", "0", "important");
      inn[n2].style.setProperty("margin-left", "0", "important"); inn[n2].style.setProperty("margin-right", "0", "important");
    }
    var tr0 = tab.getBoundingClientRect(), dr = db.getBoundingClientRect();
    // non-tabbed: just above the list; tabbed: on the tab row's centre
    var anchorY = noTab ? (tr0.top - (host.offsetHeight || 30) / 2 - 6) : (tr0.top + tr0.height / 2);   // 30 = --tt-md-h
    // The right edge is flush with the visually rightmost menu bar icon, since the icons and the
    // usage meter can be reordered by drag. Fallbacks: the table edge, then the page padding.
    var ref = null, mi = document.querySelectorAll("#menu .nav-tile.right .nav-item.util > a, #menu .usage-bar");
    for (var m2 = 0; m2 < mi.length; m2++) {
      if (!mi[m2].offsetHeight) continue;
      var mr2 = mi[m2].getBoundingClientRect().right;
      if (ref == null || mr2 > ref) ref = mr2;
    }
    // header.js adopts the bell and burger into the menu row as <span> siblings of the
    // .nav-item.util > a links, so the query above misses them. [data-tt-trig] covers the
    // adopted state, the native actions row (#UserProfile on 7.3, .uh-actions on 7.4) the moment
    // before adoption and theming off.
    if (document.documentElement.classList.contains("tt-header-on")) {
      var dk = document.querySelectorAll("#menu .nav-tile.right [data-tt-trig], #UserProfile > div:nth-child(2) > span, .uh-actions > span");
      for (var d2 = 0; d2 < dk.length; d2++) {
        var dr2 = dk[d2].getBoundingClientRect();
        if (dr2.width > 0 && dr2.height > 0 && (ref == null || dr2.right > ref)) ref = dr2.right;
      }
    }
    // A sidebar theme keeps these icons in its menu at the page's left, which is no edge for the tab row.
    if (ref != null && ref < dr.left + dr.width / 2) ref = null;
    if (ref == null) { var tbl = document.querySelector("#plugin_table, table.tt-plug"); if (tbl) ref = tbl.getBoundingClientRect().right; }
    var pr = ref != null ? Math.max(0, Math.round(dr.right - ref)) : Math.round(parseFloat(getComputedStyle(db).paddingRight) || 16);
    if ((parseInt(host.style.right, 10) || -1) !== pr) host.style.setProperty("right", pr + "px", "important");
    var btn = null, cand2 = host.querySelectorAll("input, button");
    for (var c2 = 0; c2 < cand2.length; c2++) { if (cand2[c2].offsetHeight) { btn = cand2[c2]; break; } }
    var refEl = btn || host, rr = refEl.getBoundingClientRect();
    var cur = parseInt(host.style.top, 10); if (isNaN(cur)) { cur = Math.round(anchorY - dr.top - (host.offsetHeight || 30) / 2); host.style.setProperty("top", cur + "px", "important"); rr = refEl.getBoundingClientRect(); }
    var need = Math.round(cur + (anchorY - (rr.top + rr.height / 2)));
    if (Math.abs(need - cur) > 1) host.style.setProperty("top", need + "px", "important");
  }
  // The docked bar stands on Unraid's footer where that is fixed and spans the page content, so the
  // menu of a sidebar theme never covers its start. The footer's and the bar's heights go into the
  // variables that keep the page clear of it, as docker.js syncFooterDock() does on the Docker tab.
  function dockMeasure(host) {
    var f = document.getElementById("footer"), db = document.getElementById("displaybox"), root = document.documentElement;
    var h = f && getComputedStyle(f).position === "fixed" ? f.offsetHeight : 0;
    var bh = Math.round(host.getBoundingClientRect().height), dr = db.getBoundingClientRect(), ds = getComputedStyle(db);
    root.style.setProperty("--tt-footer-h", (h > 0 && h < 160 ? h : 0) + "px");
    if (bh > 0 && bh < 200) root.style.setProperty("--tt-actbar-h", bh + "px");
    host.style.setProperty("--tt-dock-l", Math.round(dr.left + parseFloat(ds.paddingLeft)) + "px");
    host.style.setProperty("--tt-dock-r", Math.max(0, Math.round(root.clientWidth - dr.right + parseFloat(ds.paddingRight))) + "px");
  }
  // Unraid shows Update All only from two pending plugin updates; one is reason enough. Unraid
  // hides it while an update runs, so a click on it keeps it hidden until the pending set changes.
  var uaHeld = null;
  function pendingUpdates() {
    return Array.prototype.map.call(document.querySelectorAll("#plugin_list input.update:not(:disabled)"), function (b) { return b.getAttribute("data") || ""; }).join("*");
  }
  function showUpdateAll() {
    var ua = document.getElementById("updateall"); if (!ua) return;
    var key = pendingUpdates();
    if (key !== uaHeld) uaHeld = null;
    if (key && uaHeld === null && ua.style.display === "none") ua.style.display = "";
  }
  try { document.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("#updateall")) uaHeld = pendingUpdates(); }, true); } catch (e) {}
  var _pinIv = null; try { _pinIv = setInterval(plugPinTick, 600); } catch (e) {}
  try { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", plugPinTick); else plugPinTick(); } catch (e) {}
  // Everything below may fail without taking the pin loop down.
  var PROXY = "/plugins/towertorch/server/ttapi.php";
  var LANG = ((document.documentElement.lang || navigator.language || "en").toLowerCase().indexOf("de") === 0) ? "de" : "en";
  var MARK = "data-ttp";

  function ls(k) { return localStorage.getItem(k); }
  // effective setting: adopt the Docker tab's tt.* while the takeover toggle is
  // on (default), otherwise this tab's own ttp.* keys
  function eff(name) { return ls("tt.styleplugin") !== "0" ? ls("tt." + name) : ls("ttp." + name); }
  // Adopting the rainbow for the icon background is a global setting, so it bypasses eff()
  // (see docker.js iconBgAdopts()).
  function iconBgAdoptsP() { return ls("tt.iconbgrainbow") === "1"; }
  // The logo tile has its own switch whether or not the colours are adopted (docker.js iconBgOn).
  function iconBgOnP() { return eff("iconbg") === "1"; }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }

  var RB_PAL = ["#FF8389", "#FF832B", "#FCC419", "#6FDC8C", "#3DDBD9", "#1D99F3", "#BE95FF", "#FF7EB6"];
  if (window.TTTheme) { RB_PAL = window.TTTheme.RB; }  /* the shared palette, so this tab matches every other area */
  var RB_OFFSET = window.TTTheme ? window.TTTheme.rbSeed(RB_PAL.length) : Math.floor(Math.random() * RB_PAL.length); // the shared seed, so the rotation matches the other areas
  // Rainbow is a global mode, so tt.rainbow, tt.rbpal and tt.rainbowrot are read directly, as in
  // docker.js, while accent() stays adopt-gated. Flag mode reads its own tt.flagpal, never tt.rbpal.
  function storedPal() { try { if (ls("tt.flagmode") === "1") { var f = JSON.parse(ls("tt.flagpal") || "null"); if (f && f.length) return f; } var jp = JSON.parse(ls("tt.rbpal") || "null"); if (jp && jp.length) return jp; } catch (e) {} return RB_PAL; }
  // On a light theme the near-white slots are swapped, see TTTheme.surfacePalette.
  function pal() { var p = storedPal(); return (window.TTTheme && window.TTTheme.surfacePalette) ? window.TTTheme.surfacePalette(p, accent()) : p; }
  function idealText(bg) { var m = /^#?([0-9a-f]{6})$/i.exec(bg || ""); if (!m) return "#fff"; var n = parseInt(m[1], 16), lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; var L = 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255), w = 1.05 / (L + 0.05), g = 22; if (w > (L + 0.05) / (lin(g) + 0.05) && w >= 4.5) return "#fff"; while ((L + 0.05) / (lin(g) + 0.05) < 4.5) g--; return "#" + ("0" + g.toString(16)).slice(-2).repeat(3); }
  function accent() { return eff("accent") || "#FCC419"; }
  function colorFor(i) {
    if (ls("tt.rainbow") !== "1") return accent();
    var off = ls("tt.rainbowrot") === "0" ? 0 : RB_OFFSET;
    return pal()[(i + off) % pal().length];
  }
  // Reactive rainbow (tt.rbmode "active"): the row chrome rests grey and takes the row's palette
  // colour on hover, so the whole row reacts.
  function reactive() { return ls("tt.rbmode") === "active"; }
  function restBg(i) { return reactive() ? "var(--tt-surface-3, #2e2e2e)" : colorFor(i); }
  // Asks before a per-row plugin uninstall, in a TowerTorch window in place of Unraid's
  // separate confirm checkbox.
  function ttPluginConfirm(name, run, opener) {
    var de = LANG === "de";
    window.TTTheme.ask({
      title: de ? "Plugin „" + name + "“ entfernen?" : "Remove plugin “" + name + "”?",
      text: de ? name + ".plg wird deinstalliert." : "This uninstalls " + name + ".plg.",
      ok: de ? "Entfernen" : "Remove", cancel: de ? "Abbrechen" : "Cancel", danger: true, opener: opener, onOk: run
    });
  }
  // The Plugins tab has no per-item settings window, so the icon pin is a small gear on the logo
  // that opens the shared popover from tt-theme.js.
  function labelled(b, name, text) { if (window.TTTheme && window.TTTheme.labelled) window.TTTheme.labelled(b, name, text); else b.textContent = text; return b; }
  function iconGear(name) {
    if (!window.TTTheme || !window.TTTheme.icons || !name) return null;
    var tip = LANG === "de" ? "Icon-Färbung" : "Icon colouring";
    var g = el("span", "tt-plugicm"); g.setAttribute(MARK, "1");
    g.innerHTML = window.TTTheme.glyph("Gear");
    g.setAttribute("data-tip", tip); g.setAttribute("aria-label", tip + ": " + name);
    window.TTTheme.pressable(g);
    g.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      window.TTTheme.icons.popover(g, "plugin", name, function () { try { paint(); } catch (e3) {} });
    });
    return g;
  }
  // One global tile size key (tt.sgsize, not eff-gated): s 48/62, m 62/78, l 76/94 [img, box].
  // docker.js does not run on this page, so the vars are stamped here for the docker.css
  // #plugin_list and .tt-plugico rules; returns the img size for the inline stamps.
  function logoSize() {
    var lg = ({ s: ["48px", "62px"], m: ["62px", "78px"], l: ["76px", "94px"] })[ls("tt.sgsize") || "m"] || ["62px", "78px"];
    try { var rs = document.documentElement.style; rs.setProperty("--tt-logo-img", lg[0]); rs.setProperty("--tt-logo-box", lg[1]); } catch (e) {}
    return lg[0];
  }

  // The Docker tab's icon tint on its own: luminance x target colour through an SVG
  // feColorMatrix, blended by tt.iconstrength. The background (Hintergrund) and the tint
  // (Einfärben) are independent: eff("iconbg") and eff("iconbgcolor") drive the badge,
  // eff("icontint") and eff("iconcolor") the tint. Without icontint, a set iconcolor still means
  // the tint is on, so older settings keep their look.
  function plugTintOn() {
    var v = eff("icontint");
    return v == null ? !!eff("iconcolor") : v === "1";
  }
  // With the adopt toggle on this answers "", so paintRow() never stamps --tt-iconbg-color and
  // docker.css's var(--tt-iconbg-color, var(--tt-rb-c, var(--tt-accent))) chain falls through to
  // the per-row --tt-rb-c. See docker.js iconAdoptTint().
  function plugBgColor() {
    if (iconBgAdoptsP()) return "";   // adopting: defer to the CSS rainbow/accent chain
    var c = eff("iconbgcolor");
    if (c && /^#?[0-9a-f]{6}$/i.test(c)) return ttHex6(c);
    var ic = eff("iconcolor");
    if (ic && /^#?[0-9a-f]{6}$/i.test(ic)) return ttHex6(ic);
    return accent();
  }
  // The icon pipeline's target colour, the same contract as docker.js iconInk(): "" while the tint
  // is off, whether or not the background badge is on. With the tint on and the adopt toggle on it
  // is the black or white contrast colour for the badge, or the badge colour itself with no badge
  // behind the icon; otherwise the picked tint colour. Both are lifted off the surface colour.
  // forTint doubles the floor because a luminance tint lands at about half the target's luma (see
  // TTTheme.liftSurface); idealText() only answers #fff or #161616, so the contrast branch needs no
  // guard.
  function plugIconInk(forTint) {
    if (!plugTintOn()) return "";
    if (iconBgAdoptsP() && iconBgOnP()) return idealText(colorFor(5));
    var pick = iconBgAdoptsP() ? colorFor(5) : eff("iconcolor");
    var valid = pick && /^#?[0-9a-f]{6}$/i.test(pick);
    if (!valid) return "";
    if (!window.TTTheme || !window.TTTheme.liftSurface) return ttHex6(pick);
    return ttHex6(window.TTTheme.liftSurface(pick, accent(), window.TTTheme.LUM_FLOOR * (forTint ? 2 : 1)));
  }
  // A glyph's css colour and the luminance tint filter never apply together, as in docker.js
  // glyphInkAndFilter(); a separate function so a test can pin it. pInk already resolves to the
  // tint colour or "", so ibgOn and ibgBg are not consulted.
  function plugGlyphInkAndFilter(plan, ibgOn, ibgBg, pInk, want) {
    if (plan.treat === "native") return { color: "", filter: "none" };
    if (pInk) return { color: pInk, filter: "none" };
    return { color: "", filter: want };
  }
  // Takes the ids so the black and white ink filters of the adopt branch in paintRow() can
  // coexist; ensureTint() keeps the tt-plug-tint spelling.
  function ensureTintAs(hostId, filtId, ic) {
    var hex = /^#?([0-9a-f]{6})$/i.exec(ic || "");
    if (!hex) { var old = document.getElementById(hostId); if (old) old.remove(); return ""; }
    var n = parseInt(hex[1], 16);
    return lumFilterAs(hostId, filtId, [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], 0);
  }
  // Full-colour artwork on a badge in its contrast ink keeps its shading as greys. Luminance times
  // a near-black ink is a blob, and dark artwork sinks into a dark badge, so on a light badge the
  // greys run from the ink up to half white and on a dark one from 40 % grey up to white, as
  // settingsgrid.js draws the tile logos on /Settings and /Tools.
  function ensureShadeAs(hostId, filtId, light) {
    var k = light ? 0.6 : 0.5;
    return lumFilterAs(hostId, filtId, [k, k, k], light ? 0.4 : 0x16 / 255);
  }
  // Each channel is the pixel's luminance times rgb plus off, blended back over the original by
  // tt.iconstrength.
  function lumFilterAs(hostId, filtId, rgb, off) {
    var host = document.getElementById(hostId);
    var st = Math.max(10, parseInt(eff("iconstrength") || "100", 10)) / 100;
    var lr = 0.2126, lg = 0.7152, lb = 0.0722, i2 = 1 - st;
    function row(c, idx) { var v = [lr * c * st, lg * c * st, lb * c * st, 0, off * st]; v[idx] += i2; return v.join(" "); }
    var vals = row(rgb[0], 0) + " " + row(rgb[1], 1) + " " + row(rgb[2], 2) + " 0 0 0 1 0";
    if (!host) { host = document.createElement("div"); host.id = hostId; host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.appendChild(host); }
    var sig = filtId + "|" + vals;
    if (host.dataset.sig !== sig) {
      host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><filter id="' + filtId + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="' + vals + '"/></filter></svg>';
      host.dataset.sig = sig;
    }
    return "url(#" + filtId + ")";
  }
  function ensureTint() { return ensureTintAs("tt-plug-tint-svg", "tt-plug-tint", plugIconInk(true)); }
  // Expands #rgb to #rrggbb: idealText answers "#fff", while every filter builder and colour
  // regex here wants six digits.
  function ttHex6(c) {
    c = String(c == null ? "" : c).trim();
    return /^#[0-9a-f]{3}$/i.test(c) ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
  }
  // Flattens a logo to one ink colour with an SVG feColorMatrix that keeps alpha, the same
  // contract as docker.js ensureFlatFilter. Signature-guarded so the MutationObserver never
  // rewrites identical SVG in a repaint loop.
  function ensureFlatFilter(hostId, filtId, hex, strength) {
    var host = document.getElementById(hostId);
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(ttHex6(hex) || "");
    if (!m) { if (host) host.remove(); return ""; }
    var s = Math.max(10, Math.min(100, strength || 100)) / 100, keep = s === 1 ? "0" : (1 - s).toFixed(4);
    var r = (parseInt(m[1], 16) / 255 * s).toFixed(4), g2 = (parseInt(m[2], 16) / 255 * s).toFixed(4), b = (parseInt(m[3], 16) / 255 * s).toFixed(4);
    if (!host) { host = document.createElement("div"); host.id = hostId; host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.appendChild(host); }
    var sig = filtId + "|" + r + "|" + g2 + "|" + b + "|" + keep;
    if (host.dataset.sig !== sig) {
      var vals = keep + " 0 0 0 " + r + " 0 " + keep + " 0 0 " + g2 + " 0 0 " + keep + " 0 " + b + " 0 0 0 1 0";
      host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><filter id="' + filtId + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="' + vals + '"/></filter></svg>';
      host.dataset.sig = sig;
    }
    return "url(#" + filtId + ")";
  }
  function ensureMonoFilter(hostId, filtId, accentHex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(accentHex || "");
    return ensureFlatFilter(hostId, filtId, m ? idealText("#" + m[1]) : "");
  }
  // Column 5, the status, as a badge whatever Unraid writes there. Up to date is the ok state and a
  // waiting update the warning, or both the colour mode's fill without native state colours. An
  // unknown state or a check that is due is the neutral grey. The update check rewrites the cell,
  // so this runs on every mutation.
  function paintStatus(sid) {
    var stNative = ls("tt.statenative") === "1";
    var pRs = getComputedStyle(document.documentElement);
    var palC = (pRs.getPropertyValue("--tt-rbaccent") || "").trim() || (pRs.getPropertyValue("--tt-accent") || "").trim() || "#FCC419";
    var palT = (pRs.getPropertyValue("--tt-rbaccent-text") || "").trim() || (pRs.getPropertyValue("--tt-accent-text") || "").trim() || "#161616";
    var upA = sid.querySelector("a:not([data-ttp]), input[type=button]:not([data-ttp])");
    if (upA && /update|aktualis/i.test(upA.textContent || upA.value || "")) {
      upA.setAttribute(MARK, "1"); pill(upA, stNative ? "var(--tt-warn-wash)" : palC, stNative ? "var(--tt-warn-ink)" : palT);
      upA.style.setProperty("cursor", "pointer", "important");
      upA.style.setProperty("font-weight", "600", "important");
      // Unraid names the update ("Aktualisierung"), and the badge runs it.
      if (upA.value) upA.value = LANG === "de" ? "Aktualisieren" : "Update";
    }
    var stEl = sid.querySelector("span, a");
    if (!stEl && sid.textContent.trim() && !/checking|prüf/i.test(sid.textContent)) {
      stEl = el("span", null); while (sid.firstChild) stEl.appendChild(sid.firstChild); sid.appendChild(stEl);
    }
    if (stEl && !stEl.getAttribute(MARK)) {
      var t2 = sid.textContent.toLowerCase();
      if (/up.to.date|aktuell|neue?sten stand|current/.test(t2)) pill(stEl, stNative ? "var(--tt-ok-wash)" : palC, stNative ? "var(--tt-ok-ink)" : palT);
      else if (/update|aktualis|install/.test(t2) && !/checking|prüf/.test(t2)) pill(stEl, stNative ? "var(--tt-warn-wash)" : palC, stNative ? "var(--tt-warn-ink)" : palT);
      else pill(stEl, "var(--tt-neutral-wash)", "var(--tt-neutral-ink)");
      stEl.setAttribute(MARK, "1");
    }
    var lnk = sid.querySelector("a"); if (lnk) lnk.style.setProperty("color", "inherit", "important");
  }
  function pill(node, bg, tx) {
    // the sm size from TowerTorch.Tokens.css, like every other small badge
    node.style.setProperty("font-size", "var(--tt-sm-fs)", "important");
    node.style.setProperty("vertical-align", "middle", "important");
    node.style.setProperty("background", bg, "important");
    node.style.setProperty("color", tx || idealText(bg), "important");
    node.style.setProperty("border-radius", "var(--tt-radius-pill)", "important");
    node.style.setProperty("padding", "var(--tt-sm-pad, 3px 11px)", "important");
    node.style.setProperty("border", "none", "important");
    node.style.setProperty("box-shadow", "none", "important");
    node.style.setProperty("display", "inline-block", "important");
    node.style.setProperty("line-height", "1.5", "important");
    node.style.setProperty("text-decoration", "none", "important");
    node.style.setProperty("text-transform", "none", "important");
    node.style.setProperty("letter-spacing", "normal", "important");
    // This runs on a <span> and on a native <input type=button>, which brings browser button
    // chrome and a Tokens.css height rule meant for the page-level update button, so the whole
    // box model is set here to give both the same size.
    node.style.setProperty("box-sizing", "border-box", "important");
    node.style.setProperty("height", "auto", "important");
    node.style.setProperty("min-height", "0", "important");
    node.style.setProperty("max-height", "none", "important");
    node.style.setProperty("margin", "0", "important");
    node.style.setProperty("appearance", "none", "important");
    node.style.setProperty("-webkit-appearance", "none", "important");
  }
  function badge(label, value, i) {
    var b = el("span", "tt-b tt-b-info"); b.setAttribute(MARK, "1");
    var bg = restBg(i);
    b.style.setProperty("background", bg, "important");
    b.style.setProperty("color", reactive() ? "var(--tt-text-chip, #cfcfcf)" : idealText(bg), "important");
    if (label) b.appendChild(el("span", "tt-b-k", label));
    b.appendChild(el("span", "tt-b-v", value));
    return b;
  }

  // Many plugin icons carry baked-in padding, so each logo is cropped to its alpha bounding box,
  // re-rendered centred at the same fill in a square canvas, and the src swapped. Every logo then
  // shows its content at the same size whatever its padding or resolution.
  var normCache = {};
  var plugWantNames = [];   // every plugin name of the current paint pass, asked for in one batch
  // Source swap for the icon pipeline, like docker.js setIconSrc, but it also clears
  // data-tt-normed, so going back to the native icon lets normalizeIcon crop it again.
  function plugSetIconSrc(img, url) {
    if (!img.getAttribute("data-tt-osrc")) img.setAttribute("data-tt-osrc", img.getAttribute("src") || "");
    var want = url || img.getAttribute("data-tt-osrc") || "";
    if (!want || img.getAttribute("data-tt-isrc") === want) return;
    img.setAttribute("data-tt-isrc", want);
    img.removeAttribute("data-tt-normed");
    if (img.getAttribute("src") !== want) img.setAttribute("src", want);
  }
  function applyNorm(img, url) {
    if (img.getAttribute("data-tt-normed") === url) return; // already swapped
    if (!img.getAttribute("data-tt-osrc")) img.setAttribute("data-tt-osrc", img.src);
    img.setAttribute("data-tt-normed", url);
    img.src = url;
  }
  function normalizeIcon(img) {
    // Keyed on the source the pipeline chose, the plugin's own logo or a fetched one, so a
    // re-render (Unraid rewrites the row) still hits the cache.
    var src = img.getAttribute("data-tt-isrc") || img.getAttribute("data-tt-osrc") || img.src || ""; if (!src) return;
    if (src.indexOf("data:") === 0) return;
    if (normCache[src] != null) { if (normCache[src] !== "1") applyNorm(img, normCache[src]); return; }
    normCache[src] = "1"; // provisional
    var probe = new Image();
    probe.onerror = function () { normCache[src] = "1"; };
    probe.onload = function () {
      try {
        // draw the source contain-style into WxW so the measured bbox matches what is seen
        var W = 192, cv = document.createElement("canvas"); cv.width = cv.height = W;
        // An SVG with only a viewBox has no natural size; drawn into the square it is contained all the same.
        var nw = probe.naturalWidth || W, nh = probe.naturalHeight || W;
        var cx = cv.getContext("2d");
        var sc = Math.min(W / nw, W / nh), dw = nw * sc, dh = nh * sc, ox = (W - dw) / 2, oy = (W - dh) / 2;
        cx.drawImage(probe, ox, oy, dw, dh);
        var dpx = cx.getImageData(0, 0, W, W).data;
        var minX = W, minY = W, maxX = -1, maxY = -1;
        for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) { if (dpx[(y * W + x) * 4 + 3] > 12) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
        if (maxX < 0) { normCache[src] = "1"; return; }
        var bw = maxX - minX + 1, bh = maxY - minY + 1;
        // re-render the cropped content, centred, filling 82% of the output square
        var OUT = 192, avail = OUT * 0.82, k = Math.min(avail / bw, avail / bh);
        var out = document.createElement("canvas"); out.width = out.height = OUT;
        var ocx = out.getContext("2d"); ocx.imageSmoothingEnabled = true; ocx.imageSmoothingQuality = "high";
        var tw = bw * k, th = bh * k;
        ocx.drawImage(cv, minX, minY, bw, bh, (OUT - tw) / 2, (OUT - th) / 2, tw, th);
        var url = out.toDataURL("image/png"); // tainted (cross-origin) -> throws -> fallback below
        normCache[src] = url; applyNorm(img, url);
      } catch (e9) { normCache[src] = "1"; }
    };
    probe.src = src;
  }
  function paintRow(tr, idx) {
    var tds = tr.children;
    if (!tds || tds.length < 6) return;
    // The row's palette colour for the reactive hover rules in docker.css, and its contrast ink,
    // which the adopt branch of the icon pipeline below reuses.
    var rowInk = "";
    try { var rc = colorFor(idx); rowInk = idealText(rc); tr.style.setProperty("--tt-rb-c", rc); tr.style.setProperty("--tt-rb-ct", rowInk); } catch (e0) {}
    for (var i = 0; i < tds.length; i++) tds[i].style.setProperty("vertical-align", "middle", "important");
    // Column 1 becomes the plugin cell, like Docker's ct-name: the logo at container size with the
    // icon colouring gear on it, and the name with the support thread link beside it. The name is
    // the <strong> in column 2's README markdown.
    if (!tds[0].getAttribute(MARK)) {
      tds[0].setAttribute(MARK, "1");
      var nameEl = tds[1].querySelector("h1, h2, h3") || tds[1].querySelector("strong, b");
      var nm = nameEl ? nameEl.textContent.trim() : ((tds[3].id || "").replace(/^vid-/, ""));
      if (nameEl) nameEl.remove(); // no doubled name in the description column
      var sup = null;
      Array.prototype.slice.call(tds[1].querySelectorAll("a")).forEach(function (a2) { if (/support|hilfe|foren|forum/i.test(a2.textContent)) sup = a2; });
      var box = el("div", "tt-plugname");
      var icoWrap = el("div", "tt-plugico");
      while (tds[0].firstChild) icoWrap.appendChild(tds[0].firstChild);
      var gear = iconGear(nm);
      if (gear) icoWrap.appendChild(gear);
      var txt = el("div", "tt-plugtxt");
      txt.appendChild(el("div", "tt-plugtitle", nm));
      if (sup) {
        var sb = labelled(el("a", "tt-pluglink tt-plugsup"), "Help", LANG === "de" ? "Support-Thread" : "Support thread");
        sb.href = sup.href; sb.target = "_blank"; sb.rel = "noopener"; sb.setAttribute(MARK, "1");
        sup.remove();
        txt.appendChild(sb);
      }
      // This block runs once, so the name is kept for the icon lookup and the per-plugin pin.
      tds[0].setAttribute("data-tt-pname", nm || "");
      box.appendChild(icoWrap); box.appendChild(txt);
      tds[0].appendChild(box);
    }
    var ico = tds[0].querySelector(".tt-plugico");
    // content-sized like the Docker and VM span.hand (62px logo plus 8px padding)
    if (ico) { ico.style.removeProperty("width"); ico.style.removeProperty("height"); }
    // Unraid puts one of three icon types in this cell: <img> (PNG), <i class="fa ..."> and
    // <i class="icon-... list"> (its own glyph font). All three are sized alike below.
    var ibgOn = iconBgOnP();
    var ibgBg = plugBgColor();
    // With the adopt toggle on over a tinted badge there are two shared filters, black ink and
    // white ink, and each row picks the one matching its own rowInk, the value stamped as its
    // --tt-rb-ct above. In the reactive mode the badge rests grey, so the ink is white there.
    var f2, pFlat, pInk, str = parseInt(eff("iconstrength") || "100", 10);
    if (iconBgAdoptsP() && ibgOn && plugTintOn()) {
      var badgeInk = reactive() ? "#fff" : rowInk, rowBlk = badgeInk !== "#fff";
      pFlat = rowBlk ? ensureFlatFilter("tt-plug-mono-svg-blk", "tt-plug-mono-tint-blk", "#161616", str) : ensureFlatFilter("tt-plug-mono-svg-wht", "tt-plug-mono-tint-wht", "#fff", str);
      f2 = rowBlk ? ensureShadeAs("tt-plug-tint-svg-blk", "tt-plug-tint-blk", false) : ensureShadeAs("tt-plug-tint-svg-wht", "tt-plug-tint-wht", true);
      pInk = badgeInk;
    } else {
      f2 = ensureTint();
      pInk = plugIconInk(false);
      // Branch on pInk, which is "" whenever the tint is off; branching on ibgOn would flatten
      // every icon to the box's ink with the tint off.
      pFlat = ensureFlatFilter("tt-plug-mono-svg", "tt-plug-mono-tint", pInk, str);
    }
    var LOGO = logoSize(); // tt.sgsize step = Docker/VM logo size (m default 62px)
    var GLYPH = "calc(" + LOGO + " * .82)";   // a glyph fills its em box, so at 82% it matches the crop of the raster logos
    var pName = tds[0].getAttribute("data-tt-pname") || "";
    var PCI = window.TTTheme && window.TTTheme.icons;
    if (PCI && pName) plugWantNames.push(pName);   // asked for in one batch per paint()
    Array.prototype.slice.call(tds[0].querySelectorAll("img, i")).forEach(function (el2) {
      el2.style.setProperty("width", LOGO, "important");
      el2.style.setProperty("height", LOGO, "important");
      el2.style.setProperty("vertical-align", "middle", "important");
      var isGlyphEl = el2.tagName !== "IMG";
      // A font glyph is monochrome by construction: nothing to measure, nothing to fetch.
      var plan = { treat: "tint", url: "" };
      if (PCI && pName) {
        var pres = PCI.result(pName), pkind = (pres && pres.kind !== "pending") ? pres.kind : "";
        var psrc = isGlyphEl ? "" : el2.getAttribute("data-tt-osrc") || el2.getAttribute("src") || "";
        var pp = PCI.plan(PCI.mode("plugin", pName), pkind, isGlyphEl ? 0 : PCI.spread(psrc), isGlyphEl ? null : PCI.tile(psrc));
        plan = { treat: pp.treat, tile: pp.tile, url: (!isGlyphEl && (pp.src === "glyph" || pp.src === "color")) ? PCI.svgUrl(pName) : "" };
      }
      var want = plan.treat === "native" ? "none" : plan.treat === "flat" ? (pFlat || f2 || "none") : plan.treat === "knock" ? (PCI.knock(pInk, plan.tile, str) || "none") : (f2 || "none");
      if (!isGlyphEl) {
        el2.style.setProperty("object-fit", "contain", "important");
        el2.style.removeProperty("transform"); // superseded by content normalization
        // A fetched logo is cropped too: Simple Icons fill their whole box and dashboard-icons
        // carry their own margins, so only the crop puts every logo at one size.
        plugSetIconSrc(el2, plan.url);
        normalizeIcon(el2);
        el2.style.setProperty("filter", want, "important");
      } else {
        // font glyph (fa- or icon-): size + center to visually match the images
        el2.style.setProperty("font-size", GLYPH, "important");
        el2.style.setProperty("line-height", LOGO, "important");
        el2.style.setProperty("text-align", "center", "important");
        el2.style.setProperty("display", "inline-block", "important");
        var pgif = plugGlyphInkAndFilter(plan, ibgOn, ibgBg, pInk, want);
        if (pgif.color) el2.style.setProperty("color", pgif.color, "important"); else el2.style.removeProperty("color");
        el2.style.setProperty("filter", pgif.filter, "important");
      }
    });
    // col 3: author as a badge
    var au = tds[2];
    if (!au.querySelector(".tt-b")) {
      var name = au.textContent.trim();
      if (name) { au.textContent = ""; var ab = badge("Von", name, idx); ab.classList.add("tt-b-von", "tt-b-pauthor", "tt-plugauth"); au.appendChild(ab); }
    }
    // Column 4 (vid) is rebuilt after every ajax rewrite: [Neu <new>] (orange, only with a pending
    // update) on a line of its own, then [Version <old>] with the changelog link beside it. The
    // native info circle keeps its delegated handler; it is hidden and the link clicks it.
    var vid = tds[3];
    var col = vid.querySelector(".tt-plugver");
    // ShipLog's chip row may be in the cell already, and it belongs under the version
    if (!col) { col = el("div", "tt-plugver"); vid.insertBefore(col, vid.querySelector(":scope > .sl-chiprow")); }
    var redV = vid.querySelector("span.red-text:not([data-ttp]), span.orange-text:not([data-ttp])");
    if (redV && redV.textContent.trim()) {
      redV.setAttribute(MARK, "1");
      redV.style.setProperty("display", "none", "important");
      var nb0 = el("span", "tt-b tt-plugnew"); nb0.setAttribute(MARK, "1");
      nb0.appendChild(el("span", "tt-b-k", "Neu"));
      nb0.appendChild(el("span", "tt-b-v", redV.textContent.trim()));
      nb0.style.setProperty("background", "var(--tt-warn-wash)", "important");
      nb0.style.setProperty("color", "var(--tt-warn-ink)", "important");
      col.insertBefore(nb0, col.firstChild);
    }
    if (!col.querySelector(".tt-verb")) {
      var icon = vid.querySelector("span.fa, i.fa");
      var vtxt = "";
      Array.prototype.slice.call(vid.childNodes).forEach(function (n2) { if (n2.nodeType === 3) { vtxt += n2.textContent; n2.textContent = ""; } });
      vtxt = vtxt.replace(/ /g, " ").trim();
      if (vtxt) { var vb = badge("Version", vtxt, idx + 3); vb.classList.add("tt-verb"); col.appendChild(vb); }
      if (icon) {
        icon.style.setProperty("display", "none", "important");
        var ib = labelled(el("span", "tt-pluglink tt-plugchg"), "WhatsNew", "Changelog"); ib.setAttribute(MARK, "1");
        if (window.TTTheme && window.TTTheme.pressable) window.TTTheme.pressable(ib);
        ib.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); icon.click(); });
        col.appendChild(ib);
      }
    }
    paintStatus(tds[4]);
    // Column 6: the remove control, the same delete control as on the Shares detail page. The
    // confirm checkbox stays a separate sibling (.tt-cb-del) and the button is the delete badge
    // (.tt-b-del); both classes live in styles/docker.css.
    var cb = tds[5].querySelector("input[type=checkbox]");
    if (cb && !cb.getAttribute(MARK)) { cb.setAttribute(MARK, "1"); cb.classList.add("tt-cb-del"); }
    var rm = tds[5].querySelector("a, input[type=button], input[type=submit], button");
    if (rm && !rm.getAttribute(MARK)) {
      rm.setAttribute(MARK, "1");
      rm.classList.add("tt-b-del");
      // Relabel the per-row uninstall control to "Löschen"/"Delete" so it matches the
      // Shares delete badge. Locale-independent gate: the native button carries class="remove"
      // (PHP class='$method'); its onclick holds the untranslated shell command "plugin remove <file>".
      // The sibling class="remove" checkbox is handled above as `cb`, so `rm` is the button.
      var isRemove = rm.tagName === "INPUT" &&
        (rm.classList.contains("remove") || /plugin\s+remove\b/.test(rm.getAttribute("onclick") || ""));
      if (isRemove) {
        rm.value = LANG === "de" ? "Löschen" : "Delete";
      } else if (rm.tagName === "INPUT" && !rm.value.trim()) {
        rm.value = LANG === "de" ? "Entfernen" : "Remove";
      }
      // The uninstall becomes a trash icon with a TowerTorch confirmation, like the container remove,
      // without Unraid's confirm checkbox. The native onclick runs "plugin remove <file>" through
      // openInstall(); it is detached and gated behind ttPluginConfirm, and the button is enabled,
      // since Unraid keeps it disabled until the hidden checkbox is ticked. An <input> cannot hold
      // the trash SVG, so a badge carrying it takes the input's place and the input stays hidden.
      // The .tt-b-delicon look and the hidden checkbox live in docker.css.
      var native = isRemove ? (rm.getAttribute("onclick") || "") : "";
      if (native && window.TTTheme) {
        rm.removeAttribute("onclick");
        rm.disabled = false;
        rm.classList.add("tt-rm-native");
        var slug = (tr.id || "").trim() || "Plugin";
        var runNative; try { runNative = new Function(native); } catch (e) { runNative = function () {}; }
        var ico = window.TTTheme.delIcon(LANG === "de" ? "Plugin löschen" : "Delete plugin", function () { ttPluginConfirm(slug, runNative, ico); });
        rm.parentNode.insertBefore(ico, rm.nextSibling);
        if (cb) cb.classList.add("tt-cb-hidden");
      }
    }
    // The delete badge reads the row's colour, which under the rainbow can be the palette's red; a
    // delete is never red, so it takes the next slot instead (TTTheme.deleteSlot).
    var dc = (ls("tt.rainbow") === "1" && window.TTTheme) ? window.TTTheme.deleteSlot(pal(), idx + (ls("tt.rainbowrot") === "0" ? 0 : RB_OFFSET)) : "";
    Array.prototype.forEach.call(tds[5].querySelectorAll(".tt-b-del"), function (b) {
      if (dc && dc !== colorFor(idx)) { b.style.setProperty("--tt-rb-c", dc); b.style.setProperty("--tt-rb-ct", idealText(dc)); }
      else { b.style.removeProperty("--tt-rb-c"); b.style.removeProperty("--tt-rb-ct"); }
    });
    // Column 2: the description in a fixed, scrollable window instead of dynamix's click-to-expand.
    var desc = tds[1].querySelector(".desc_readmore, .tt-desc");
    if (desc && !desc.getAttribute(MARK)) {
      desc.setAttribute(MARK, "1");
      desc.classList.remove("desc_readmore"); // detach dynamix' click-to-expand
      desc.classList.add("tt-desc");
      var inn = el("div", "tt-descin");
      while (desc.firstChild) inn.appendChild(desc.firstChild);
      desc.appendChild(inn);
      var sib = desc.nextElementSibling; // the chevron the readmore lib left behind
      if (sib && /readmore|toggle/i.test(sib.className || "")) sib.style.setProperty("display", "none", "important");
    }
    if (desc) {
      desc.style.setProperty("font-size", "var(--tt-text-meta)", "important");
      // inline on every pass, because the readmore lib leaves inline heights on some rows
      desc.style.setProperty("display", "block", "important");
      desc.style.setProperty("height", "auto", "important");
      // three whole lines, so no sliver of the next one shows under the window's edge
      desc.style.setProperty("line-height", "1.5", "important");
      desc.style.setProperty("max-height", "4.5em", "important");
      desc.style.setProperty("overflow-y", "auto", "important");
      // the same geometry in every row, so the scrollbars line up
      desc.style.setProperty("width", "100%", "important");
      desc.style.setProperty("box-sizing", "border-box", "important");
      desc.style.setProperty("margin", "0", "important");
    }
  }

  // The head of the list (GlimStone's StatusSummary): one sentence on how many plugins are up to
  // date, and the waiting updates with Unraid's update all. A plugin Unraid has not checked yet
  // counts as not up to date but wants nothing, since some can never be checked.
  function plugSummaryView(list, canUpdate) {
    if (!list.length) return null;
    var de = LANG === "de", n = list.length;
    var up = list.filter(function (p) { return p.update; }).length, cur = list.filter(function (p) { return p.current; }).length;
    var title = up ? (n === 1 ? (de ? "Für das Plugin gibt es ein Update." : "The plugin has an update.")
        : de ? "Für " + up + " von " + n + " Plugins gibt es ein Update." : up + " of " + n + " plugins " + (up === 1 ? "has" : "have") + " an update.")
      : cur === n ? (n === 1 ? (de ? "Das Plugin ist aktuell." : "The plugin is up to date.") : (de ? "Alle " + n + " Plugins sind aktuell." : "All " + n + " plugins are up to date."))
      : !cur ? (n === 1 ? (de ? "Das Plugin ist noch nicht geprüft." : "The plugin has not been checked yet.") : (de ? "Noch ist keins der " + n + " Plugins geprüft." : "None of the " + n + " plugins has been checked yet."))
      : de ? cur + " von " + n + " Plugins " + (cur === 1 ? "ist" : "sind") + " aktuell." : cur + " of " + n + " plugins " + (cur === 1 ? "is" : "are") + " up to date.";
    var needs = up ? [{ key: "update", count: up, tone: "warn", label: up === 1 ? (de ? "Update bereit" : "update ready") : (de ? "Updates bereit" : "updates ready"),
      action: de ? "Alle aktualisieren" : "Update all", glyph: "Sync", disabled: !canUpdate }] : [];
    var short = up ? up + "/" + n + (de ? " mit Update" : " with an update") : cur === n ? (de ? "Alle aktuell" : "All up to date") : cur + "/" + n + (de ? " aktuell" : " up to date");
    return { tone: needs.length ? "warn" : "ok", title: title, short: short, needs: needs };
  }
  // GlimStone's StatusSummary on a list page: the sentence beside its mark, and under it each count
  // that wants something with the button that takes care of it. docker.js, plugins.js and vms.js
  // draw it with the same function.
  function summaryBox(view, run) {
    var T = window.TTTheme || {};
    var box = el("div", "tt-sum");
    box.setAttribute("data-tone", view.tone);
    var line = el("div", "tt-sum-line"), mark = el("span", "tt-sum-mark");
    mark.setAttribute("aria-hidden", "true");
    mark.innerHTML = T.glyph ? T.glyph(view.tone === "ok" ? "Check" : view.tone === "fail" ? "Close" : "Warning") : "";
    line.appendChild(mark);
    // A narrow window takes the sentence's short form.
    var title = line.appendChild(el("p", "tt-sum-title"));
    title.appendChild(el("span", "tt-sum-long", view.title));
    if (view.short) title.appendChild(el("span", "tt-sum-short", view.short));
    box.appendChild(line);
    if (!view.needs.length) return box;
    var list = el("ul", "tt-sum-needs");
    view.needs.forEach(function (need) {
      var li = el("li", "tt-sum-need"), count = el("span", "tt-sum-count", String(need.count));
      count.setAttribute("data-tone", need.tone);
      li.appendChild(count);
      // A line with a short form carries both, and the sheet shows the one that fits.
      var label = li.appendChild(el("span", "tt-sum-label", need.short ? null : need.label));
      if (need.short) { label.appendChild(el("span", "tt-sum-long", need.label)); label.appendChild(el("span", "tt-sum-short", need.short)); }
      // The whole row leads there. Its button is its stop for the keyboard, and a bare need leaves
      // that to a button the bar already has.
      li.addEventListener("click", function () { if (!need.disabled) run(need); });
      if (need.bare) { list.appendChild(li); return; }
      var btn = el("button", "tt-btn tt-sum-btn");
      btn.type = "button"; btn.disabled = need.disabled;
      if (T.labelled) T.labelled(btn, need.glyph, need.action); else btn.textContent = need.action;
      li.appendChild(btn);
      list.appendChild(li);
    });
    box.appendChild(list);
    return box;
  }
  // In a bar the waiting updates keep their count and words beside the sentence, and the bar's own
  // update-all button stands for them, so that need brings no button.
  function barView(view) {
    return { tone: view.tone, title: view.title, short: view.short, needs: view.needs.map(function (n) {
      return n.key !== "update" ? n : { key: n.key, count: n.count, names: n.names, tone: n.tone, label: n.label, action: n.action, glyph: n.glyph, disabled: n.disabled, bare: true };
    }) };
  }
  // The summary leads the bar with Unraid's check and update-all buttons, the same as on the Docker
  // tab, read from Unraid's status column, and is drawn again only when what it says changed, so a
  // keyboard user keeps the button they are on.
  function plugSyncSummary() {
    var tb = document.getElementById("plugin_table"), list = document.getElementById("plugin_list"), old = document.getElementById("tt-plug-sum");
    var host = document.getElementById("tt-plugbtns"), ua = document.querySelector("#updateall input");
    if (!tb || !list || !host) { if (old) old.remove(); return; }
    var rows = Array.prototype.filter.call(list.children, function (tr) { return tr.children.length >= 6; }).map(function (tr) {
      var sid = tr.children[4], update = !!sid.querySelector("input.update:not(:disabled)");
      return { update: update, current: !update && !!sid.querySelector(".green-text, .fa-check") };
    });
    var view = plugSummaryView(rows, !!ua && !ua.disabled);
    if (!view) { if (old) old.remove(); return; }
    var sig = JSON.stringify(view);
    if (old && old.dataset.ttSig === sig && old.parentNode === host) return;
    var box = summaryBox(barView(view), function () { var b = document.querySelector("#updateall input"); if (b && !b.disabled) b.click(); });
    box.id = "tt-plug-sum"; box.dataset.ttSig = sig;
    if (old) old.remove();
    host.insertBefore(box, host.firstChild);
  }
  // Colours the page tab buttons: colorFor() gives the accent, or a rotated palette colour in
  // rainbow mode, so the active tab follows the theme.
  function colorTabs() {
    try {
      Array.prototype.slice.call(document.querySelectorAll("nav.tabs .tabs-container > button[role=tab]")).forEach(function (t, i) {
        if (t.getAttribute("aria-selected") === "true") { var c = colorFor(i); t.style.setProperty("background", c, "important"); t.style.setProperty("color", idealText(c), "important"); }
        else { t.style.removeProperty("background"); t.style.removeProperty("color"); }
      });
      Array.prototype.slice.call(document.querySelectorAll("div.tab input[type=radio] + label, .tabbed input[type=radio] + label")).forEach(function (l, i) {
        var r = l.previousElementSibling, chk = r && r.checked;
        if (chk) { var c2 = colorFor(i); l.style.setProperty("background", c2, "important"); l.style.setProperty("color", idealText(c2), "important"); }
        else { l.style.removeProperty("background"); l.style.removeProperty("color"); }
      });
    } catch (e) {}
  }
  // Section view. In Unraid's tabbed display mode the Plugins page renders the same
  // MainContentTabbed markup as /Shares/Share and /Main (nav.tabs > button[role=tab] paired by
  // index with sibling section[role=tabpanel]), so like shares.js cardPanels() this prepends a
  // .tt-card-head cloned from each hidden tab button to its panel. docker.css, gated on
  // html.tt-on-plugins.tt-sections-plugins, shows every panel and hides only the tab buttons.
  function cardPanels(box) {
    var tablist = box.querySelector('nav.tabs, [role="tablist"]');
    var tabBtns = tablist ? tablist.querySelectorAll('button[role="tab"]') : [];
    var panels = box.querySelectorAll('section[role="tabpanel"]');
    for (var i = 0; i < panels.length; i++) {
      var section = panels[i];
      if (section.getAttribute("data-tt-card")) continue; // idempotent; keeps i == real DOM index
      section.setAttribute("data-tt-card", "1");
      var head = document.createElement("div");
      head.className = "tt-card-head";
      var btn = tabBtns[i];
      if (btn && btn.childNodes.length) { // clone the localized <span.left><icon>Title</span>
        var kids = btn.childNodes;
        for (var k = 0; k < kids.length; k++) head.appendChild(kids[k].cloneNode(true));
      } else {
        head.textContent = (btn && btn.textContent.trim()) || (section.id || "").replace(/-panel$/, "");
      }
      section.insertBefore(head, section.firstChild);
    }
  }
  function flattenTeardown() {
    try {
      var stray = document.querySelectorAll("#displaybox .tt-card-head");
      for (var s = 0; s < stray.length; s++) stray[s].parentNode.removeChild(stray[s]);
      var marked = document.querySelectorAll("#displaybox [data-tt-card]");
      for (var m = 0; m < marked.length; m++) marked[m].removeAttribute("data-tt-card");
    } catch (e) {}
  }
  function paint() {
    try {
      if (localStorage.getItem("tt.theming") === "0" || localStorage.getItem("tt.enable.plugins") === "0") return; // theming or the area is off; a reload reverts
      var tbs = document.querySelectorAll("#plugin_table, table.tablesorter");
      if (!tbs.length) return;
      Array.prototype.slice.call(tbs).forEach(function (t5) { t5.classList.add(t5.querySelector("#plugin_list") ? "tt-plug" : "tt-plug-lite"); });
      var tb = document.querySelector("table.tt-plug") || tbs[0];
      var ths = tb.querySelectorAll("thead th");
      if (ths.length >= 2 && !ths[0].getAttribute(MARK)) {
        ths[0].setAttribute(MARK, "1");
        ths[0].textContent = "Plugin";
        ths[1].textContent = LANG === "de" ? "Beschreibung" : "Description";
      }
      var rows = document.querySelectorAll("#plugin_list > tr");
      plugWantNames = [];
      Array.prototype.slice.call(rows).forEach(function (tr, i) { try { paintRow(tr, i); } catch (e) {} });
      // one batched lookup for the whole table
      try { if (window.TTTheme && window.TTTheme.icons && plugWantNames.length) window.TTTheme.icons.want(plugWantNames); } catch (e) {}
      // the page tabs are styled by CSS (input:checked + label in docker.css), which reads the
      // accent from these :root vars
      document.documentElement.style.setProperty("--tt-accent", accent());
      document.documentElement.style.setProperty("--tt-accent-text", idealText(accent()));
      // the rows are as dense as the Docker tab's (docker.js applySettings)
      document.documentElement.style.setProperty("--tt-density", { compact: "5px", normal: "9px", airy: "14px" }[ls("tt.density")] || "9px");
      // logo-background badge: scope the docker.css .tt-plugico box on/off from the
      // adopt-aware key (honours "Adopt Docker style" via eff()), same as the Docker tab
      document.documentElement.classList.toggle("tt-plugins-iconbg", iconBgOnP());
      // in rainbow and flag mode the logo tile takes the row palette (docker.css gates the tile rule on this)
      document.documentElement.classList.toggle("tt-plugins-rainbow", ls("tt.rainbow") === "1");
      // reactive rainbow: rows rest grey and colour on hover (docker.css hover rules gated here)
      document.documentElement.classList.toggle("tt-shares-rbneutral", reactive());
      // the box's own colour (tt.iconbgcolor, then tt.iconcolor, then the accent), whether or not
      // the tint is on
      var pIbgAcc = plugBgColor();
      if (eff("iconbg") === "1" && pIbgAcc) document.documentElement.style.setProperty("--tt-iconbg-color", pIbgAcc);
      else document.documentElement.style.removeProperty("--tt-iconbg-color");
      // Section view (tt.sections.plugins, off by default): tt-on-plugins marks the page and
      // docker.css gates the flatten block on html.tt-on-plugins.tt-sections-plugins. Pages
      // without nav.tabs sections are left as they are.
      document.documentElement.classList.add("tt-on-plugins");
      var secOn = localStorage.getItem("tt.sections.plugins") === "1";
      document.documentElement.classList.toggle("tt-sections-plugins", secOn);
      var pbox = document.getElementById("displaybox");
      if (pbox) { if (secOn) cardPanels(pbox); else flattenTeardown(); }
      colorTabs();
      if (!window.__ttTabClick) { window.__ttTabClick = 1; document.addEventListener("click", function (e) { try { if (e.target.closest && e.target.closest("nav.tabs, div.tab, .tabbed")) setTimeout(colorTabs, 30); } catch (x) {} }, true); }
      // Install-Plugin tab: a field on the field washes, an accent pill button and an accent checkbox
      Array.prototype.slice.call(document.querySelectorAll("form[name=plugin_install]")).forEach(function (fm) {
        var ti = fm.querySelector("input[type=text]");
        if (ti && !ti.getAttribute(MARK)) {
          ti.setAttribute(MARK, "1");
          ti.style.setProperty("background", "var(--tt-field-rest)", "important");
          ti.style.setProperty("box-shadow", "var(--tt-field-sink)", "important");
          ti.style.setProperty("border", "none", "important");
          ti.style.setProperty("border-radius", "var(--tt-radius-control)", "important");
          ti.style.setProperty("padding", "7px 12px", "important");
          ti.style.setProperty("color", "var(--tt-text)", "important");
        }
        var sub = fm.querySelector("input[type=submit]");
        if (sub && !sub.getAttribute(MARK)) { sub.setAttribute(MARK, "1"); pill(sub, accent()); sub.style.setProperty("cursor", "pointer", "important"); }
        var fc = fm.querySelector("input[type=checkbox]");
        if (fc && !fc.getAttribute(MARK)) { fc.setAttribute(MARK, "1"); fc.style.setProperty("accent-color", accent(), "important"); }
      });
      // every other table on the composite page (install errors / stale tab)
      Array.prototype.slice.call(document.querySelectorAll("table.tablesorter")).forEach(function (t4) { if (t4.id !== "plugin_table") t4.classList.add("tt-plug-lite"); });
      // lite tables (install errors / stale): an ERROR pill, and the action as an accent badge, since
      // a remove is never painted red
      Array.prototype.slice.call(document.querySelectorAll("table.tt-plug-lite tbody tr")).forEach(function (tr5) {
        var st5 = tr5.querySelector("span.orange-text, span.red-text");
        if (st5 && !st5.getAttribute(MARK)) { st5.setAttribute(MARK, "1"); pill(st5, "var(--tt-warn-wash)", "var(--tt-warn-ink)"); }
        var ac5 = tr5.querySelector("a, input[type=button]");
        if (ac5 && !ac5.getAttribute(MARK)) { ac5.setAttribute(MARK, "1"); pill(ac5, accent(), idealText(accent())); ac5.style.setProperty("cursor", "pointer", "important"); }
      });
      plugPinTick();
      // The Check/Update/Remove buttons in the tab bar rest grey like every secondary button, and
      // take their palette slot under the pointer (docker.css .tt-plugbar-btn): the page has no
      // filled action of its own (GlimStone rule 3).
      Array.prototype.slice.call(document.querySelectorAll("#checkall input, #updateall input, #removeall input")).forEach(function (b2, i2) {
        var bc = colorFor(i2 + 6);
        b2.style.setProperty("--tt-rb-c", bc); b2.style.setProperty("--tt-rb-ct", idealText(bc));
        if (!b2.getAttribute(MARK)) {
          pill(b2, "");
          b2.style.removeProperty("background"); b2.style.removeProperty("color");
          b2.classList.add("tt-plugbar-btn");
          // The md size of the tab pills, with the height fixed and the text centred. An inline
          // !important outranks every sheet, so the values come from the tokens.
          b2.style.setProperty("height", "var(--tt-md-h, 30px)", "important");
          b2.style.setProperty("padding", "var(--tt-md-pad, 0 20px)", "important");
          b2.style.setProperty("line-height", "1", "important");
          b2.style.setProperty("box-sizing", "border-box", "important");
          b2.style.setProperty("font-size", "var(--tt-md-fs)", "important");
          b2.style.setProperty("font-weight", "600", "important");
          b2.style.setProperty("cursor", "pointer", "important");
          b2.setAttribute(MARK, "1");
        }
      });
      plugSyncSummary();
      // The tiles read the rows this pass has just painted (plugintiles.js).
      if (typeof window.ttPluginTilesApply === "function") window.ttPluginTilesApply();
    } catch (e) {}
  }

  // Adopts the tt.* settings mirrored in the engine, so the accent and rainbow match the other
  // tabs on every origin.
  function adopt(done) {
    fetch(PROXY + "?path=config", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        try { var u = c && c.ui_settings; if (u) Object.keys(u).forEach(function (k) { if (/^tt[a-z]*\./.test(k) && k !== "tt.stateCache" && ls(k) !== u[k]) localStorage.setItem(k, u[k]); }); } catch (e) {}
        done();
      })
      .catch(function () { done(); });
  }

  function boot() {
    try { window.ttPluginsApply = paint; } catch (e) {} // lets the TowerTorch Settings page repaint this tab live, like ttSharesApply
    if (localStorage.getItem("tt.enable.plugins") === "0" || localStorage.getItem("tt.theming") === "0") return; // area disabled, or master theming off
    // Paint from the mirrored tt.* localStorage first rather than waiting for /api/config;
    // adopt() below paints again once the settings are in.
    paint();
    // Icon pipeline: repaint once an engine lookup or a complexity measurement lands. Fires
    // only on a real change (tt-theme.js), so it settles instead of looping.
    try { if (window.TTTheme && window.TTTheme.icons) window.TTTheme.icons.onResolved(function () { try { paint(); } catch (e) {} }); } catch (e) {}
    var host = document.getElementById("displaybox") || document.body; // whole page: tab switches + ajax rewrites
    // Paint in the same frame the DOM changes and coalesce bursts. childList and subtree only, so
    // a per-second status text tick cannot force a full re-skin, and the observer is disconnected
    // during our own paint so it cannot trigger itself.
    var pObs = null, pBusy = false, pTrail = false, pT = null;
    function pSweep() {
      pBusy = true; pTrail = false;
      try { if (pObs) pObs.disconnect(); } catch (e) {}
      try { paint(); } catch (e) {}
      try { if (pObs) pObs.observe(host, { childList: true, subtree: true }); } catch (e) {}
      pT = setTimeout(function () { pT = null; pBusy = false; if (pTrail) pSweep(); }, 250);
    }
    pObs = new MutationObserver(function () { if (pBusy) { pTrail = true; return; } pSweep(); });
    pObs.observe(host, { childList: true, subtree: true });
    document.addEventListener("change", function () { setTimeout(paint, 50); }); // tab switches repaint the pills
    [600, 1500, 3500].forEach(function (ms) { setTimeout(paint, ms); });          // late-render safety net (idempotent)
    adopt(function () { paint(); });   // paint again with the mirrored settings
    // The TowerTorch Settings page writes tt.* and ttp.* keys from another tab, so repaint live.
    // tt.stateCache is skipped because the Docker tab rewrites it every 9s.
    try { window.addEventListener("storage", function (e) { if (e && e.key && e.key !== "tt.stateCache" && /^tt[a-z]*\./.test(e.key)) paint(); }); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();