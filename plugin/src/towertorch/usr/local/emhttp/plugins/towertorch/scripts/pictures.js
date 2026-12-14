// The animated pictures the areas share (GlimStone, "Illustrations"): a bar tall enough to slosh
// at its end, a vessel that holds a fill level, a checkmark that draws itself, a line with packets
// on it and a ring that shows progress. Loaded on every page through TowerTorch.Pictures.page as
// window.TTPictures, before the area scripts.
//
// The vessel, the check and the ring move in CSS on the dials of TowerTorch.Pictures.css,
// so the motion level and a request for less motion reach them there. The packets move with SMIL,
// which no stylesheet reaches, so they ask still() and are drawn again when the answer changes.
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var REDUCED = "(prefers-reduced-motion: reduce)";

  function still() {
    return window.matchMedia(REDUCED).matches || document.documentElement.getAttribute("data-tt-motion") === "off";
  }
  // Each watcher answers false once its picture has left the page, and is dropped then.
  var watchers = null;
  function onStill(fn) {
    if (!watchers) {
      watchers = [];
      var tell = function () { watchers = watchers.filter(function (w) { return w(); }); };
      window.matchMedia(REDUCED).addEventListener("change", tell);
      new MutationObserver(tell).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tt-motion"] });
    }
    watchers.push(fn);
  }

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function clamp(v) { return Math.max(0, Math.min(1, +v || 0)); }
  var nf = (function () { try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: 0 }); } catch (e) { return { format: String }; } })();

  // The vessel is 34 by 40, KnightLoader's drawing. The liquid stands between the floor and the
  // brim, the dashed line where the place counts as full, and reaches well past the walls so it
  // still fills the vessel while it tilts. The back layer stands a little higher and shows where
  // the front one has swung away from it. A crest rests squashed at a wall and runs up it as the
  // sheet stretches it; the hump crosses the middle, the ripple runs from the left wall to the right.
  var BRIM = 8, FLOOR = 35.5;
  var BODY = "M-20 0H54V45H-20z", BACK = "M-20 -.5H54V45H-20z";
  var CREST = "M-5 .6V-1H0C.9 -.55 2.7 -.03 6 0V.6z";
  var HUMP = "M11 .6V0C13 0 14.5 -1 17 -1S21 0 23 0V.6z";
  var RIPPLE = "M7.5 .6V0C9 0 9.6 -1 10.5 -1S12 0 13.5 0V.6z";
  // [x, radius]. The sheet times each by its place among its kind, so the order is part of the animation.
  var BUBBLES = [[10.5, 0.5], [16.5, 0.45], [24.5, 0.7]];
  var POPS = [[13.5, 0.7], [19, 0.6], [21, 0.65]];
  var vesselN = 0;
  function levelOf(share) { return FLOOR - clamp(share) * (FLOOR - BRIM); }

  // The walls and the inside are rectangles reaching far above the top, cut off there, so their
  // lower corners can follow the shape setting through the sheet's rx.
  function vesselSvg(id) {
    var top = '<clipPath id="' + id + '-top"><rect x="-10" y="3" width="54" height="40"/></clipPath>';
    var inside = '<clipPath id="' + id + '" clip-path="url(#' + id + '-top)"><rect class="tt-vessel-in" x="7.5" y="-30" width="19" height="65.5" rx="4.5"/></clipPath>';
    var crest = function (cls) { return '<path class="tt-vessel-liquid ' + cls + '" d="' + CREST + '"/>'; };
    var bubbles = BUBBLES.map(function (b) { return '<circle class="tt-vessel-bubble" cx="' + b[0] + '" cy="0" r="' + b[1] + '"/>'; }).join("");
    var pops = POPS.map(function (p) {
      var at = ' cx="' + p[0] + '" cy="0"';
      return '<g class="tt-vessel-pop"><circle class="tt-vessel-pop-bubble"' + at + ' r="' + p[1] + '"/><circle class="tt-vessel-pop-ring"' + at + ' r="' + p[1] + '"/>' +
        '<circle class="tt-vessel-pop-drop"' + at + ' r=".3"/><circle class="tt-vessel-pop-drop"' + at + ' r=".3"/><circle class="tt-vessel-pop-drop"' + at + ' r=".3"/></g>';
    }).join("");
    return '<svg viewBox="0 0 34 40" role="progressbar" aria-valuemin="0" aria-valuemax="100"><defs>' + top + inside + "</defs>" +
      '<rect class="tt-vessel-wash tt-vessel-in" x="7.5" y="-30" width="19" height="65.5" rx="4.5" clip-path="url(#' + id + '-top)"/>' +
      '<g clip-path="url(#' + id + ')"><g class="tt-vessel-level">' +
      '<g class="tt-vessel-splash-tilt"><path class="tt-vessel-liquid tt-vessel-back" d="' + BACK + '"/><g class="tt-vessel-tilt">' +
      '<path class="tt-vessel-liquid" d="' + BODY + '"/><path class="tt-vessel-liquid tt-vessel-hump" d="' + HUMP + '"/><path class="tt-vessel-liquid tt-vessel-splash-ripple" d="' + RIPPLE + '"/>' +
      '<g transform="translate(7.5 0)">' + crest("tt-vessel-crest tt-vessel-crest-left") + crest("tt-vessel-splash-crest") + "</g>" +
      '<g transform="translate(26.5 0) scale(-1 1)">' + crest("tt-vessel-crest tt-vessel-crest-right") + "</g></g></g>" +
      '<g class="tt-vessel-bubbles">' + bubbles + "</g><g>" + pops + "</g></g></g>" +
      '<rect class="tt-vessel-wall" x="6" y="-30" width="22" height="67" rx="6" clip-path="url(#' + id + '-top)"/>' +
      '<path class="tt-vessel-brim" d="M2 ' + BRIM + 'H32"/></svg>';
  }

  // vessel draws a fill level against the dashed line that means full. share is 0 to 1, tone is
  // "accent" (the --tt-pic-c colour, the accent by default), "warn" or "err". It rises from the
  // floor to its level once it is in the page; setLevel moves it there again.
  function vessel(opts) {
    opts = opts || {};
    var wrap = document.createElement("span");
    wrap.className = "tt-vessel";
    wrap.innerHTML = vesselSvg("tt-vessel-" + (++vesselN));
    var svg = wrap.querySelector("svg"), level = wrap.querySelector(".tt-vessel-level");
    var shown = null;
    function place(y) {
      level.style.transform = "translateY(" + y.toFixed(2) + "px)";
      svg.style.setProperty("--tt-vessel-depth", (FLOOR - y).toFixed(2));
    }
    var api = {
      el: wrap,
      svg: svg,
      setLevel: function (share) {
        var s = clamp(share);
        if (s === shown) return api;
        shown = s;
        place(levelOf(s));
        svg.setAttribute("aria-valuenow", String(Math.round(s * 100)));
        return api;
      },
      setTone: function (tone) {
        var t = tone === "warn" || tone === "err" ? tone : "accent";
        if (wrap.getAttribute("data-tone") !== t) wrap.setAttribute("data-tone", t);
        return api;
      },
      // A splash still running starts over rather than adding to itself: reading the layout
      // applies the removal, so the class added back starts a new animation.
      splash: function () {
        svg.classList.remove("tt-vessel-splashing");
        void svg.getBoundingClientRect();
        svg.classList.add("tt-vessel-splashing");
        return api;
      }
    };
    if (opts.label) svg.setAttribute("aria-label", opts.label);
    api.setTone(opts.tone);
    place(FLOOR + 3);
    var first = clamp(opts.share);
    window.requestAnimationFrame(function () { api.setLevel(first); });
    return api;
  }

  // drawCheck draws GlimStone's checkmark into container. pathLength 1 lets a 1 to 0 dash offset
  // draw the whole glyph whatever its length. Each call puts a fresh node in, so it draws again.
  function drawCheck(container, label) {
    var old = container.querySelector(":scope > .tt-check");
    if (old) container.removeChild(old);
    var svg = svgEl("svg", { "class": "tt-check", viewBox: "0 0 16 16", role: label ? "img" : null, "aria-label": label || null, "aria-hidden": label ? null : "true" });
    svgEl("path", { "class": "tt-check-draw", d: "M3.5 8.5 6.5 11.5 12.5 4.5", pathLength: "1" }, svg);
    container.appendChild(svg);
    return svg;
  }

  // A line through two points, bent so it leaves and reaches each of them level, as chords for
  // its length and the places along it, since packets keep one speed.
  var CHORDS = 24;
  function curve(a, b) {
    var mid = (a[0] + b[0]) / 2, marks = [a];
    for (var i = 1; i <= CHORDS; i++) {
      var u = i / CHORDS, v = 1 - u;
      marks.push([v * v * v * a[0] + 3 * v * u * mid + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * a[1] + 3 * v * u * u * b[1] + u * u * u * b[1]]);
    }
    var walked = [0];
    for (var k = 1; k < marks.length; k++) walked.push(walked[k - 1] + Math.hypot(marks[k][0] - marks[k - 1][0], marks[k][1] - marks[k - 1][1]));
    var length = walked[walked.length - 1];
    return {
      d: "M" + a[0] + " " + a[1] + "C" + mid + " " + a[1] + " " + mid + " " + b[1] + " " + b[0] + " " + b[1],
      length: length,
      at: function (share) {
        var want = clamp(share) * length, j = 1;
        while (j < walked.length - 1 && walked[j] < want) j++;
        var part = (want - walked[j - 1]) / (walked[j] - walked[j - 1] || 1);
        return [marks[j - 1][0] + (marks[j][0] - marks[j - 1][0]) * part, marks[j - 1][1] + (marks[j][1] - marks[j - 1][1]) * part];
      }
    };
  }
  // Viewbox units a second for everything that travels: a short line takes less time, never less speed.
  var TRAVEL = 70;
  // Seconds a vessel's splash settles before a packet can start the next one, so a dense line
  // keeps the liquid lively without shaking it.
  var SETTLE = 0.8;
  function fixed(n) { return (Math.round(n * 1000) / 1000).toString(); }

  // flow draws a line from one point of svg to another with packets on it, one every gap units,
  // all at one speed. A packet that reaches opts.land, a vessel, makes it splash. The still frame
  // stands the packets where a moment of the loop would.
  function flow(svg, from, to, opts) {
    opts = opts || {};
    var line = curve(from, to), size = opts.size || 3;
    var every = (opts.gap || 44) / TRAVEL, crossing = line.length / TRAVEL;
    var count = Math.max(1, Math.ceil(crossing / every)), loop = count * every, share = Math.min(1, crossing / loop);
    var g = svgEl("g", { "class": "tt-flow" }, svg);
    svgEl("path", { "class": "tt-flow-line", d: line.d }, g);
    var packets = svgEl("g", { "class": "tt-flow-packets", "data-packets": count }, g);
    var frame = 0, gone = false;

    function draw() {
      while (packets.firstChild) packets.removeChild(packets.firstChild);
      if (frame) { window.cancelAnimationFrame(frame); frame = 0; }
      if (still()) {
        for (var i = 0; i < count; i++) { var p = line.at((i + 0.5) / count); svgEl("circle", { "class": "tt-flow-packet", cx: fixed(p[0]), cy: fixed(p[1]), r: size }, packets); }
        return;
      }
      for (var n = 0; n < count; n++) {
        var one = svgEl("g", { opacity: "0" }, packets), begin = fixed(n * every) + "s", dur = fixed(loop) + "s";
        svgEl("animateMotion", { path: line.d, begin: begin, dur: dur, repeatCount: "indefinite", calcMode: "linear", keyPoints: "0;1;1", keyTimes: "0;" + fixed(share) + ";1" }, one);
        svgEl("animate", { attributeName: "opacity", begin: begin, dur: dur, repeatCount: "indefinite", calcMode: "discrete", values: "1;0", keyTimes: "0;" + fixed(share) }, one);
        svgEl("circle", { "class": "tt-flow-packet", r: size }, one);
      }
      if (opts.land) watchLandings();
    }
    // Landings are counted on the picture's own SMIL clock from frame to frame, never on timers
    // that would run ahead of it.
    function watchLandings() {
      var landings = function (t) { return Math.floor((t - crossing) / every); };
      var last = svg.getCurrentTime();
      var tick = function () {
        if (gone || !g.isConnected) return;
        var now = svg.getCurrentTime(), v = opts.land;
        if (now >= crossing && landings(now) > landings(last) && !(now - (v.__ttLanded || -Infinity) < SETTLE)) { v.__ttLanded = now; v.splash(); }
        if (now < last) v.__ttLanded = -Infinity;
        last = now;
        frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    }
    draw();
    onStill(function () { if (gone || !g.isConnected) return false; draw(); return true; });
    return {
      el: g,
      remove: function () {
        gone = true;
        if (frame) window.cancelAnimationFrame(frame);
        if (g.parentNode) g.parentNode.removeChild(g);
      }
    };
  }

  // ring is a progress ring with its percentage in the middle (GlimStone: "a status ring becomes
  // a progress ring while work runs"). It draws in currentColor, so it takes the ink of whatever
  // it stands in. It shows the share rounded down, so it never reads 100 % before the end.
  function ring(label) {
    var wrap = document.createElement("span");
    wrap.className = "tt-ring";
    wrap.setAttribute("role", "progressbar");
    wrap.setAttribute("aria-valuemin", "0");
    wrap.setAttribute("aria-valuemax", "100");
    if (label) wrap.setAttribute("aria-label", label);
    wrap.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="tt-ring-track" cx="20" cy="20" r="16.5"/>' +
      '<circle class="tt-ring-arc" cx="20" cy="20" r="16.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 20 20)"/></svg><span class="tt-ring-pct"></span>';
    var arc = wrap.querySelector(".tt-ring-arc"), pct = wrap.querySelector(".tt-ring-pct");
    var api = {
      el: wrap,
      set: function (share) {
        var whole = Math.floor(clamp(share) * 100);
        if (wrap.getAttribute("aria-valuenow") === String(whole)) return api;
        arc.setAttribute("stroke-dashoffset", String(100 - clamp(share) * 100));
        pct.textContent = nf.format(whole) + " %";
        wrap.setAttribute("aria-valuenow", String(whole));
        return api;
      }
    };
    return api;
  }

  // The pictures of the areas' empty cards in GlimStone's house style (styles/glim-art.css).
  // empty(kind, title) draws one over its title, as GlimStone's empty state stands.
  var EMPTY = {
    // No unassigned disks: an empty drive bay with a drive drawn half out of it.
    disks:
      '<svg viewBox="22 4 156 140" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="bay" class="glim-art-l1"><rect x="30" y="52" width="140" height="84" rx="12" class="glim-art-fill-stone-shade"/><path d="M165.55 54.67A12 12 0 0 0 158 52H42A12 12 0 0 0 30 64V124A12 12 0 0 0 34.45 133.33Z" class="glim-art-fill-stone"/><rect x="42" y="64" width="116" height="26" rx="7" class="glim-art-fill-deep"/><rect x="42" y="98" width="116" height="26" rx="7" class="glim-art-fill-deep"/><rect x="52" y="108" width="36" height="6" rx="3" class="glim-art-fill-detail"/><rect x="146" y="108" width="6" height="6" rx="3" class="glim-art-fill-detail"/></g>' +
      '<g data-part="drive" class="glim-art-l2"><g class="glim-art-pop glim-art-idle"><rect x="46" y="12" width="108" height="30" rx="7" class="glim-art-fill-stone-shade"/><path d="M150.54 12.96A7 7 0 0 0 147 12H53A7 7 0 0 0 46 19V35A7 7 0 0 0 49.46 41.04Z" class="glim-art-fill-stone"/><rect x="58" y="20" width="34" height="14" rx="4" class="glim-art-fill-accent"/><rect x="138" y="24" width="6" height="6" rx="3" class="glim-art-fill-detail"/></g></g>' +
      '</svg>',
    // No shares: the house folder and a plus for the first one.
    shares:
      '<svg viewBox="28 15 161 122" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="folder" class="glim-art-l1"><g transform="translate(36 42.92) scale(0.43)"><g><path d="M0 16Q0 0 16 0H86Q96 0 102 10L110 24H244Q260 24 260 40V184Q260 200 244 200H16Q0 200 0 184Z" class="glim-art-fill-accent-shade"/></g><g><rect x="36" y="30" width="196" height="120" rx="8" class="glim-art-fill-stone-shade"/><path d="M229.06 31.8A8 8 0 0 0 224 30H44A8 8 0 0 0 36 38V142A8 8 0 0 0 38.94 148.2Z" class="glim-art-fill-stone"/><rect x="22" y="42" width="200" height="120" rx="8" class="glim-art-fill-stone-shade"/><path d="M219.03 43.78A8 8 0 0 0 214 42H30A8 8 0 0 0 22 50V154A8 8 0 0 0 24.97 160.22Z" class="glim-art-fill-stone"/><rect x="42" y="60" width="96" height="8" rx="4" class="glim-art-fill-detail"/><rect x="42" y="76" width="140" height="8" rx="4" class="glim-art-fill-detail"/></g><g><rect x="0" y="72" width="260" height="128" rx="16" class="glim-art-fill-accent-shade"/><path d="M253.56 75.17A16 16 0 0 0 244 72H16A16 16 0 0 0 0 88V184A16 16 0 0 0 6.44 196.83Z" class="glim-art-fill-accent"/><rect x="96" y="116" width="68" height="10" rx="5" class="glim-art-fill-accent-shade"/></g></g></g>' +
      '<g data-part="add" class="glim-art-l2"><g class="glim-art-pop glim-art-idle"><clipPath id="tt-art-shares-c1"><path d="M163.5 23H172.5V31.5H181V40.5H172.5V49H163.5V40.5H155V31.5H163.5Z"/></clipPath><path d="M163.5 23H172.5V31.5H181V40.5H172.5V49H163.5V40.5H155V31.5H163.5Z" class="glim-art-fill-accent-shade"/><path d="M155 23H181L155 49Z" clip-path="url(#tt-art-shares-c1)" class="glim-art-fill-accent"/></g></g>' +
      '</svg>',
    // No plugins: a puzzle piece and a plus where the next one goes.
    plugins:
      '<svg viewBox="42 25 143 113" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="piece" class="glim-art-l1"><path d="M50 50H78Q78 34 92 34Q106 34 106 50H134V76Q150 76 150 90Q150 104 134 104V130H50V104Q66 104 66 90Q66 76 50 76Z" class="glim-art-fill-stone-shade"/><clipPath id="tt-art-plugins-c"><path d="M50 50H78Q78 34 92 34Q106 34 106 50H134V76Q150 76 150 90Q150 104 134 104V130H50V104Q66 104 66 90Q66 76 50 76Z"/></clipPath><path d="M50 34H150L50 130Z" clip-path="url(#tt-art-plugins-c)" class="glim-art-fill-stone"/></g>' +
      '<g data-part="add" class="glim-art-l2"><g class="glim-art-pop glim-art-idle"><clipPath id="tt-art-plugins-c1"><path d="M159.5 33H168.5V41.5H177V50.5H168.5V59H159.5V50.5H151V41.5H159.5Z"/></clipPath><path d="M159.5 33H168.5V41.5H177V50.5H168.5V59H159.5V50.5H151V41.5H159.5Z" class="glim-art-fill-accent-shade"/><path d="M151 33H177L151 59Z" clip-path="url(#tt-art-plugins-c1)" class="glim-art-fill-accent"/></g></g>' +
      '</svg>',
    // A search that finds no setting: a sheet under a magnifier that sees nothing.
    search:
      '<svg viewBox="36 4 121 145" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="sheet" class="glim-art-l1"><clipPath id="tt-art-search-c1"><path d="M44 21Q44 12 53 12H108.4L136 39.599999999999994V127Q136 136 127 136H53Q44 136 44 127Z"/></clipPath><path d="M44 21Q44 12 53 12H108.4L136 39.599999999999994V127Q136 136 127 136H53Q44 136 44 127Z" class="glim-art-fill-stone-shade"/><path d="M44 12H136L44 136Z" clip-path="url(#tt-art-search-c1)" class="glim-art-fill-stone"/><path d="M108.4 12L136 39.599999999999994H116.4Q108.4 39.599999999999994 108.4 31.599999999999994Z" class="glim-art-fill-detail"/><rect x="58" y="44" width="44" height="6" rx="3" class="glim-art-fill-detail"/><rect x="58" y="60" width="56" height="6" rx="3" class="glim-art-fill-detail"/><rect x="58" y="76" width="36" height="6" rx="3" class="glim-art-fill-detail"/><rect x="58" y="92" width="52" height="6" rx="3" class="glim-art-fill-detail"/></g>' +
      '<g data-part="lens" class="glim-art-l2"><g class="glim-art-pop glim-art-idle"><g transform="rotate(45 134 106)"><rect x="126" y="118" width="16" height="34" rx="8" class="glim-art-fill-accent-shade"/><path d="M140.46 121.28A8 8 0 0 0 134 118H134A8 8 0 0 0 126 126V144A8 8 0 0 0 127.54 148.72Z" class="glim-art-fill-accent"/></g><circle cx="118" cy="88" r="31" class="glim-art-fill-stone-shade"/><path d="M96.08 109.92A31 31 0 0 1 139.92 66.08Z" class="glim-art-fill-stone"/><circle cx="118" cy="88" r="21" class="glim-art-fill-deep"/><rect x="105" y="85.5" width="26" height="5" rx="2.5" class="glim-art-fill-detail"/></g></g>' +
      '</svg>',
    // No containers: an open shipping container with nothing inside and a plus.
    docker:
      '<svg viewBox="22 13 157 125" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="box" class="glim-art-l1"><rect x="30" y="50" width="140" height="80" rx="8" class="glim-art-fill-stone-shade"/><path d="M166.97 51.73A8 8 0 0 0 162 50H38A8 8 0 0 0 30 58V122A8 8 0 0 0 33.03 128.27Z" class="glim-art-fill-stone"/><rect x="40" y="60" width="6" height="60" rx="3" class="glim-art-fill-stone-shade"/><rect x="54" y="60" width="6" height="60" rx="3" class="glim-art-fill-stone-shade"/><rect x="68" y="60" width="6" height="60" rx="3" class="glim-art-fill-stone-shade"/><rect x="82" y="60" width="6" height="60" rx="3" class="glim-art-fill-stone-shade"/><rect x="102" y="60" width="58" height="60" rx="5" class="glim-art-fill-deep"/></g>' +
      '<g data-part="add" class="glim-art-l2"><g class="glim-art-pop glim-art-idle"><clipPath id="tt-art-docker-c1"><path d="M153.5 21H162.5V29.5H171V38.5H162.5V47H153.5V38.5H145V29.5H153.5Z"/></clipPath><path d="M153.5 21H162.5V29.5H171V38.5H162.5V47H153.5V38.5H145V29.5H153.5Z" class="glim-art-fill-accent-shade"/><path d="M145 21H171L145 47Z" clip-path="url(#tt-art-docker-c1)" class="glim-art-fill-accent"/></g></g>' +
      '</svg>',
    // No virtual machines: a computer whose screen holds an empty window, and a plus.
    vms:
      '<svg viewBox="44 15 137 118" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="computer" class="glim-art-l1"><rect x="92" y="102" width="16" height="16" class="glim-art-fill-stone-shade"/><path d="M92 102H108L92 118Z" class="glim-art-fill-stone"/><rect x="74" y="114" width="52" height="11" rx="5" class="glim-art-fill-stone-shade"/><path d="M123.31 114.57A5 5 0 0 0 121 114H79A5 5 0 0 0 74 119V120A5 5 0 0 0 76.69 124.43Z" class="glim-art-fill-stone"/><rect x="52" y="38" width="96" height="68" rx="8" class="glim-art-fill-stone-shade"/><path d="M145.24 39.95A8 8 0 0 0 140 38H60A8 8 0 0 0 52 46V98A8 8 0 0 0 54.76 104.05Z" class="glim-art-fill-stone"/><rect x="59" y="45" width="82" height="52" rx="5" class="glim-art-fill-deep"/><circle cx="100" cy="101.5" r="2" class="glim-art-fill-detail"/></g>' +
      '<g data-part="window" class="glim-art-l2"><g class="glim-art-pop"><rect x="74" y="54" width="52" height="34" rx="5" class="glim-art-fill-stone-shade"/><path d="M124.21 55.17A5 5 0 0 0 121 54H79A5 5 0 0 0 74 59V83A5 5 0 0 0 75.79 86.83Z" class="glim-art-fill-stone"/><rect x="80" y="64" width="40" height="18" rx="3" class="glim-art-fill-deep"/><circle cx="81" cy="59" r="2" class="glim-art-fill-detail"/><circle cx="87" cy="59" r="2" class="glim-art-fill-detail"/></g></g>' +
      '<g data-part="add" class="glim-art-l3"><g class="glim-art-pop glim-art-idle"><clipPath id="tt-art-vms-c1"><path d="M155.5 23H164.5V31.5H173V40.5H164.5V49H155.5V40.5H147V31.5H155.5Z"/></clipPath><path d="M155.5 23H164.5V31.5H173V40.5H164.5V49H155.5V40.5H147V31.5H155.5Z" class="glim-art-fill-accent-shade"/><path d="M147 23H173L147 49Z" clip-path="url(#tt-art-vms-c1)" class="glim-art-fill-accent"/></g></g>' +
      '</svg>',
    // Outside a fortress: a gatehouse with its gate shut and a key beside it.
    fortress:
      '<svg viewBox="26 24 172 112" class="glim-art glim-art-scene" focusable="false">' +
      '<g data-part="wall" class="glim-art-l1"><clipPath id="tt-art-fortress-c1"><path d="M34 50Q34 44 40 44H52V36Q52 32 56 32H66Q70 32 70 36V44H90V36Q90 32 94 32H106Q110 32 110 36V44H130V36Q130 32 134 32H144Q148 32 148 36V44H150Q156 44 156 50V128H34Z"/></clipPath><path d="M34 50Q34 44 40 44H52V36Q52 32 56 32H66Q70 32 70 36V44H90V36Q90 32 94 32H106Q110 32 110 36V44H130V36Q130 32 134 32H144Q148 32 148 36V44H150Q156 44 156 50V128H34Z" class="glim-art-fill-stone-shade"/><path d="M34 32H156L34 128Z" clip-path="url(#tt-art-fortress-c1)" class="glim-art-fill-stone"/></g>' +
      '<g data-part="gate" class="glim-art-l2"><path d="M70 128V94Q70 70 95 70Q120 70 120 94V128Z" class="glim-art-fill-deep"/><rect x="81" y="80" width="5" height="48" rx="2.5" class="glim-art-fill-detail"/><rect x="92.5" y="72" width="5" height="56" rx="2.5" class="glim-art-fill-detail"/><rect x="104" y="80" width="5" height="48" rx="2.5" class="glim-art-fill-detail"/><rect x="72" y="98" width="46" height="5" rx="2.5" class="glim-art-fill-detail"/><circle cx="52" cy="66" r="5" class="glim-art-fill-detail"/><circle cx="138" cy="66" r="5" class="glim-art-fill-detail"/></g>' +
      '<g data-part="key" class="glim-art-l3"><g class="glim-art-pop glim-art-idle"><circle cx="174" cy="74" r="16" class="glim-art-fill-accent-shade"/><path d="M162.69 85.31A16 16 0 0 1 185.31 62.69Z" class="glim-art-fill-accent"/><circle cx="174" cy="74" r="6" class="glim-art-fill-deep"/><rect x="168" y="86" width="12" height="44" rx="6" class="glim-art-fill-accent-shade"/><path d="M179.19 88.98A6 6 0 0 0 174 86H174A6 6 0 0 0 168 92V124A6 6 0 0 0 168.81 127.02Z" class="glim-art-fill-accent"/><rect x="180" y="110" width="12" height="7" rx="3" class="glim-art-fill-accent-shade"/><path d="M190.87 110.66A3 3 0 0 0 189 110H183A3 3 0 0 0 180 113V114A3 3 0 0 0 181.13 116.34Z" class="glim-art-fill-accent"/><rect x="180" y="121" width="9" height="7" rx="3" class="glim-art-fill-accent-shade"/><path d="M188.01 121.77A3 3 0 0 0 186 121H183A3 3 0 0 0 180 124V125A3 3 0 0 0 180.99 127.23Z" class="glim-art-fill-accent"/></g></g>' +
      '</svg>'
  };
  function empty(kind, title) {
    var box = document.createElement("div");
    box.className = "glim-empty";
    var art = document.createElement("span");
    art.className = "glim-empty-art";
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = EMPTY[kind];
    box.appendChild(art);
    var p = document.createElement("p");
    p.className = "glim-empty-title";
    p.textContent = title;
    box.appendChild(p);
    return box;
  }

  window.TTPictures = {
    sloshBar: window.TTTheme && window.TTTheme.slosh,
    vessel: vessel,
    drawCheck: drawCheck,
    flow: flow,
    ring: ring,
    still: still,
    empty: empty,
    emptyArt: EMPTY
  };
})();
