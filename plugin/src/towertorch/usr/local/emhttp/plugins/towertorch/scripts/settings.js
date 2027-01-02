/* The TowerTorch settings page. Client-side only: it renders a card-based form into
 * #tt-settings and persists to localStorage under the tt.* keys, which the Docker-tab enhancer reads
 * and reacts to live through the storage event. */
(function () {
  "use strict";
  var root = document.getElementById("tt-settings");
  if (!root) return;
  // Page-local style additions, since docker.css is owned elsewhere. They live in <head> and so
  // survive render().
  (function () {
    if (document.getElementById("tt-set-xtra")) return;
    var st = document.createElement("style"); st.id = "tt-set-xtra";
    st.textContent =
      // Unraid's sidebar themes style every button again under .Theme--sidebar, a step heavier than
      // a class, with a hover that is !important, so the page's real buttons name the id.
      "#tt-settings button.tt-btn{border:none;background-color:var(--tt-surface-3);color:var(--tt-text)}" +
      "#tt-settings button.tt-btn:hover{background-color:var(--tt-rb-c,var(--tt-rbaccent,var(--tt-accent,#FCC419))) !important;color:var(--tt-rb-ct,var(--tt-rbaccent-text,var(--tt-accent-text,#161616)))}" +
      "#tt-settings .tt-set-xbtn{display:inline-flex;align-items:center;justify-content:center;height:var(--tt-md-h,30px);padding:var(--tt-md-btnpad,0 14px);font-size:var(--tt-md-fs);font-weight:600;border-radius:var(--tt-radius-pill);box-sizing:border-box;margin:12px 10px 0 0}" +
      // the flag picker's stripe swatches and its searchable dropdown
      "#tt-settings .tt-flag-sw{display:inline-block;width:22px;height:15px;border-radius:calc(var(--tt-radius-control) / 4);flex:0 0 auto;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}" +
      "#tt-settings .tt-flag-sw-lg{width:34px;height:22px}" +
      // the real flag image, at the same footprint as the stripe swatch
      "#tt-settings .tt-flag-img{display:inline-block;width:22px;height:15px;flex:0 0 auto;object-fit:cover;border-radius:calc(var(--tt-radius-control) / 4);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}" +
      "#tt-settings .tt-flag-img-lg{width:34px;height:22px}" +
      "#tt-settings .tt-set-swatches.tt-fill{display:flex;gap:6px;align-items:center;justify-content:flex-end}" +
      // Every swatch is the same 30px square in every card, and the reset after a palette is one
      // more square of that size. The hex field takes what the row has left, since the code needs
      // the room.
      "#tt-settings .tt-set-swatches.tt-fill .tt-set-sw{flex:none;width:30px;height:30px;box-sizing:border-box;border-radius:var(--tt-radius-pill)}" +
      // The colour rows end their line like any other control and wrap from the end on a narrow
      // page; the tone row's first swatch is the accent as a ring around the card's own ground.
      "#tt-settings .tt-hue-choice{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:9px;min-width:0}" +
      "#tt-settings .tt-hue-group{display:contents}" +
      "#tt-settings .tt-hue-follow{background:radial-gradient(closest-side,transparent 52%,var(--tt-accent,#FCC419) 56%)}" +
      "#tt-settings .tt-set-swatches.tt-fill .tt-set-ibtn{flex:none;width:30px;height:30px;box-sizing:border-box;margin:0;display:inline-flex;align-items:center;justify-content:center;background:var(--tt-surface-3);border-radius:var(--tt-radius-pill);cursor:pointer;color:var(--tt-text-chip);font-size:var(--tt-text-body);transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease),color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-set-swatches.tt-fill .tt-set-ibtn:hover{background:var(--tt-accent,#FCC419);color:var(--tt-accent-text, #161616)}" +
      "#tt-settings .tt-set-swatches.tt-fill .tt-set-hexin{flex:1 1 0;height:30px;min-width:0;box-sizing:border-box;padding:0 8px;align-self:center;font-size:var(--tt-text-meta);letter-spacing:0;margin:0}" +
      // the settings search and the reset-everything button
      "#tt-settings .tt-set-search{box-sizing:border-box;width:100%;max-width:420px;background:var(--tt-field-rest);color:var(--tt-text);border:none;outline:none;border-radius:var(--tt-radius-control);padding:9px 13px;font-size:var(--tt-text-subline);transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      // Unraid's default-base.css paints every placeholder in the theme's link colour, so a hint
      // reads as a link or as an already filled value. One rule per sheet covers every field; the
      // Docker half of the same guard lives in docker.css.
      "#tt-settings input::placeholder{color:var(--tt-field-placeholder,#c6c6c6);opacity:1}" +
      "#tt-settings .tt-set-search:focus{background:var(--tt-field-focus)}" +
      // The search is a field above the cards, a pill like every button in a card, and takes no
      // room while it is closed. Its magnifier closes it again.
      "#tt-settings .tt-set-searchbadge{display:flex;width:fit-content;align-items:center;margin:0 0 24px;background:var(--tt-field-rest);box-shadow:var(--tt-field-sink);border-radius:var(--tt-radius-pill);height:34px;overflow:hidden;transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-set-searchbadge:hover{background:var(--tt-field-hover)}" +
      "#tt-settings .tt-set-searchbadge:focus-within{background:var(--tt-field-focus)}" +
      "#tt-settings .tt-set-searchbadge:not(.tt-open){display:none}" +
      "#tt-settings .tt-set-searchbadge .tt-set-searchicon{flex:0 0 auto;width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;color:var(--tt-text);cursor:pointer}" +
      "#tt-settings .tt-set-searchbadge .tt-set-search{width:260px;max-width:260px;padding:0 12px 0 2px;background:transparent}" +
      // What a search shows when no setting matches, in the place the cards would take and dark
      // like them on every theme: Tokens.css counts it among the dark token islands. Its glyph
      // stands bare and, with the title, in the muted ink, as every empty state does.
      "#tt-settings .tt-set-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;max-width:420px;box-sizing:border-box;padding:18px;background:var(--tt-surface-2);border-radius:var(--tt-radius-card)}" +
      "#tt-settings .tt-set-empty-t{font-size:var(--tt-text-body);color:var(--tt-text-dim)}" +
      "#tt-settings .tt-set-empty-h{margin-top:2px;font-size:var(--tt-text-meta);color:var(--tt-text-dim)}" +
      // The country picker stands at the end of its row, wide enough for "Bosnien und Herzegowina".
      "#tt-settings .tt-flag-row .tt-flag-picker{position:relative;margin-left:auto;flex:0 1 300px;min-width:0}" +
      "#tt-settings .tt-flag-trigger{display:flex;align-items:center;gap:9px;background:var(--tt-field-rest);box-shadow:var(--tt-field-sink);border-radius:var(--tt-radius-control);padding:7px 12px;cursor:pointer;user-select:none;transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-flag-trigger:hover{background:var(--tt-field-hover)}" +
      "#tt-settings .tt-flag-name{font-size:var(--tt-text-subline);color:var(--tt-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      // The trigger reads as a button, with no caret, and openPanel pins the panel fixed.
      "#tt-settings .tt-flag-panel{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:9999;background:var(--tt-surface-window);color:var(--tt-text);border-radius:var(--tt-radius-card);box-shadow:var(--tt-elev-2);overflow:hidden}" +
      "#tt-settings .tt-flag-search{box-sizing:border-box;background:var(--tt-field-rest);box-shadow:var(--tt-field-sink);color:var(--tt-text);border:none;outline:none;border-radius:var(--tt-radius-control);padding:8px 10px;margin:8px;width:calc(100% - 16px);font-size:var(--tt-text-subline);transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-flag-search:hover{background:var(--tt-field-hover)}" +
      "#tt-settings .tt-flag-search:focus{background:var(--tt-field-focus)}" +
      "#tt-settings .tt-flag-list{max-height:260px;overflow-y:auto;padding:0 6px 6px}" +
      "#tt-settings .tt-flag-item{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:var(--tt-radius-control);cursor:pointer}" +
      "#tt-settings .tt-flag-item:hover,#tt-settings .tt-flag-item.tt-sel{background:var(--tt-hover)}" +   // the keyboard highlight too
      // The logo preview tile. Its coloured badge is this box, a real element with a radius and
      // overflow hidden, never an feFlood inside the filter: an feFlood fills the whole filter
      // region and ignores the radius, rendering a hard square where the live tab shows a rounded
      // tile. The real tabs split it the same way: the tile carries the badge, the child the pixels.
      "#tt-settings .tt-set-tile{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;overflow:hidden;flex:0 0 auto;transition:background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-set-tile>img{width:100%;height:100%;object-fit:contain;display:block;box-sizing:border-box}" +
      "#tt-settings .tt-set-tile>i{display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%;box-sizing:border-box}" +
      "#tt-settings .tt-set-tile-bg>img,#tt-settings .tt-set-tile-bg>i{padding:14%}" +
      // A per-area sub-heading inside one card is the title of a group, never a card inside a card.
      "#tt-settings .tt-set-sublbl{margin:12px 0 0;font-size:var(--tt-text-section);font-weight:600;letter-spacing:var(--tt-tracking-section);color:var(--tt-text)}" +
      "#tt-settings .tt-set-prev-empty{margin:6px 0 0;font-size:var(--tt-text-meta);color:var(--tt-text-dim)}" +
      // The release notes window is wide and sets its body as reading text. It hangs on <body>,
      // outside #tt-settings, so its rules carry the html prefix against Unraid's link colours.
      ".tt-dlg.tt-win-notes{width:min(760px,calc(100vw - 32px));max-height:calc(100vh - 48px)}" +
      "html .tt-win-notes .tt-notes{color:var(--tt-text);font-size:var(--tt-text-subline);line-height:1.55;overflow-wrap:anywhere}" +
      "html .tt-win-notes .tt-notes-h{margin:18px 0 6px;font-size:var(--tt-text-title);font-weight:700}" +
      "html .tt-win-notes .tt-notes>:first-child{margin-top:0}" +
      "html .tt-win-notes .tt-notes p{margin:0 0 10px}" +
      "html .tt-win-notes .tt-notes :is(ul,ol){margin:0 0 10px;padding-inline-start:20px}" +
      "html .tt-win-notes .tt-notes li{margin:5px 0}" +
      "html .tt-win-notes .tt-notes code{font-family:ui-monospace,'Cascadia Code',Consolas,monospace;font-size:var(--tt-text-meta);background:var(--tt-surface-3);border-radius:calc(var(--tt-radius-control) / 2);padding:1px 5px}" +
      "html .tt-win-notes .tt-notes pre{margin:0 0 10px;padding:10px 12px;background:var(--tt-surface-deep);border-radius:var(--tt-radius-control);overflow-x:auto}" +
      "html .tt-win-notes .tt-notes pre code{background:none;padding:0;white-space:pre}" +
      "html .tt-win-notes .tt-notes a,html .tt-win-notes .tt-notes a:visited{color:var(--tt-accent-ink);text-decoration:none;border-radius:calc(var(--tt-radius-control) / 2)}" +
      "html .tt-win-notes .tt-notes a:hover{background:var(--tt-rbaccent,var(--tt-accent));color:var(--tt-rbaccent-text,var(--tt-accent-text))}" +
      "html .tt-win-notes :is(.tt-notes, .tt-notes a):focus-visible{outline:none!important;box-shadow:0 0 0 var(--tt-focus-ring-width,2px) var(--tt-accent-ink,#FCC419)!important}" +
      "html .tt-win a.tt-win-btn,html .tt-win a.tt-win-btn:visited{color:var(--tt-text);text-decoration:none}" +
      "html .tt-win a.tt-win-btn:hover{color:var(--tt-rb-ct,var(--tt-rbaccent-text,var(--tt-accent-text,#161616)))}" +
      // A row or card that has nothing to act on stays out of the page and out of the search.
      "#tt-settings [hidden],#tt-settings .tt-set-off{display:none!important}" +
      "#tt-settings .tt-set-prose{text-align:start}" +
      // One font with the rest of Unraid: the page takes the theme's face, as every other page does.
      "#tt-settings{font-family:inherit}" +
      // The banner over the page, drawn alike on ShipLog's and FireSquire's settings pages: the logo,
      // the name and the claim on a card surface, and the logo again at the end as a faint silhouette
      // cut by the edge. It spans the tab column and the cards, its start inset on the tiles' edge.
      // The silhouette rests grey and takes the accent, or the first rainbow position from
      // paintSetTabs, while the pointer or the focus is on the banner.
      "#tt-settings .tt-hero{--tt-hero-sil:16%;position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;display:flex;align-items:center;gap:24px;max-width:1144px;height:136px;margin:4px 0 32px 4px;padding:0 32px;border-radius:var(--tt-radius-card);color:var(--tt-text);background:var(--tt-fm-card,var(--tt-surface-2))}" +
      // A faint colour over a white ground needs more of itself to show.
      "html:is(.Theme--white,.Theme--azure) #tt-settings .tt-hero{--tt-hero-sil:30%}" +
      "#tt-settings .tt-hero-mark{position:absolute;z-index:-1;inset-inline-end:-44px;top:50%;translate:0 -50%;width:264px;height:264px;pointer-events:none;background-color:color-mix(in srgb,var(--tt-text-dim) var(--tt-hero-sil),transparent);-webkit-mask:url(/plugins/towertorch/images/towertorch.png) center/contain no-repeat;mask:url(/plugins/towertorch/images/towertorch.png) center/contain no-repeat;transition:background-color var(--tt-motion-control-dur,0s)}" +
      "#tt-settings .tt-hero:is(:hover,:focus-within) .tt-hero-mark{background-color:color-mix(in srgb,var(--tt-hero-tint,var(--tt-accent)) var(--tt-hero-sil),transparent)}" +
      "#tt-settings .tt-hero-logo{flex:none;display:block;width:88px;height:88px;object-fit:contain}" +
      // The text stops short of the silhouette.
      "#tt-settings .tt-hero-text{min-width:0;max-width:calc(100% - 332px)}" +
      "#tt-settings .tt-hero-name{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:inherit;font-size:32px;font-weight:700;line-height:1.15;letter-spacing:normal;text-transform:none;color:inherit}" +
      "#tt-settings .tt-hero-claim{margin:4px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--tt-text-title);line-height:1.45;text-align:start;color:var(--tt-text-dim)}" +
      "#tt-settings .tt-set-cname .tt-info{margin-left:6px;vertical-align:-2px}" +
      // A selector sits at the end of its row in a groove, its segments one width, and only the chosen one is a badge.
      "#tt-settings .tt-seg.tt-set-mode{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;flex:none;box-sizing:border-box;background:var(--tt-surface-base,#161616)}" +
      "#tt-settings .tt-set-mode .tt-seg-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;padding:7px 12px;font-size:var(--tt-text-subline)}" +
      "#tt-settings .tt-seg-ico{flex:none;width:14px;height:14px}" +
      // a value of its own beside a selector, a short field with its unit after it
      "#tt-settings .tt-set-numwrap{display:inline-flex;align-items:center;gap:6px;color:var(--tt-text-dim,#8a8a8a);font-size:var(--tt-text-subline)}" +
      "#tt-settings .tt-set-numwrap .tt-set-num{flex:none;width:56px;min-width:0;margin:0;text-align:center}" +
      "#tt-settings .tt-set-row.tt-set-ownrow{flex-wrap:wrap;row-gap:8px}" +
      // The note on the Notifications card while TollRoll sends the alerts, quiet beside the rows.
      "#tt-settings .tt-set-hubnote{display:flex;align-items:flex-start;gap:8px;margin:4px 0 10px;padding:9px 12px;border-radius:var(--tt-radius-control);background:color-mix(in srgb,var(--tt-text-dim) 14%,transparent);color:var(--tt-text-hint);font-size:var(--tt-text-subline);line-height:1.45;text-align:start}" +
      "#tt-settings .tt-set-hubnote[hidden]{display:none}" +
      "#tt-settings .tt-set-hubnote-g{flex:none;display:flex;padding-top:2px}" +
      "#tt-settings .tt-set-ownline{flex:0 0 100%;justify-content:flex-end}" +
      // a view sketch right under the selector it belongs to, in a well of its own
      "#tt-settings .tt-set-viewprev{display:flex;flex-direction:column;align-items:flex-end;gap:8px;margin-top:12px}" +
      "#tt-settings .tt-set-viewprev > .tt-set-lbl{margin:0}" +
      "#tt-settings .tt-set-vp{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 12px 8px;border-radius:var(--tt-radius-control);background:var(--tt-surface-base,#161616);color:var(--tt-text-dim,#8a8a8a);transition:color var(--tt-motion-control-dur) var(--tt-motion-ease),background-color var(--tt-motion-control-dur) var(--tt-motion-ease)}" +
      "#tt-settings .tt-set-vp svg{display:block;width:108px;height:65px}" +
      "#tt-settings .tt-set-vp-lbl{font-size:var(--tt-text-meta);line-height:1.2}" +
      "#tt-settings .tt-set-vp-on{background:var(--tt-surface-3,#2e2e2e);color:var(--tt-rb-c,var(--tt-accent,#FCC419))}" +
      "#tt-settings .tt-set-vp-on .tt-set-vp-lbl{color:var(--tt-text,#e6e6e6)}" +
      // A row whose switch above it is off rests dimmed and out of the tab order;
      // a press on it is refused (refuse() below), and its (i) still explains it. A disabled
      // field takes no click at all, so its wrapper receives the press. Dimmed means the disabled
      // ink and wash, and half the fill on a switch, never opacity, so the (i) keeps its full ink.
      "#tt-settings .tt-set-lbl.tt-set-disabled,#tt-settings .tt-set-disabled > span:first-child:not(.tt-set-lblwrap),#tt-settings .tt-set-disabled :is(.tt-set-lblwrap > span:first-child, .tt-set-numwrap){color:var(--tt-disabled-ink)}" +
      "#tt-settings .tt-set-disabled .tt-seg .tt-seg-btn:not(.tt-seg-on){color:var(--tt-disabled-ink)}" +
      "#tt-settings .tt-set-disabled .tt-seg .tt-seg-btn.tt-seg-on,#tt-settings .tt-set-mode .tt-seg-btn.tt-seg-on[aria-disabled=true]{background:var(--tt-disabled-wash);color:var(--tt-disabled-ink);box-shadow:none}" +
      "#tt-settings .tt-set-disabled .tt-set-num:disabled{background:var(--tt-disabled-wash);color:var(--tt-disabled-ink);box-shadow:none}" +
      "#tt-settings :is(.tt-set-disabled, .tt-set-refused) .tt-set-toggle{background:color-mix(in srgb,var(--tt-toggle-track-off) 50%,transparent)}" +
      "#tt-settings :is(.tt-set-disabled, .tt-set-refused) .tt-set-toggle-on{background:color-mix(in srgb,var(--tt-rb-c,var(--tt-rbaccent,var(--tt-accent))) 50%,transparent)}" +
      "#tt-settings .tt-set-disabled :is(.tt-seg, .tt-seg-btn, .tt-set-toggle, .tt-set-numwrap){cursor:not-allowed}" +
      // A refused switch dims its track and keeps its row, and the reason line shows only where
      // no pointer can hover the bubble.
      "#tt-settings .tt-set-refused{flex-wrap:wrap}" +
      "#tt-settings .tt-set-refused .tt-set-toggle{cursor:not-allowed}" +
      "#tt-settings .tt-set-why{display:none;flex:1 1 100%;font-size:var(--tt-text-meta);color:var(--tt-text-dim)}" +
      "@media (hover:none){#tt-settings .tt-set-refused .tt-set-why{display:block}}" +
      "#tt-settings .tt-set-disabled input{pointer-events:none}" +
      "#tt-settings .tt-set-mode .tt-seg-btn:not(.tt-seg-on){background:transparent;color:var(--tt-text-chip,#cfcfcf)}" +
      "#tt-settings .tt-set-mode .tt-seg-btn:not(.tt-seg-on):not([aria-disabled=true]):hover{background:var(--tt-hover);color:var(--tt-text,#e6e6e6)}" +
      "#tt-settings .tt-set-disabled .tt-set-mode .tt-seg-btn:not(.tt-seg-on):hover{background:transparent;color:var(--tt-disabled-ink)}" +
      "#tt-settings .tt-set-mode .tt-seg-btn[aria-disabled=true]{color:var(--tt-disabled-ink);cursor:not-allowed}" +
      "#tt-settings .tt-set-locked .tt-set-lockby{cursor:not-allowed}" +
      // An area's colour line and a row that names who decides its value.
      "#tt-settings .tt-set-colend{display:inline-flex;align-items:center;gap:12px;flex:none}" +
      "#tt-settings .tt-set-colend .tt-set-xbtn{margin:0}" +
      "#tt-settings :is(.tt-set-colstate,.tt-set-lockby){display:inline-flex;align-items:center;gap:7px;color:var(--tt-text-dim,#8a8a8a);font-size:var(--tt-text-subline)}" +
      "#tt-settings .tt-set-colstate .tt-set-excdot{width:10px;height:10px}" +
      // The README buttons on the Info tab (GlimStone, "The App tab"). The cards stay dark on every
      // theme, so the marks rest in their dark-theme colours.
      "#tt-settings .tt-rbtn-rows{display:flex;flex-wrap:wrap;gap:13px;margin-top:12px}" +
      "#tt-settings .tt-rbtn-rows.tt-set-give{margin-top:calc(var(--tt-text-body) * 1.5)}" +
      "#tt-settings .tt-rbtn-unit{position:relative;display:inline-flex;border-radius:var(--tt-radius-pill);overflow:hidden;isolation:isolate;--tt-brand-coffee:#ffdd00;--tt-brand-paypal:#4fb5f0;--tt-brand-bitcoin:#f7931a;--tt-brand-github:#ffffff;--tt-brand-discord:#949cf7}" +
      "#tt-settings .tt-rbtn{position:relative;display:block;flex:none;box-sizing:border-box;width:160px;height:46.6px;padding:0;background:var(--tt-surface-3,#2e2e2e);color:var(--tt-text,#e6e6e6);text-decoration:none;cursor:pointer}" +
      "#tt-settings .tt-rbtn:hover{text-decoration:none}" +
      // The unit clips at its edge, so the focus halo goes inside the button.
      "#tt-settings .tt-rbtn:focus-visible{outline:none!important;filter:none!important;box-shadow:inset 0 0 0 var(--tt-focus-ring-width,2px) var(--tt-accent-ink,#FCC419)!important}" +
      "#tt-settings .tt-rbtn-mark{position:absolute;top:50%;left:14px;width:32px;height:25px;translate:0 -50%;display:flex}" +
      "#tt-settings :is(.tt-rbtn-mark,.tt-rbtn-art) svg{display:block;width:100%;height:100%}" +
      "#tt-settings .tt-rbtn-art{position:absolute;inset:0}" +
      "#tt-settings .tt-rbtn-text{position:absolute;top:0;bottom:0;left:53px;right:10px;display:flex;flex-direction:column;justify-content:center;line-height:1.15}" +
      "#tt-settings :is(.tt-rbtn-name,.tt-rbtn-sub){max-width:100%;overflow:hidden;white-space:nowrap}" +
      "#tt-settings .tt-rbtn-name{font-size:var(--tt-text-body);font-weight:700;transition:translate var(--tt-motion-control-dur,0s)}" +
      "#tt-settings .tt-rbtn-name:not(:only-child){translate:0 7px}" +
      "#tt-settings .tt-rbtn-sub{font-size:var(--tt-text-meta);opacity:0;translate:0 4px;transition:opacity var(--tt-motion-control-dur,0s),translate var(--tt-motion-control-dur,0s)}" +
      "#tt-settings .tt-rbtn-unit:is(:hover,:focus-within) .tt-rbtn-name{translate:0 0}" +
      "#tt-settings .tt-rbtn-unit:is(:hover,:focus-within) .tt-rbtn-sub{opacity:.9;translate:0 0}" +
      "#tt-settings .tt-paypal-mark{color:var(--tt-brand-paypal)}" +
      "#tt-settings .tt-bitcoin-mark{color:var(--tt-brand-bitcoin)}" +
      "#tt-settings .tt-github-mark{color:var(--tt-brand-github)}" +
      "#tt-settings .tt-discord-mark{color:var(--tt-brand-discord)}" +
      "#tt-settings .tt-house-mark{color:var(--tt-rb-c,var(--tt-rbaccent,var(--tt-accent,#FCC419)))}" +
      "#tt-settings .tt-tile-github{--tt-tile:#181717;--tt-tile-ink:#fff}" +
      "#tt-settings .tt-tile-discord{--tt-tile:#5865f2;--tt-tile-ink:#fff}" +
      "#tt-settings .tt-tile-paypal{--tt-tile:#003087;--tt-tile-ink:#fff}" +
      "#tt-settings .tt-tile-bitcoin{--tt-tile:#f7931a;--tt-tile-ink:#161616}" +
      "#tt-settings .tt-tile-coffee{--tt-tile:#ffdd00;--tt-tile-ink:#0d0c22}" +
      // The button that reaches TowerTorch's author follows the colour engine.
      "#tt-settings .tt-tile-house{--tt-tile:var(--tt-rb-c,var(--tt-rbaccent,var(--tt-accent,#FCC419)));--tt-tile-ink:var(--tt-rb-ct,var(--tt-rbaccent-text,var(--tt-accent-text,#161616)))}" +
      "@media (hover:hover){" +
        "#tt-settings .tt-rbtn-unit:hover .tt-rbtn{background:var(--tt-tile);color:var(--tt-tile-ink);--tt-mark-ink:var(--tt-tile-ink)}" +
        "#tt-settings .tt-rbtn-unit:hover .tt-rbtn-mark{color:var(--tt-tile-ink)}" +
      "}" +
      "#tt-settings .tt-rbtn-sheen{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none}" +
      "#tt-settings .tt-rbtn-sheen::after{content:'';position:absolute;top:-12px;bottom:-12px;left:-64px;width:33px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.28) 45%,rgba(255,255,255,.28) 55%,transparent);transform:skewX(-16deg)}" +
      "@keyframes tt-rbtn-sheen{to{left:calc(100% + 32px)}}" +
      "@media (hover:hover) and (prefers-reduced-motion:no-preference){html:not([data-tt-motion=\"off\"]) #tt-settings .tt-rbtn-unit:hover .tt-rbtn-sheen::after{animation:tt-rbtn-sheen .7s linear}}" +
      // Where a row is too narrow for its name and its control, the control moves under the name
      // and keeps the row's end (GlimStone, "Narrow windows"). A group of buttons still wider than
      // the card breaks into rows, while a selector keeps to one row and fitStrip() gives way inside it.
      "@media (max-width:1023px){" +
        "#tt-settings .tt-hero{gap:16px;height:104px;padding:0 20px}" +
        "#tt-settings .tt-hero-mark{inset-inline-end:-36px;width:208px;height:208px}" +
        "#tt-settings .tt-hero-logo{width:64px;height:64px}" +
        "#tt-settings .tt-hero-text{max-width:calc(100% - 260px)}" +
        "#tt-settings .tt-hero-name{font-size:26px}" +
        "#tt-settings .tt-set-row.tt-set-inline{flex-wrap:wrap;row-gap:8px}" +
        "#tt-settings .tt-set-row.tt-set-inline > :last-child{margin-left:auto;max-width:100%}" +
        "#tt-settings .tt-set-colend{flex-wrap:wrap;justify-content:flex-end;row-gap:8px;min-width:0}" +
        "#tt-settings .tt-seg.tt-set-mode{display:flex;flex-wrap:nowrap;justify-content:flex-end;max-width:100%;border-radius:var(--tt-radius-control)}" +
        "#tt-settings .tt-set-mode .tt-seg-btn{flex:1 1 auto;min-width:0}" +
        "#tt-settings .tt-set-fieldrow{flex-wrap:wrap;row-gap:8px}" +
        "#tt-settings .tt-set-fieldrow > .tt-set-pickrow{flex:1 1 100%}" +
        "#tt-settings .tt-set-swatches.tt-fill{flex-wrap:wrap}" +
        "#tt-settings .tt-set-swatches.tt-fill .tt-set-hexin{min-width:90px}" +
      "}" +
      "@media (max-width:599px){#tt-settings .tt-hero-text{max-width:none}}" +
      // A selector keeps to one row at every width (GlimStone, "The one horizontal selector").
      // Where its labels do not fit, every segment that has a glyph shows it alone, and a strip
      // without glyphs cuts its labels short. Either way the whole label stays the segment's
      // accessible name and its bubble.
      "#tt-settings .tt-set-mode.tt-seg-glyphs .tt-seg-btn > span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}" +
      "#tt-settings .tt-set-mode.tt-seg-cut .tt-seg-btn > span{min-width:0;overflow:hidden;text-overflow:ellipsis}";
    document.head.appendChild(st);
  })();
  var LANG = (document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();
  var de = LANG === "de";
  function T(d, e) { return de ? d : e; }
  var TT_VER = "@@TTVER@@"; if (TT_VER.indexOf("@@") === 0) TT_VER = "dev";
  // the GlimStone version this UI is built against, bumped by hand whenever its files are recopied
  var GLS_VER = "5.5.3";
  var REPO = "https://github.com/junkerderprovinz/towertorch";
  var DISCORD = "https://discord.gg/avtvQmvwED";
  var GLS_REPO = "https://github.com/junkerderprovinz/glimstone";
  var LATEST_API = "https://api.github.com/repos/junkerderprovinz/towertorch/releases/latest";
  var RELEASES_API = "https://api.github.com/repos/junkerderprovinz/towertorch/releases";
  var UPDATE_API = "/plugins/towertorch/server/update.php";
  // The Version and Components cards' words: GlimStone's componentText versionCard and
  // componentsCard in the two languages this page speaks, and the engine's (i) beside them.
  var CARD_TEXT = de ? {
    title: "Version", hint: "Die Version von {app}, der Stand der Updates und was diese Version gebracht hat.",
    whatsNew: "Neuigkeiten", check: "Nach Updates suchen", checking: "Prüfe …", unchecked: "Noch nicht geprüft", current: "Aktuell", checked: "Zuletzt geprüft {when}",
    available: "Update auf {version} verfügbar", failed: "Prüfung fehlgeschlagen", plugins: "Im Plugins-Tab aktualisieren",
    unreleased: "{version}, kein veröffentlichter Stand",
    components: "Komponenten", componentsHint: "Alles, woraus {app} besteht oder was es mitbringt, mit seiner Version.", design: "Das Design-System, aus dem die Oberfläche gebaut ist.",
    engineHint: "Der Dienst, der auf dem Server läuft: Er startet die Container nach dem Startplan, misst ihre Last und setzt ihre Limits.",
    kit: {
      Yggdrasil: "Das Netz, das Geräte über dein eigenes Relay direkt verbindet.",
      age: "Die Verschlüsselung, die Aufrufe mit post-quanten-sicheren Schlüsseln für das Gerät versiegelt, für das sie bestimmt sind."
    }
  } : {
    title: "Version", hint: "The version of {app}, where its updates stand and what this version brought.",
    whatsNew: "What's new", check: "Check for updates", checking: "Checking …", unchecked: "Not checked yet", current: "Up to date", checked: "Last checked {when}",
    available: "Update to {version} available", failed: "Check failed", plugins: "Update in the Plugins tab",
    unreleased: "{version}, not a released build",
    components: "Components", componentsHint: "Everything {app} is made of or brings along, with its version.", design: "The design system the screens are built from.",
    engineHint: "The service that runs on the server: it starts the containers by their start plan, measures their load and sets their limits.",
    kit: {
      Yggdrasil: "The network that connects devices directly through your own relay.",
      age: "The encryption that seals calls for the device they are meant for, with post-quantum keys."
    }
  };

  // The colour rows' words: GlimStone's componentText hueChoice, toneChoice and tone in the two
  // languages this page speaks, the preset names in PRESETS' order, and the strength's (i), for
  // which GlimStone has no words of its own.
  var HUE_TEXT = de ? {
    own: "Eigene Farbe", ownHint: "Misch dir eine eigene Farbe", follow: "Wie der Akzent",
    names: ["Sonnenblume", "Blau", "Grün", "Rot", "Lila", "Orange", "Petrol", "Magenta"],
    tone: "Grundton", strength: "Stärke", neutral: "Neutral", soft: "Leise", strong: "Kräftig",
    strengthHint: "Neutral: graue Flächen. Leise: ein Hauch des Grundtons. Kräftig: dreimal so viel, die Schrift bleibt genauso gut lesbar.",
    toneHint: "Der Grundton gibt allen Flächen einen Hauch Farbe. Er folgt dem Akzent, bis du eine eigene Farbe wählst, und die Stärke bestimmt, wie viel davon zu sehen ist."
  } : {
    own: "Own colour", ownHint: "Mix a colour of your own", follow: "Like the accent",
    names: ["Sunflower", "Blue", "Green", "Red", "Purple", "Orange", "Teal", "Magenta"],
    tone: "Ground tone", strength: "Strength", neutral: "Neutral", soft: "Soft", strong: "Strong",
    strengthHint: "Neutral: grey surfaces. Soft: a touch of the ground tone. Strong: three times as much, and the text stays just as easy to read.",
    toneHint: "The ground tone gives every surface a touch of colour. It follows the accent until you pick a colour of its own, and the strength sets how much of it shows."
  };

  var COLS = [
    { key: "update", label: T("Update-Status", "Update status"), help: T("Ob für das Image ein Update bereitsteht.", "Whether an update is waiting for the image.") },
    { key: "force", label: T("Update erzwingen", "Force update"), help: T("Ein Knopf, der das Image neu lädt, auch ohne gemeldetes Update.", "A button that pulls the image again, even when no update is reported.") },
    { key: "version", label: T("Image-Tag (latest)", "Image tag (latest)"), help: T("Der Tag des Images, etwa latest oder 1.4.", "The image tag, such as latest or 1.4.") },
    { key: "net", label: T("Netzwerk", "Network"), help: T("Das Netzwerk, in dem der Container läuft.", "The network the container runs in.") },
    { key: "ip", label: T("Container-IP", "Container IP"), help: T("Die IP-Adresse des Containers in seinem Netzwerk.", "The container's IP address in its network.") },
    { key: "lan", label: T("LAN-IP", "LAN IP"), help: T("Die Adresse, unter der der Container im LAN erreichbar ist.", "The address the container can be reached at on the LAN.") },
    { key: "port", label: T("Ports", "Ports"), help: T("Die Ports, die der Container nach außen öffnet.", "The ports the container publishes.") },
    { key: "res", label: T("CPU / RAM", "CPU / RAM"), help: T("Wie viel Prozessor und Arbeitsspeicher der Container gerade braucht.", "How much processor and memory the container uses right now.") },
    { key: "id", label: T("Container-ID", "Container ID"), help: T("Die kurze ID des Containers.", "The container's short ID.") },
    { key: "von", label: T("Von / Quelle", "From / source"), help: T("Woher das Image stammt, mit einem Link zu seiner Seite.", "Where the image comes from, with a link to its page.") },
    { key: "vol", label: T("Volumes", "Volumes"), help: T("Die Ordner, die in den Container eingebunden sind.", "The folders mapped into the container.") },
    { key: "plan", label: T("Startplan", "Start plan"), help: T("Wo der Container im Startplan steht.", "Where the container stands in the start plan.") },
    { key: "restart", label: T("Restart-Policy", "Restart policy"), help: T("Wann Docker den Container von selbst neu startet.", "When Docker restarts the container on its own.") },
  ];
  // One glyph per settings tab on currentColor, each with the viewBox glyphs.json crops to its ink so
  // every tab's glyph reads the same size, its filled drawing and its line drawing, as tt-theme.js
  // keeps them.
  var TAB_GLYPHS = {
    general: ["0.1 0.106 13.797 13.797", '<path fill-rule="evenodd" d="M0.597 1.73 L0.47 1.783 L0.305 1.905 L0.218 2.011 L0.153 2.132 L0.103 2.331 L0.103 2.469 L0.13 2.603 L0.218 2.789 L0.305 2.895 L0.411 2.982 L0.532 3.047 L0.663 3.087 L0.8 3.1 L1.491 3.1 L1.418 2.713 L1.401 2.361 L1.418 2.087 L1.491 1.7 L0.8 1.7ZM13.468 3.047 L13.589 2.982 L13.695 2.895 L13.817 2.73 L13.887 2.537 L13.897 2.331 L13.847 2.132 L13.782 2.011 L13.695 1.905 L13.53 1.783 L13.337 1.713 L13.2 1.7 L6.909 1.7 L6.982 2.087 L6.999 2.361 L6.982 2.713 L6.909 3.1 L13.2 3.1 L13.337 3.087ZM6.114 1.819 L5.964 1.457 L5.746 1.131 L5.469 0.854 L5.143 0.636 L4.781 0.486 L4.396 0.41 L4.004 0.41 L3.619 0.486 L3.257 0.636 L2.931 0.854 L2.654 1.131 L2.436 1.457 L2.286 1.819 L2.21 2.204 L2.21 2.596 L2.286 2.981 L2.436 3.343 L2.654 3.669 L2.931 3.946 L3.257 4.164 L3.619 4.314 L4.004 4.39 L4.396 4.39 L4.781 4.314 L5.143 4.164 L5.469 3.946 L5.746 3.669 L5.964 3.343 L6.114 2.981 L6.19 2.596 L6.19 2.204ZM0.597 6.33 L0.411 6.418 L0.259 6.556 L0.153 6.732 L0.113 6.863 L0.1 7 L0.113 7.137 L0.153 7.268 L0.259 7.444 L0.356 7.541 L0.47 7.617 L0.663 7.687 L0.8 7.7 L7.091 7.7 L7.018 7.313 L7.001 6.961 L7.018 6.687 L7.091 6.3 L0.8 6.3ZM11.714 6.419 L11.564 6.057 L11.346 5.731 L11.069 5.454 L10.743 5.236 L10.381 5.086 L9.996 5.01 L9.604 5.01 L9.219 5.086 L8.857 5.236 L8.531 5.454 L8.254 5.731 L8.036 6.057 L7.886 6.419 L7.81 6.804 L7.81 7.196 L7.886 7.581 L8.036 7.943 L8.254 8.269 L8.531 8.546 L8.857 8.764 L9.219 8.914 L9.604 8.99 L9.996 8.99 L10.381 8.914 L10.743 8.764 L11.069 8.546 L11.346 8.269 L11.564 7.943 L11.714 7.581 L11.79 7.196 L11.79 6.804ZM13.468 7.647 L13.589 7.582 L13.695 7.495 L13.817 7.33 L13.87 7.203 L13.897 7.069 L13.887 6.863 L13.847 6.732 L13.782 6.611 L13.695 6.505 L13.589 6.418 L13.468 6.353 L13.337 6.313 L13.2 6.3 L12.509 6.3 L12.582 6.687 L12.599 6.961 L12.582 7.313 L12.509 7.7 L13.269 7.697ZM0.597 10.93 L0.411 11.018 L0.259 11.156 L0.153 11.332 L0.103 11.531 L0.113 11.737 L0.183 11.93 L0.305 12.095 L0.47 12.217 L0.663 12.287 L0.8 12.3 L3.091 12.3 L3.018 11.913 L3.001 11.639 L3.018 11.287 L3.091 10.9 L0.8 10.9ZM7.648 10.835 L7.463 10.489 L7.214 10.186 L6.911 9.937 L6.565 9.752 L6.19 9.638 L5.8 9.6 L5.41 9.638 L5.035 9.752 L4.689 9.937 L4.386 10.186 L4.137 10.489 L3.952 10.835 L3.838 11.21 L3.8 11.6 L3.838 11.99 L3.952 12.365 L4.137 12.711 L4.386 13.014 L4.689 13.263 L5.035 13.448 L5.41 13.562 L5.8 13.6 L6.19 13.562 L6.565 13.448 L6.911 13.263 L7.214 13.014 L7.463 12.711 L7.648 12.365 L7.762 11.99 L7.8 11.6 L7.762 11.21ZM13.53 12.217 L13.695 12.095 L13.817 11.93 L13.887 11.737 L13.897 11.531 L13.847 11.332 L13.741 11.156 L13.589 11.018 L13.403 10.93 L13.2 10.9 L8.509 10.9 L8.582 11.287 L8.599 11.561 L8.582 11.913 L8.509 12.3 L13.2 12.3 L13.337 12.287Z" />', '<path d="M10 5H3" /><path d="M12 19H3" /><path d="M14 3v4" /><path d="M16 17v4" /><path d="M21 12h-9" /><path d="M21 19h-5" /><path d="M21 5h-7" /><path d="M8 10v4" /><path d="M8 12H3" />'],   // IconTabGeneral
    fortress: ["0 -0.018 14 14", '<path fill-rule="evenodd" d="M14 4.809 L14 1.504 L13.957 1.142 L13.834 0.812 L13.711 0.615 L13.561 0.44 L13.386 0.29 L13.189 0.167 L12.86 0.043 L12.499 0 L1.396 0.004 L1.157 0.039 L0.932 0.111 L0.724 0.216 L0.536 0.351 L0.371 0.512 L0.233 0.697 L0.124 0.903 L0.047 1.125 L0 1.486 L0.001 5.032 L0.018 5.517 L0.075 6.116 L0.217 6.938 L0.429 7.737 L0.708 8.509 L1.053 9.25 L1.277 9.658 L1.521 10.054 L1.784 10.437 L2.066 10.807 L2.366 11.163 L2.683 11.503 L3.017 11.828 L3.368 12.137 L3.735 12.429 L4.117 12.702 L4.513 12.958 L4.924 13.194 L5.349 13.41 L5.787 13.605 L6.238 13.779 L6.7 13.929 L6.933 13.964 L7.168 13.954 L7.284 13.933 L7.63 13.825 L8.085 13.657 L8.527 13.468 L8.955 13.258 L9.37 13.027 L10.062 12.578 L10.708 12.073 L11.305 11.515 L11.623 11.175 L11.923 10.82 L12.405 10.165 L12.83 9.47 L13.193 8.739 L13.492 7.977 L13.725 7.186 L13.889 6.37 L13.972 5.655ZM3.428 7.272 L3.262 7.048 L3.191 6.876 L3.15 6.6 L3.168 6.415 L3.262 6.152 L3.366 5.997 L3.497 5.866 L3.736 5.722 L4.007 5.655 L4.193 5.655 L4.464 5.722 L4.628 5.81 L4.772 5.928 L6.174 7.331 L9.303 3.954 L9.443 3.831 L9.603 3.737 L9.779 3.676 L9.964 3.651 L10.241 3.681 L10.416 3.746 L10.646 3.903 L10.769 4.043 L10.863 4.203 L10.941 4.471 L10.938 4.75 L10.891 4.93 L10.757 5.174 L6.897 9.346 L6.754 9.472 L6.588 9.567 L6.313 9.643 L6.123 9.647 L5.935 9.612 L5.676 9.492 L5.528 9.372Z" />', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" />'],
    header: ["0.046 0.047 13.908 13.908", '<g><path fill="currentColor" fill-rule="evenodd" d="M1.546 12.25V3.314h10.908v8.934a0.204 0.204 0 0 1 -0.205 0.205H1.751a0.204 0.204 0 0 1 -0.205 -0.205Zm-1.5 -10.5C0.046 0.81 0.81 0.047 1.751 0.047h10.498c0.942 0 1.705 0.763 1.705 1.705V12.25c0 0.942 -0.763 1.705 -1.705 1.705H1.751A1.704 1.704 0 0 1 0.046 12.25V1.751Z" clip-rule="evenodd" stroke-width="1"></path></g>', '<rect x="2" y="4" width="20" height="16" rx="2" /><path d="M10 4v4" /><path d="M2 8h20" /><path d="M6 4v4" />'],   // IconBrowser
    main: ["0.056 0.112 13.888 13.888", '<g><path fill="currentColor" fill-rule="evenodd" d="M0.551514 2.27783c0 -0.15488 0.07702 -0.36799 0.357204 -0.62937 0.281142 -0.26227 0.721972 -0.52723 1.318962 -0.762786C3.41794 0.416028 5.10495 0.111832 6.99996 0.111832S10.582 0.416028 11.7722 0.885674c0.597 0.235556 1.0379 0.500516 1.319 0.762786 0.2802 0.26138 0.3572 0.47449 0.3572 0.62937 0 0.15487 -0.077 0.36799 -0.3572 0.62936 -0.2811 0.26227 -0.722 0.52723 -1.319 0.76279 -1.1902 0.46965 -2.87723 0.77384 -4.77224 0.77384s-3.58202 -0.30419 -4.77228 -0.77384c-0.59699 -0.23556 -1.03782 -0.50052 -1.318962 -0.76279 -0.280184 -0.26137 -0.357204 -0.47449 -0.357204 -0.62936ZM13.5121 4.16708c-0.3673 0.25522 -0.8026 0.47686 -1.2811 0.66566 -1.3698 0.54049 -3.21949 0.86108 -5.23104 0.86108s-3.86126 -0.32059 -5.23108 -0.86108c-0.47845 -0.18879 -0.913723 -0.41041 -1.280965 -0.66562v3.17781c0.055969 0.0849 0.135466 0.17801 0.246193 0.27869 0.289992 0.26368 0.744472 0.52986 1.359042 0.76629 1.22499 0.47125 2.95961 0.77608 4.90685 0.77608 1.94723 0 3.6819 -0.30483 4.9068 -0.77608 0.6146 -0.23643 1.0691 -0.50261 1.3591 -0.76629 0.1107 -0.10067 0.1902 -0.19378 0.2462 -0.27868V4.16708ZM0.487915 11.209V8.99273c0.341164 0.21282 0.732125 0.4006 1.156435 0.56383C3.04569 10.0957 4.93936 10.416 7 10.416c2.06063 0 3.9543 -0.3203 5.3556 -0.85944 0.4243 -0.16323 0.8153 -0.351 1.1565 -0.56383V11.209c0 1.5406 -2.9154 2.791 -6.51211 2.791 -3.59667 0 -6.512075 -1.2504 -6.512075 -2.791Z" clip-rule="evenodd" stroke-width="1"></path></g>', '<ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5V19A9 3 0 0 0 21 19V5" /><path d="M3 12A9 3 0 0 0 21 12" />'],   // IconDatabase
    shares: ["0 0 14 14", '<g><path fill="currentColor" d="M6.12675 0.805269c-0.2708 -0.205804 -0.60343 -0.313418 -0.9433 -0.305333H1.5c-0.39782 0 -0.779356 0.158035 -1.06066 0.43934C0.158035 1.22058 0 1.60211 0 1.99994v9.99996c0 0.3979 0.158035 0.7794 0.43934 1.0607 0.281304 0.2813 0.66283 0.4393 1.06066 0.4393h11c0.3978 0 0.7794 -0.158 1.0607 -0.4393S14 12.3978 14 11.9999V3.99994c0 -0.39783 -0.158 -0.77936 -0.4393 -1.06066 -0.2813 -0.28131 -0.6629 -0.43934 -1.0607 -0.43934H6.89039l-0.21495 -0.85979c-0.08224 -0.33249 -0.27599 -0.62762 -0.54869 -0.834881Z" stroke-width="1"></path></g>', '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />'],   // IconFolder
    docker: ["0 0 24 24", '<path d="M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z" />', '<path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z" /><path d="M10 21.9V14L2.1 9.1" /><path d="m10 14 11.9-6.9" /><path d="M14 19.8v-8.1" /><path d="M18 17.5V9.4" />'],   // IconContainers
    plugins: ["0.25 0.25 13.5 13.5", '<g><path fill="currentColor" fill-rule="evenodd" d="M7.01916 0.25c-0.16092 0 -0.32002 0.034013 -0.46688 0.099809 -0.14165 0.063467 -0.26883 0.155124 -0.37379 0.269316L5.04523 1.74619c-0.1201 -0.24641 -0.28227 -0.47269 -0.48153 -0.66779C4.10172 0.617519 3.47577 0.358645 2.82313 0.358645c-0.65362 0 -1.28048 0.25965 -1.74266 0.721825 -0.462175 0.46218 -0.721825 1.08904 -0.721825 1.74266 0 0.65264 0.258874 1.27859 0.719755 1.74057 0.1927 0.19681 0.41581 0.35743 0.6587 0.47708L0.621448 6.13804c-0.115273 0.10537 -0.207743 0.23331 -0.271639 0.37592C0.284013 6.66082 0.25 6.81992 0.25 6.98084s0.034013 0.32002 0.099809 0.46688c0.063572 0.14189 0.155429 0.26925 0.269887 0.37431L2.08637 9.28871c0.11441 0.11441 0.2771 0.16638 0.43664 0.1395 0.15955 -0.02689 0.29622 -0.12931 0.36681 -0.27489 0.07392 -0.15244 0.17174 -0.29206 0.28976 -0.41359 0.27608 -0.27707 0.65075 -0.43344 1.04195 -0.43478 0.392 -0.00134 0.76848 0.15309 1.04661 0.42933 0.27813 0.27623 0.43514 0.65165 0.43649 1.04364 0.00133 0.39058 -0.15201 0.76588 -0.42643 1.04368 -0.12124 0.1175 -0.26044 0.2149 -0.41236 0.2886 -0.144 0.0698 -0.24588 0.2043 -0.27404 0.3619 -0.02816 0.1575 0.0208 0.319 0.1317 0.4344l1.41232 1.4696c0.10579 0.1164 0.23453 0.2097 0.37814 0.2741 0.14686 0.0658 0.30596 0.0998 0.46688 0.0998s0.32002 -0.034 0.46688 -0.0998c0.14165 -0.0635 0.26881 -0.1551 0.37378 -0.2693l1.13609 -1.1299c0.06501 0.1337 0.14226 0.2617 0.23113 0.3825 0.2813 0.3823 0.66704 0.6753 1.11088 0.8436 0.4438 0.1683 0.9267 0.2048 1.3908 0.1052 0.4641 -0.0996 0.8895 -0.3311 1.2251 -0.6668 0.3357 -0.3356 0.5672 -0.761 0.6668 -1.2251 0.0996 -0.4641 0.0631 -0.947 -0.1052 -1.3908 -0.1683 -0.44384 -0.4613 -0.82958 -0.8436 -1.11088 -0.118 -0.08686 -0.2431 -0.16262 -0.3734 -0.2267l1.1185 -1.10006c0.1152 -0.10537 0.2077 -0.23331 0.2716 -0.37592 0.0658 -0.14686 0.0998 -0.30596 0.0998 -0.46688s-0.034 -0.32002 -0.0998 -0.46688c-0.0638 -0.14245 -0.1562 -0.27025 -0.2713 -0.37556l-1.4867 -1.4677c-0.1148 -0.11327 -0.2771 -0.16426 -0.436 -0.13696 -0.1589 0.02731 -0.2948 0.12956 -0.3652 0.27462 -0.072 0.1486 -0.1668 0.28503 -0.2809 0.40438 -0.2787 0.2483 -0.6415 0.38168 -1.01504 0.37282 -0.37858 -0.00899 -0.73917 -0.16339 -1.00694 -0.43116 -0.26777 -0.26777 -0.42217 -0.62836 -0.43116 -1.00695 -0.00886 -0.37355 0.12452 -0.73632 0.37282 -1.01505 0.11935 -0.11406 0.25578 -0.20884 0.40438 -0.2809 0.144 -0.06983 0.24587 -0.20437 0.27404 -0.36191 0.02816 -0.15755 -0.0208 -0.31905 -0.1317 -0.43444L7.86419 0.623895c-0.1058 -0.116412 -0.23453 -0.209738 -0.37815 -0.274086C7.33918 0.284013 7.18008 0.25 7.01916 0.25Z" clip-rule="evenodd" stroke-width="1"></path></g>', '<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" /><rect x="14" y="2" width="8" height="8" rx="1" />'],   // IconModules
    vms: ["0 0.247 14 14", '<g><path fill="currentColor" fill-rule="evenodd" d="M2 9V2.5h10V9H2ZM1.457 0.5C0.652 0.5 0 1.152 0 1.957v7.586C0 10.348 0.652 11 1.457 11h4.026l-0.535 1.495H4a0.75 0.75 0 0 0 0 1.5h6a0.75 0.75 0 0 0 0 -1.5h-0.948L8.517 11h4.026C13.348 11 14 10.348 14 9.543V1.957C14 1.152 13.348 0.5 12.543 0.5H1.457Z" clip-rule="evenodd" stroke-width="1"></path></g>', '<rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" />'],   // IconVM
    settings: ["-0.001 0 14 14", '<g><path fill="currentColor" fill-rule="evenodd" d="m5.557 0.69 -0.463 1.195 -1.594 0.904 -1.27 -0.194a1.077 1.077 0 0 0 -1.078 0.528l-0.43 0.754a1.077 1.077 0 0 0 0.086 1.217l0.807 1.001v1.81L0.83 8.906a1.077 1.077 0 0 0 -0.086 1.217l0.43 0.754a1.077 1.077 0 0 0 1.078 0.528l1.27 -0.194 1.573 0.904 0.463 1.196a1.076 1.076 0 0 0 1 0.689h0.905a1.076 1.076 0 0 0 1.002 -0.69l0.463 -1.195 1.572 -0.904 1.27 0.194a1.077 1.077 0 0 0 1.078 -0.528l0.43 -0.754a1.077 1.077 0 0 0 -0.086 -1.217l-0.807 -1.001v-1.81l0.786 -1.001a1.077 1.077 0 0 0 0.086 -1.217l-0.43 -0.754a1.076 1.076 0 0 0 -1.078 -0.528l-1.27 0.194 -1.573 -0.904L8.443 0.689A1.077 1.077 0 0 0 7.442 0h-0.884a1.077 1.077 0 0 0 -1.001 0.69ZM7 9.25a2.25 2.25 0 1 0 0 -4.5 2.25 2.25 0 0 0 0 4.5Z" clip-rule="evenodd" stroke-width="1"></path></g>', '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />'],   // IconGear
    info: ["0 0 14 14", '<path fill="currentColor" fill-rule="evenodd" d="M7 14c3.866 0 7 -3.134 7 -7 0 -3.86599 -3.134 -7 -7 -7 -3.86599 0 -7 3.13401 -7 7 0 3.866 3.13401 7 7 7ZM5.5 9.375c-0.34518 0 -0.625 0.27982 -0.625 0.625 0 0.3452 0.27982 0.625 0.625 0.625h3c0.34518 0 0.625 -0.2798 0.625 -0.625 0 -0.34518 -0.27982 -0.625 -0.625 -0.625h-0.875V6.5c0 -0.34518 -0.27982 -0.625 -0.625 -0.625H6c-0.34518 0 -0.625 0.27982 -0.625 0.625s0.27982 0.625 0.625 0.625h0.375v2.25H5.5ZM8 4c0 0.55228 -0.44772 1 -1 1s-1 -0.44772 -1 -1 0.44772 -1 1 -1 1 0.44772 1 1Z" clip-rule="evenodd" stroke-width="1"></path>', '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />'],   // IconInfo
    favorites: ["0 0 24 24", '<path d="M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z" />', '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />'],   // IconStar, Tabler's star (MIT) on the grid the main bar draws it on
    tools: ["0 0 512 512", '<path d="M352 320c88.4 0 160-71.6 160-160c0-15.3-2.2-30.1-6.2-44.2c-3.1-10.8-16.4-13.2-24.3-5.3l-76.8 76.8c-3 3-7.1 4.7-11.3 4.7L336 192c-8.8 0-16-7.2-16-16l0-57.4c0-4.2 1.7-8.3 4.7-11.3l76.8-76.8c7.9-7.9 5.4-21.2-5.3-24.3C382.1 2.2 367.3 0 352 0C263.6 0 192 71.6 192 160c0 19.1 3.4 37.5 9.5 54.5L19.9 396.1C7.2 408.8 0 426.1 0 444.1C0 481.6 30.4 512 67.9 512c18 0 35.3-7.2 48-19.9L297.5 310.5c17 6.2 35.4 9.5 54.5 9.5zM80 408a24 24 0 1 1 0 48 24 24 0 1 1 0-48z" />', '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />']   // FontAwesome Solid wrench (CC BY 4.0), the main bar's, and IconTabAdvanced's line wrench
  };
  // A glyph of these tables as an <svg>, laid out as tt-theme.js's glyph() lays one out: a glyph with
  // a line drawing carries both on the line set's grid, so Glyphs.css shows the style
  // data-tt-glyphs asks for.
  function glyphSvg(g, cls) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", cls); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("fill", "currentColor");
    if (!g[2]) { svg.setAttribute("viewBox", g[0]); svg.innerHTML = g[1]; return svg; }
    var b = g[0].split(" ").map(Number), s = 24 / b[2], fit = function (n) { return +n.toFixed(4); };
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.innerHTML = '<g class="tt-glyph-filled" transform="matrix(' + [fit(s), 0, 0, fit(s), fit(-b[0] * s), fit(-b[1] * s)].join(" ") + ')">' + g[1] + "</g>" +
      '<g class="tt-glyph-line" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + g[2] + "</g>";
    return svg;
  }
  function tabGlyph(id) { return glyphSvg(TAB_GLYPHS[id], "tt-set-tabico"); }
  // A small glyph before each choice of a selector, as in KnightLoader's and BombVault's settings:
  // GlimStone's drawings for that choice under its name in glyphs.json and glyphs-line.json, with
  // the viewBox it crops to its ink, on currentColor so a chosen segment inks its glyph with its
  // label. The choices GlimStone has no glyph for draw their line from Lucide (ISC): Accent is
  // droplet, Rainbow rainbow, Flag flag, BadgeFlat rectangle-horizontal, BadgeGlass
  // mirror-rectangular, TintAuto wand-sparkles, TintNative image, TintFlatten stamp, TintLuminance
  // contrast, the three temperatures thermometer-snowflake, thermometer and thermometer-sun,
  // CustomValue rectangle-ellipsis, ViewList layout-list, ViewGrid layout-grid and Italic italic.
  // The three sizes are Lucide's square at three sizes, Upright is italic stood up, and the five
  // weights are letter-a at five stroke widths, so the line style still shows the step.
  var SEG_GLYPHS = {
    IconMotionOff: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M1 6H13A1 1 0 0 1 13 8H1A1 1 0 0 1 1 6Z" />', '<path d="m2 2 20 20" /><path d="M8.35 2.69A10 10 0 0 1 21.3 15.65" /><path d="M19.08 19.08A10 10 0 1 1 4.92 4.92" />'],
    IconMotionSubtle: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M1.48 7.88 2.63 6.98 3.24 6.6 3.51 6.49 3.79 6.42 4.04 6.4 4.3 6.44 4.76 6.6 5.24 6.89 5.78 7.29 7.3 8.52 7.73 8.83 8.18 9.1 8.73 9.36 9.24 9.51 9.77 9.59 10.23 9.59 10.76 9.51 11.37 9.32 11.93 9.04 12.54 8.65 13.26 8.09 13.78 7.63 13.89 7.46 13.96 7.28 14 7.09 13.99 6.89 13.95 6.7 13.88 6.52 13.77 6.36 13.63 6.22 13.46 6.11 13.28 6.04 13.09 6 12.89 6.01 12.7 6.05 12.52 6.12 11.44 6.97 11.05 7.23 10.76 7.4 10.49 7.51 10.21 7.58 9.96 7.6 9.7 7.56 9.24 7.4 8.76 7.11 8.22 6.71 6.7 5.48 6.27 5.17 5.82 4.9 5.27 4.64 4.76 4.49 4.23 4.41 3.77 4.41 3.34 4.47 2.86 4.6 2.44 4.77 2 5 1.46 5.35 0.82 5.85 0.36 6.23 0.22 6.37 0.11 6.54 0.04 6.72 0 6.91 0.01 7.11 0.05 7.3 0.12 7.48 0.23 7.64 0.37 7.78 0.54 7.89 0.72 7.96 0.91 8 1.11 7.99 1.3 7.95Z" />', '<path d="M12.8 19.6A2 2 0 1 0 14 16H2" /><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /><path d="M9.8 4.4A2 2 0 1 1 11 8H2" />'],
    IconMotionWild: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M1.86 7.51 2.6 5.56 3 4.7 3.24 5.18 3.52 5.86 4.73 9.14 5.04 9.87 5.32 10.39 5.7 10.94 5.88 11.12 6.1 11.3 6.39 11.47 6.61 11.55 6.84 11.59 7.08 11.6 7.32 11.56 7.53 11.5 7.73 11.41 7.97 11.25 8.18 11.07 8.37 10.85 8.7 10.36 8.96 9.87 9.27 9.14 10.48 5.86 10.76 5.18 11 4.7 11.19 5.08 11.47 5.73 12.06 7.33 12.14 7.51 12.26 7.67 12.4 7.8 12.57 7.9 12.75 7.97 12.95 8 13.14 7.99 13.33 7.94 13.51 7.86 13.67 7.74 13.8 7.6 13.9 7.43 13.97 7.25 14 7.05 13.99 6.86 13.94 6.67 13.25 4.81 12.84 3.91 12.44 3.25 12.21 2.97 12 2.77 11.74 2.6 11.54 2.5 11.24 2.42 11 2.4 10.76 2.42 10.53 2.48 10.14 2.67 9.84 2.92 9.49 3.35 9.19 3.85 8.93 4.37 8.62 5.13 7.42 8.38 7.22 8.87 7 9.3 6.78 8.87 6.51 8.2 5.3 4.93 4.98 4.19 4.71 3.66 4.33 3.11 4.16 2.92 3.95 2.73 3.68 2.56 3.47 2.48 3.24 2.42 3 2.4 2.76 2.42 2.54 2.48 2.16 2.66 1.79 2.97 1.45 3.4 1.08 4.05 0.75 4.79 0.28 6.03 0.06 6.67 0.01 6.86 0 7.05 0.03 7.25 0.1 7.43 0.2 7.6 0.33 7.74 0.49 7.86 0.67 7.94 0.86 7.99 1.05 8 1.25 7.97 1.43 7.9 1.6 7.8 1.74 7.67Z" />', '<path d="M21 4H3" /><path d="M18 8H6" /><path d="M19 12H9" /><path d="M16 16h-6" /><path d="M11 20H9" />'],
    IconAccent: ["0.3 0.6 13.4 13.4", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 0.6C7 0.6 12 6.203 12 9A5 5 0 0 1 2 9C2 6.203 7 0.6 7 0.6Z" />', '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />'],
    IconRainbow: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 10.5A7 7 0 0 1 14 10.5H12A5 5 0 0 0 2 10.5ZM3.5 10.5A3.5 3.5 0 0 1 10.5 10.5H8.5A1.5 1.5 0 0 0 5.5 10.5Z" />', '<path d="M22 17a10 10 0 0 0-20 0" /><path d="M6 17a6 6 0 0 1 12 0" /><path d="M10 17a2 2 0 0 1 4 0" />'],
    IconFlag: ["0.2 0.2 13.6 13.6", '<path d="M3.4 1.2L3.4 12.8A1 1 0 0 1 1.4 12.8L1.4 1.2A1 1 0 0 1 3.4 1.2ZM3.4 1.4L12.6 1.4L10.2 4.85L12.6 8.3L3.4 8.3Z" />', '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" />'],
    IconCornerRound: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M6 0H8A6 6 0 0 1 14 6V8A6 6 0 0 1 8 14H6A6 6 0 0 1 0 8V6A6 6 0 0 1 6 0ZM6 2H8A4 4 0 0 1 12 6V8A4 4 0 0 1 8 12H6A4 4 0 0 1 2 8V6A4 4 0 0 1 6 2Z" />', '<circle cx="12" cy="12" r="10" />'],
    IconCornerSoft: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3 0H11A3 3 0 0 1 14 3V11A3 3 0 0 1 11 14H3A3 3 0 0 1 0 11V3A3 3 0 0 1 3 0ZM3 2H11A1 1 0 0 1 12 3V11A1 1 0 0 1 11 12H3A1 1 0 0 1 2 11V3A1 1 0 0 1 3 2Z" />', '<path d="M21 11a8 8 0 0 0-8-8" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />'],
    IconCornerSquare: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 0H14V14H0ZM2 2H12V12H2Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" />'],
    IconBadgeFlat: ["0.5 0.5 13 13", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4 3.5H10A3.5 3.5 0 0 1 13.5 7V7A3.5 3.5 0 0 1 10 10.5H4A3.5 3.5 0 0 1 0.5 7V7A3.5 3.5 0 0 1 4 3.5Z" />', '<rect width="20" height="12" x="2" y="6" rx="2" />'],
    IconBadgeGlass: ["0.5 0.5 13 13", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4 3.5H10A3.5 3.5 0 0 1 13.5 7V7A3.5 3.5 0 0 1 10 10.5H4A3.5 3.5 0 0 1 0.5 7V7A3.5 3.5 0 0 1 4 3.5ZM5.4 4.9L3.2 9.1L4.9 9.1L7.1 4.9ZM8.3 4.9L6.1 9.1L7.2 9.1L9.4 4.9Z" />', '<path d="M11 6 8 9" /><path d="m16 7-8 8" /><rect x="4" y="2" width="16" height="20" rx="2" />'],
    IconRowCompact: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 1.4A.9.9 0 0 1 .9.5H13.1A.9.9 0 0 1 13.1 2.3H.9A.9.9 0 0 1 0 1.4ZM0 5.13A.9.9 0 0 1 .9 4.23H13.1A.9.9 0 0 1 13.1 6.03H.9A.9.9 0 0 1 0 5.13ZM0 8.87A.9.9 0 0 1 .9 7.97H13.1A.9.9 0 0 1 13.1 9.77H.9A.9.9 0 0 1 0 8.87ZM0 12.6A.9.9 0 0 1 .9 11.7H13.1A.9.9 0 0 1 13.1 13.5H.9A.9.9 0 0 1 0 12.6Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M21 7.5H3" /><path d="M21 12H3" /><path d="M21 16.5H3" />'],
    IconRowMedium: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 2A1 1 0 0 1 1 1H13A1 1 0 0 1 13 3H1A1 1 0 0 1 0 2ZM0 7A1 1 0 0 1 1 6H13A1 1 0 0 1 13 8H1A1 1 0 0 1 0 7ZM0 12A1 1 0 0 1 1 11H13A1 1 0 0 1 13 13H1A1 1 0 0 1 0 12Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M21 9H3" /><path d="M21 15H3" />'],
    IconRowComfortable: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 3A1.2 1.2 0 0 1 1.2 1.8H12.8A1.2 1.2 0 0 1 12.8 4.2H1.2A1.2 1.2 0 0 1 0 3ZM0 11A1.2 1.2 0 0 1 1.2 9.8H12.8A1.2 1.2 0 0 1 12.8 12.2H1.2A1.2 1.2 0 0 1 0 11Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 12h18" />'],
    IconSizeSmall: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M5.4 4H8.6A1.4 1.4 0 0 1 10 5.4V8.6A1.4 1.4 0 0 1 8.6 10H5.4A1.4 1.4 0 0 1 4 8.6V5.4A1.4 1.4 0 0 1 5.4 4Z" />', '<rect width="9" height="9" x="7.5" y="7.5" rx="2" />'],
    IconSizeMedium: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.3 2.5H9.7A1.8 1.8 0 0 1 11.5 4.3V9.7A1.8 1.8 0 0 1 9.7 11.5H4.3A1.8 1.8 0 0 1 2.5 9.7V4.3A1.8 1.8 0 0 1 4.3 2.5Z" />', '<rect width="13.5" height="13.5" x="5.25" y="5.25" rx="2" />'],
    IconSizeLarge: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3.2 1H10.8A2.2 2.2 0 0 1 13 3.2V10.8A2.2 2.2 0 0 1 10.8 13H3.2A2.2 2.2 0 0 1 1 10.8V3.2A2.2 2.2 0 0 1 3.2 1Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" />'],
    IconTintAuto: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 0C7.6 4.6 9.4 6.4 14 7C9.4 7.6 7.6 9.4 7 14C6.4 9.4 4.6 7.6 0 7C4.6 6.4 6.4 4.6 7 0Z" />', '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /><path d="M11 3H9" />'],
    IconTintNative: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M2 1H12A2 2 0 0 1 14 3V11A2 2 0 0 1 12 13H2A2 2 0 0 1 0 11V3A2 2 0 0 1 2 1ZM2.3 2.5A0.8 0.8 0 0 0 1.5 3.3V10.7A0.8 0.8 0 0 0 2.3 11.5H11.7A0.8 0.8 0 0 0 12.5 10.7V3.3A0.8 0.8 0 0 0 11.7 2.5ZM1.5 11.5L5.4 6.4L8.1 9.3L9.6 7.9L12.5 11.5ZM8.2 5A1.4 1.4 0 1 1 11 5A1.4 1.4 0 1 1 8.2 5Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />'],
    IconTintFlatten: ["0.3 0.199 13.401 13.401", '<path d="M4.8 2.4A2.2 2.2 0 1 1 9.2 2.4A2.2 2.2 0 1 1 4.8 2.4ZM6.1 3.6H7.9A0.5 0.5 0 0 1 8.4 4.1V7.5A0.5 0.5 0 0 1 7.9 8H6.1A0.5 0.5 0 0 1 5.6 7.5V4.1A0.5 0.5 0 0 1 6.1 3.6ZM2.7 7H11.3A1.2 1.2 0 0 1 12.5 8.2V9.4A1.2 1.2 0 0 1 11.3 10.6H2.7A1.2 1.2 0 0 1 1.5 9.4V8.2A1.2 1.2 0 0 1 2.7 7ZM1.6 11.4H12.4A1.1 1.1 0 0 1 13.5 12.5V12.5A1.1 1.1 0 0 1 12.4 13.6H1.6A1.1 1.1 0 0 1 0.5 12.5V12.5A1.1 1.1 0 0 1 1.6 11.4Z" />', '<path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13" /><path d="M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z" /><path d="M5 22h14" />'],
    IconTintLuminance: ["0.3 0.6 13.4 13.4", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 0.6C7 0.6 12 6.203 12 9A5 5 0 0 1 2 9C2 6.203 7 0.6 7 0.6ZM7 3.12C7 3.12 10.5 7.042 10.5 9A3.5 3.5 0 0 1 3.5 9C3.5 7.042 7 3.12 7 3.12ZM7 3.12C7 3.12 3.5 7.042 3.5 9A3.5 3.5 0 0 0 7 12.5Z" />', '<circle cx="12" cy="12" r="10" /><path d="M12 18a6 6 0 0 0 0-12v12z" />'],
    IconTempLow: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.25 2.75A2.75 2.75 0 0 1 9.75 2.75V8.335A3.5 3.5 0 1 1 4.25 8.335ZM5.75 8.6V2.75A1.25 1.25 0 0 1 8.25 2.75V8.6Z" />', '<path d="m10 20-1.25-2.5L6 18" /><path d="M10 4 8.75 6.5 6 6" /><path d="M10.585 15H10" /><path d="M2 12h6.5L10 9" /><path d="M20 14.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z" /><path d="m4 10 1.5 2L4 14" /><path d="m7 21 3-6-1.5-3" /><path d="m7 3 3 6h2" />'],
    IconTempMid: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.25 2.75A2.75 2.75 0 0 1 9.75 2.75V8.335A3.5 3.5 0 1 1 4.25 8.335ZM5.75 5.6V2.75A1.25 1.25 0 0 1 8.25 2.75V5.6Z" />', '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />'],
    IconTempHigh: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.25 2.75A2.75 2.75 0 0 1 9.75 2.75V8.335A3.5 3.5 0 1 1 4.25 8.335Z" />', '<path d="M12 2v2" /><path d="M12 8a4 4 0 0 0-1.645 7.647" /><path d="M2 12h2" /><path d="M20 14.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z" /><path d="m4.93 4.93 1.41 1.41" /><path d="m6.34 17.66-1.41 1.41" />'],
    IconCustomValue: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M2 2.5H12A2 2 0 0 1 14 4.5V9.5A2 2 0 0 1 12 11.5H2A2 2 0 0 1 0 9.5V4.5A2 2 0 0 1 2 2.5ZM2.3 4A0.8 0.8 0 0 0 1.5 4.8V9.2A0.8 0.8 0 0 0 2.3 10H11.7A0.8 0.8 0 0 0 12.5 9.2V4.8A0.8 0.8 0 0 0 11.7 4ZM4.4 5.1H4.4A0.8 0.8 0 0 1 5.2 5.9V8.1A0.8 0.8 0 0 1 4.4 8.9H4.4A0.8 0.8 0 0 1 3.6 8.1V5.9A0.8 0.8 0 0 1 4.4 5.1Z" />', '<rect width="20" height="12" x="2" y="6" rx="2" /><path d="M12 12h.01" /><path d="M17 12h.01" /><path d="M7 12h.01" />'],
    IconViewList: ["0.5 0.5 13 13", '<path d="M1.3 0.5H2.7A0.8 0.8 0 0 1 3.5 1.3V2.7A0.8 0.8 0 0 1 2.7 3.5H1.3A0.8 0.8 0 0 1 0.5 2.7V1.3A0.8 0.8 0 0 1 1.3 0.5ZM6 0.9L12.4 0.9A1.1 1.1 0 0 1 12.4 3.1L6 3.1A1.1 1.1 0 0 1 6 0.9ZM1.3 5.5H2.7A0.8 0.8 0 0 1 3.5 6.3V7.7A0.8 0.8 0 0 1 2.7 8.5H1.3A0.8 0.8 0 0 1 0.5 7.7V6.3A0.8 0.8 0 0 1 1.3 5.5ZM6 5.9L12.4 5.9A1.1 1.1 0 0 1 12.4 8.1L6 8.1A1.1 1.1 0 0 1 6 5.9ZM1.3 10.5H2.7A0.8 0.8 0 0 1 3.5 11.3V12.7A0.8 0.8 0 0 1 2.7 13.5H1.3A0.8 0.8 0 0 1 0.5 12.7V11.3A0.8 0.8 0 0 1 1.3 10.5ZM6 10.9L12.4 10.9A1.1 1.1 0 0 1 12.4 13.1L6 13.1A1.1 1.1 0 0 1 6 10.9Z" />', '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /><path d="M14 4h7" /><path d="M14 9h7" /><path d="M14 15h7" /><path d="M14 20h7" />'],
    IconViewGrid: ["0 0 14 14", '<path d="M1.5 0H4.5A1.5 1.5 0 0 1 6 1.5V4.5A1.5 1.5 0 0 1 4.5 6H1.5A1.5 1.5 0 0 1 0 4.5V1.5A1.5 1.5 0 0 1 1.5 0ZM9.5 0H12.5A1.5 1.5 0 0 1 14 1.5V4.5A1.5 1.5 0 0 1 12.5 6H9.5A1.5 1.5 0 0 1 8 4.5V1.5A1.5 1.5 0 0 1 9.5 0ZM1.5 8H4.5A1.5 1.5 0 0 1 6 9.5V12.5A1.5 1.5 0 0 1 4.5 14H1.5A1.5 1.5 0 0 1 0 12.5V9.5A1.5 1.5 0 0 1 1.5 8ZM9.5 8H12.5A1.5 1.5 0 0 1 14 9.5V12.5A1.5 1.5 0 0 1 12.5 14H9.5A1.5 1.5 0 0 1 8 12.5V9.5A1.5 1.5 0 0 1 9.5 8Z" />', '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />'],
    IconFolder: ["0 0 14 14", '<path d="M6.12675 0.805269c-0.2708 -0.205804 -0.60343 -0.313418 -0.9433 -0.305333H1.5c-0.39782 0 -0.779356 0.158035 -1.06066 0.43934C0.158035 1.22058 0 1.60211 0 1.99994v9.99996c0 0.3979 0.158035 0.7794 0.43934 1.0607 0.281304 0.2813 0.66283 0.4393 1.06066 0.4393h11c0.3978 0 0.7794 -0.158 1.0607 -0.4393S14 12.3978 14 11.9999V3.99994c0 -0.39783 -0.158 -0.77936 -0.4393 -1.06066 -0.2813 -0.28131 -0.6629 -0.43934 -1.0607 -0.43934H6.89039l-0.21495 -0.85979c-0.08224 -0.33249 -0.27599 -0.62762 -0.54869 -0.834881Z"></path>', '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />'],
    IconWeightThin: ["1 1 12 12", '<path d="M7.556 1.826L3.156 12.626A0.6 0.6 0 0 1 2.044 12.174L6.444 1.374A0.6 0.6 0 0 1 7.556 1.826ZM7.556 1.374L11.956 12.174A0.6 0.6 0 0 1 10.844 12.626L6.444 1.826A0.6 0.6 0 0 1 7.556 1.374ZM3.944 8.5L10.056 8.5A0.6 0.6 0 0 1 10.056 9.7L3.944 9.7A0.6 0.6 0 0 1 3.944 8.5Z" />', '<g stroke-width="1"><path d="M17.117 14H6.883" /><path d="m4 20 7.55-15.712a.5.5 0 01.9 0L20 20" /></g>'],
    IconWeightRegular: ["0.76 0.759 12.482 12.482", '<path d="M7.787 1.921L3.387 12.721A0.85 0.85 0 0 1 1.813 12.079L6.213 1.279A0.85 0.85 0 0 1 7.787 1.921ZM7.787 1.279L12.187 12.079A0.85 0.85 0 0 1 10.613 12.721L6.213 1.921A0.85 0.85 0 0 1 7.787 1.279ZM3.944 8.25L10.056 8.25A0.85 0.85 0 0 1 10.056 9.95L3.944 9.95A0.85 0.85 0 0 1 3.944 8.25Z" />', '<g stroke-width="1.5"><path d="M17.117 14H6.883" /><path d="m4 20 7.55-15.712a.5.5 0 01.9 0L20 20" /></g>'],
    IconWeightMedium: ["0.5 0.5 13 13", '<path d="M8.019 2.015L3.619 12.815A1.1 1.1 0 0 1 1.581 11.985L5.981 1.185A1.1 1.1 0 0 1 8.019 2.015ZM8.019 1.185L12.419 11.985A1.1 1.1 0 0 1 10.381 12.815L5.981 2.015A1.1 1.1 0 0 1 8.019 1.185ZM3.944 8L10.056 8A1.1 1.1 0 0 1 10.056 10.2L3.944 10.2A1.1 1.1 0 0 1 3.944 8Z" />', '<g stroke-width="2"><path d="M17.117 14H6.883" /><path d="m4 20 7.55-15.712a.5.5 0 01.9 0L20 20" /></g>'],
    IconWeightSemibold: ["0.277 0.278 13.444 13.444", '<path d="M8.25 2.109L3.85 12.909A1.35 1.35 0 0 1 1.35 11.891L5.75 1.091A1.35 1.35 0 0 1 8.25 2.109ZM8.25 1.091L12.65 11.891A1.35 1.35 0 0 1 10.15 12.909L5.75 2.109A1.35 1.35 0 0 1 8.25 1.091ZM3.944 7.75L10.056 7.75A1.35 1.35 0 0 1 10.056 10.45L3.944 10.45A1.35 1.35 0 0 1 3.944 7.75Z" />', '<g stroke-width="2.5"><path d="M17.117 14H6.883" /><path d="m4 20 7.55-15.712a.5.5 0 01.9 0L20 20" /></g>'],
    IconWeightBold: ["0 0 14.001 14.001", '<path d="M8.482 2.204L4.082 13.004A1.6 1.6 0 0 1 1.118 11.796L5.518 0.996A1.6 1.6 0 0 1 8.482 2.204ZM8.482 0.996L12.882 11.796A1.6 1.6 0 0 1 9.918 13.004L5.518 2.204A1.6 1.6 0 0 1 8.482 0.996ZM3.944 7.5L10.056 7.5A1.6 1.6 0 0 1 10.056 10.7L3.944 10.7A1.6 1.6 0 0 1 3.944 7.5Z" />', '<g stroke-width="3"><path d="M17.117 14H6.883" /><path d="m4 20 7.55-15.712a.5.5 0 01.9 0L20 20" /></g>'],
    IconUpright: ["0.9 0.9 12.2 12.2", '<path d="M8.1 2L8.1 12A1.1 1.1 0 0 1 5.9 12L5.9 2A1.1 1.1 0 0 1 8.1 2ZM4 0.9L10 0.9A1.1 1.1 0 0 1 10 3.1L4 3.1A1.1 1.1 0 0 1 4 0.9ZM4 10.9L10 10.9A1.1 1.1 0 0 1 10 13.1L4 13.1A1.1 1.1 0 0 1 4 10.9Z" />', '<line x1="16.5" x2="7.5" y1="4" y2="4" /><line x1="16.5" x2="7.5" y1="20" y2="20" /><line x1="12" x2="12" y1="4" y2="20" />'],
    IconItalic: ["0.899 0.9 12.2 12.2", '<path d="M9.648 2.335L6.448 12.335A1.1 1.1 0 0 1 4.352 11.665L7.552 1.665A1.1 1.1 0 0 1 9.648 2.335ZM5.6 0.9L11.6 0.9A1.1 1.1 0 0 1 11.6 3.1L5.6 3.1A1.1 1.1 0 0 1 5.6 0.9ZM2.4 10.9L8.4 10.9A1.1 1.1 0 0 1 8.4 13.1L2.4 13.1A1.1 1.1 0 0 1 2.4 10.9Z" />', '<line x1="19" x2="10" y1="4" y2="4" /><line x1="14" x2="5" y1="20" y2="20" /><line x1="15" x2="9" y1="4" y2="20" />'],
    IconLabelText: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M0 3.5A1 1 0 0 1 1 2.5H13A1 1 0 0 1 13 4.5H1A1 1 0 0 1 0 3.5ZM0 7A1 1 0 0 1 1 6H13A1 1 0 0 1 13 8H1A1 1 0 0 1 0 7ZM0 10.5A1 1 0 0 1 1 9.5H8A1 1 0 0 1 8 11.5H1A1 1 0 0 1 0 10.5Z" />', '<path d="M12 4v16" /><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2" /><path d="M9 20h6" />'],
    IconLabelTextGlyph: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3 4A3 3 0 1 1 3 10 3 3 0 1 1 3 4ZM7 5A1 1 0 0 1 8 4H13A1 1 0 0 1 13 6H8A1 1 0 0 1 7 5ZM7 9A1 1 0 0 1 8 8H11A1 1 0 0 1 11 10H8A1 1 0 0 1 7 9Z" />', '<path d="M12 20h-1a2 2 0 0 1-2-2 2 2 0 0 1-2 2H6" /><path d="M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7" /><path d="M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1" /><path d="M6 4h1a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1" /><path d="M9 6v12" />'],
    IconLabelGlyph: ["1.5 1.5 11 11", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 1.5A5.5 5.5 0 1 1 7 12.5 5.5 5.5 0 1 1 7 1.5Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />'],
    IconLabelReactive: ["0.25 0.5 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.5 0.5A4 4 0 1 1 4.5 8.5 4 4 0 1 1 4.5 0.5ZM8.8 8.8 14 11 11.7 11.7 13.2 13.9 12.2 14.5 10.8 12.3 9.2 13.9Z" />', '<path d="M14 4.1 12 6" /><path d="m5.1 8-2.9-.8" /><path d="m6 12-1.9 2" /><path d="M7.2 2.2 8 5.1" /><path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />'],
    IconLightOff: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3.857 0.745A7 7 0 0 1 13.255 10.143L11.731 8.619A5 5 0 0 0 5.381 2.269ZM10.143 13.255A7 7 0 0 1 0.745 3.857L2.269 5.381A5 5 0 0 0 8.619 11.731ZM1.907 0.493L13.507 12.093A1 1 0 0 1 12.093 13.507L0.493 1.907A1 1 0 0 1 1.907 0.493Z" />', '<path d="M16.8 11.2c.8-.9 1.2-2 1.2-3.2a6 6 0 0 0-9.3-5" /><path d="m2 2 20 20" /><path d="M6.3 6.3a4.67 4.67 0 0 0 1.2 5.2c.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" />'],
    IconLightEdge: ["0.212 -1.387 13.576 13.576", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3.2 7A3.8 3.8 0 1 0 10.8 7A3.8 3.8 0 1 0 3.2 7ZM0.239 5.188A7 7 0 0 1 13.761 5.188A0.85 0.85 0 0 1 12.119 5.628A5.3 5.3 0 0 0 1.881 5.628A0.85 0.85 0 0 1 0.239 5.188Z" />', '<path d="M14 21h1" /><path d="M21 14v1" /><path d="M21 19a2 2 0 0 1-2 2" /><path d="M21 9v1" /><path d="M3 14v1" /><path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2" /><path d="M3 9v1" /><path d="M5 21a2 2 0 0 1-2-2" /><path d="M9 21h1" />'],
    IconLightGlow: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3.2 7A3.8 3.8 0 1 0 10.8 7A3.8 3.8 0 1 0 3.2 7ZM0 7A7 7 0 1 0 14 7A7 7 0 1 0 0 7ZM1.7 7A5.3 5.3 0 1 0 12.3 7A5.3 5.3 0 1 0 1.7 7Z" />', '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />'],
    IconLightStone: ["0 0.3 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M3.6 1.2H10.4L14 5.2H0ZM0 6.7H14L7 13.4Z" />', '<path d="M10.5 3 8 9l4 13 4-13-2.5-6" /><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" /><path d="M2 9h20" />'],
    IconGlyphsFilled: ["0.3 0.3 13.4 13.4", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 0.3L10.948 4.371A5.5 5.5 0 1 1 3.052 4.371Z" />'],
    IconGlyphsLine: ["0.3 0.3 13.4 13.4", '<path fill-rule="evenodd" clip-rule="evenodd" d="M7 0.3L10.948 4.371A5.5 5.5 0 1 1 3.052 4.371ZM7 2.455L9.871 5.415A4 4 0 1 1 4.129 5.415Z" />', '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />'],
    IconToneNeutral: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M2.6 0H11.4A2.6 2.6 0 0 1 14 2.6V11.4A2.6 2.6 0 0 1 11.4 14H2.6A2.6 2.6 0 0 1 0 11.4V2.6A2.6 2.6 0 0 1 2.6 0ZM2.9 1.6H11.1A1.3 1.3 0 0 1 12.4 2.9V11.1A1.3 1.3 0 0 1 11.1 12.4H2.9A1.3 1.3 0 0 1 1.6 11.1V2.9A1.3 1.3 0 0 1 2.9 1.6Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" />'],
    IconToneSoft: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M2.6 0H11.4A2.6 2.6 0 0 1 14 2.6V11.4A2.6 2.6 0 0 1 11.4 14H2.6A2.6 2.6 0 0 1 0 11.4V2.6A2.6 2.6 0 0 1 2.6 0ZM2.9 1.6H11.1A1.3 1.3 0 0 1 12.4 2.9V11.1A1.3 1.3 0 0 1 11.1 12.4H2.9A1.3 1.3 0 0 1 1.6 11.1V2.9A1.3 1.3 0 0 1 2.9 1.6ZM5.4 7A1.6 1.6 0 1 0 8.6 7A1.6 1.6 0 1 0 5.4 7Z" />', '<rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="12" cy="12" r="1" />'],
    IconToneStrong: ["0 0 14 14", '<path fill-rule="evenodd" clip-rule="evenodd" d="M2.6 0H11.4A2.6 2.6 0 0 1 14 2.6V11.4A2.6 2.6 0 0 1 11.4 14H2.6A2.6 2.6 0 0 1 0 11.4V2.6A2.6 2.6 0 0 1 2.6 0ZM2.9 1.6H11.1A1.3 1.3 0 0 1 12.4 2.9V11.1A1.3 1.3 0 0 1 11.1 12.4H2.9A1.3 1.3 0 0 1 1.6 11.1V2.9A1.3 1.3 0 0 1 2.9 1.6ZM4.9 4H9.1A0.9 0.9 0 0 1 10 4.9V9.1A0.9 0.9 0 0 1 9.1 10H4.9A0.9 0.9 0 0 1 4 9.1V4.9A0.9 0.9 0 0 1 4.9 4Z" />', '<rect x="3" y="3" width="18" height="18" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" />'],
    IconLayoutCards: ["0 0 14 14", '<path fill="currentColor" d="M1.6 0.5H12.4A1.6 1.6 0 0 1 14 2.1V4.9A1.6 1.6 0 0 1 12.4 6.5H1.6A1.6 1.6 0 0 1 0 4.9V2.1A1.6 1.6 0 0 1 1.6 0.5ZM1.6 7.5H12.4A1.6 1.6 0 0 1 14 9.1V11.9A1.6 1.6 0 0 1 12.4 13.5H1.6A1.6 1.6 0 0 1 0 11.9V9.1A1.6 1.6 0 0 1 1.6 7.5Z" />', '<path d="M7 2h10" /><path d="M5 6h14" /><rect width="18" height="12" x="3" y="10" rx="2" />'],
    IconLayoutFlat: ["0 0.25 14 14", '<path fill="currentColor" d="M1.2 0.5H6.8A1.2 1.2 0 0 1 8 1.7V1.7A1.2 1.2 0 0 1 6.8 2.9H1.2A1.2 1.2 0 0 1 0 1.7V1.7A1.2 1.2 0 0 1 1.2 0.5ZM0.9 5.6H13.1A0.9 0.9 0 0 1 14 6.5V6.5A0.9 0.9 0 0 1 13.1 7.4H0.9A0.9 0.9 0 0 1 0 6.5V6.5A0.9 0.9 0 0 1 0.9 5.6ZM0.9 8.9H13.1A0.9 0.9 0 0 1 14 9.8V9.8A0.9 0.9 0 0 1 13.1 10.7H0.9A0.9 0.9 0 0 1 0 9.8V9.8A0.9 0.9 0 0 1 0.9 8.9ZM0.9 12.2H13.1A0.9 0.9 0 0 1 14 13.1V13.1A0.9 0.9 0 0 1 13.1 14H0.9A0.9 0.9 0 0 1 0 13.1V13.1A0.9 0.9 0 0 1 0.9 12.2Z" />', '<path d="M21 5H3" /><path d="M15 12H3" /><path d="M17 19H3" />']
  };
  function segGlyph(name) { return glyphSvg(SEG_GLYPHS[name], "tt-seg-ico"); }
  // The start tab, the header and the shares stay off until switched on, as their scripts read
  // them, so an unset key hides their tab here too.
  var OFF_BY_DEFAULT = { "tt.enable.main": true, "tt.enable.header": true, "tt.enable.shares": true };
  // render() points this at its own tabs; a row that names who decides its value jumps there.
  var jumpTo = function () {};
  // On a phone the section list and a section's page take turns; true while the list shows.
  var setRoot = null;
  // The colour field is TowerTorch's one colour picker, shared through tt-theme.js with the
  // colour fields of Unraid's own forms.
  var PRESETS = window.TTTheme.PRESETS, colourField = window.TTTheme.colorPicker, swMark = window.TTTheme.swMark, swMarkRow = window.TTTheme.swMarkRow;

  // Each column gets an object of its own from a factory call: chkCell mutates these in place, so a
  // shared reference would let one checkbox flip every column that aliased it. Stays in step with
  // docker.js defaultColview().
  function defColview() { var adv = function () { return { s: false, a: true }; }, both = function () { return { s: true, a: true }; }; return { update: both(), force: adv(), version: adv(), net: both(), ip: both(), lan: both(), port: both(), res: both(), id: adv(), von: adv(), vol: adv(), plan: both(), restart: adv() }; }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // The section column's order with cards, GlimStone's settingsNavOrder: every section in the
  // person's order. A section the stored order does not know yet goes in after the one before it in
  // the menu's order, so it turns up where the menu puts it, and an id that is gone is dropped.
  function setNavOrder(own, stored) {
    var out = [];
    (stored || []).forEach(function (id) { if (own.indexOf(id) >= 0 && out.indexOf(id) < 0) out.push(id); });
    own.forEach(function (id, i) {
      if (out.indexOf(id) >= 0) return;
      var at = 0;
      for (var k = i - 1; k >= 0; k--) { if (out.indexOf(own[k]) >= 0) { at = out.indexOf(own[k]) + 1; break; } }
      out.splice(at, 0, id);
    });
    return out;
  }
  function setNavReordered(own, stored) { return setNavOrder(own, stored).some(function (id, i) { return id !== own[i]; }); }
  function storedSetOrder() { try { var o = JSON.parse(get("tt.setorder", "null")); return Array.isArray(o) ? o : null; } catch (e) { return null; } }
  // An order that matches the menu's is no order of its own, so the key goes and the column follows
  // the menu again the next time it is rearranged.
  function saveSetOrder(own, order) { if (setNavReordered(own, order)) set("tt.setorder", JSON.stringify(order)); else del("tt.setorder"); }
  // The order with `id` at place `to` among the shown sections, passing over the hidden ones, or
  // null when it cannot go there.
  function moveSetTile(order, shown, id, to) {
    var vis = order.filter(function (x) { return shown.indexOf(x) >= 0; }), from = vis.indexOf(id);
    if (from < 0 || to < 0 || to >= vis.length || to === from) return null;
    var out = order.filter(function (x) { return x !== id; }), at = out.indexOf(vis[to]);
    out.splice(to > from ? at + 1 : at, 0, id);
    return out;
  }
  // Alt and the up or down arrow move a tile one place: -1, 1, and 0 for every other key.
  function reorderStep(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return 0;
    return e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
  }
  function setNavMoved(page, index, count) { return T(page + ", Platz " + index + " von " + count, page + ", place " + index + " of " + count); }
  // The place a held tile lands on. It passes a neighbour once its edge in the direction it moves
  // crosses the neighbour's middle, so it reaches both ends of the column.
  function dragPlace(boxes, from, dy) {
    var at = boxes[from], edge = dy < 0 ? at.top + dy : at.top + dy + at.h, to = 0;
    boxes.forEach(function (b, i) { if (i !== from && b.top + b.h / 2 < edge) to++; });
    return to;
  }
  // How far the tile at `i` slides aside while the held one passes from `from` to `to`.
  function dragShift(i, from, to, step) { return from < to && i > from && i <= to ? -step : to < from && i >= to && i < from ? step : 0; }
  function phoneNow() { return !!(window.matchMedia && window.matchMedia("(max-width: 600px)").matches); }
  // Whether the icons under a key prefix are tinted. An unset icontint means "on whenever an icon
  // colour is set", which keeps the tint of installs that predate the switch.
  function tintOnAt(prefix) { var v = get(prefix + "icontint", null); return v == null ? !!get(prefix + "iconcolor", "") : v === "1"; }
  // A failed save shakes the control that was used and says why in a toast.
  function failed(ctl, msg) { if (window.TTTheme) window.TTTheme.fail(ctl, msg); }
  // Older builds stored the flag palette in the shared tt.rbpal key. With a flag selected and
  // tt.flagpal still absent, tt.rbpal holds exactly those flag colours, so they move across and the
  // rainbow palette returns to its default. No flag lookup is needed, since the value already is
  // the palette, so this cannot race the flag data loading. It runs at module load, before any
  // render, and once tt.flagpal exists the guard is false and it never runs again.
  (function migrateFlagPalette() {
    try {
      var rb = get("tt.rbpal", "");
      if (get("tt.flag", "") && rb) {
        var fp = get("tt.flagpal", "");
        if (!fp) { set("tt.flagpal", rb); del("tt.rbpal"); }
        else if (fp === rb) { del("tt.rbpal"); }                       // both hold the flag palette, so the rainbow one is redundant
        // a differing rbpal is a genuine custom rainbow palette and stays
      }
    } catch (e) {}
  })();
  function loadColview() { try { var j = JSON.parse(localStorage.getItem("tt.colview2") || "null"); if (j && typeof j === "object") { var d = defColview(); Object.keys(d).forEach(function (k) { if (j[k]) d[k] = { s: !!j[k].s, a: !!j[k].a }; }); return d; } } catch (e) {} return defColview(); }

  var accent = get("tt.accent", "#FCC419");
  var rainbow = get("tt.rainbow", "0") === "1";
  var iconcolor = get("tt.iconcolor", "");
  var iconstrength = parseInt(get("tt.iconstrength", "100"), 10);
  var vmicons = get("tt.vmicons", "1") === "1"; // ON by default; the switch is an opt-OUT
  var density = get("tt.density", "normal");
  var colview = loadColview();

  // The shaping interface is engine config rather than localStorage, loaded and saved through the
  // same-origin proxy. The whole config is kept, so a save here never drops the per-container
  // schedules and watchdogs set in the Docker tab.
  var PROXY = "/plugins/towertorch/server/ttapi.php";
  var fullConfig = { schedules: [], watchdogs: [], notify: { unraid: false, webhook: "" } };
  var shapeIface = "";       // the interface the egress shaping runs on; blank means eth0
  var shapeDirty = false;
  // While a TollRoll of the fortress sends the alerts, the Notifications card says so above the
  // channels it stands in for. A render keeps what the engine last said.
  var notifyHub = false;
  function hubNote() {
    var p = el("p", "tt-set-hubnote"); p.id = "tt-set-hubnote"; p.setAttribute("role", "note"); p.hidden = !notifyHub;
    p.appendChild(el("span", "tt-set-hubnote-g")).innerHTML = glyph("Info");
    p.appendChild(el("span", null, T("TollRoll verschickt die Warnungen von TowerTorch, solange es der Hub der Festung ist. Hört es damit auf, übernehmen wieder die Kanäle unten.",
      "TollRoll sends TowerTorch's alerts while it is the fortress's hub. The channels below take over again as soon as it stops.")));
    return p;
  }
  // The channels stand in the house's notification card (notify-card.js), the file the other
  // plugins draw too, and keep to the kit's notify format. Secrets come back masked and the
  // engine puts them back when they return unchanged, so no token reaches the browser.
  // The card is mounted once and carried into every render, so a repaint keeps an open window.
  // Healthchecks is left out, since TowerTorch sends no pings.
  var NC_KINDS = ["unraid", "discord", "slack", "ntfy", "gotify", "matrix", "apprise", "smtp", "webhook"];
  // The kinds of the engine's alerts (internal/monitor/notify.go), each a box in a channel's form.
  var NC_EVENTS = [
    ["towertorch.watchdog", "Watchdog-Neustarts", "Watchdog restarts"],
    ["towertorch.recovered", "Ein Container läuft wieder", "A container is running again"],
    ["towertorch.start_failed", "Fehlgeschlagene Starts", "Failed starts"],
    ["towertorch.schedule", "Zeitplan-Fehler", "Schedule errors"],
    ["towertorch.idle_stop", "Auto-Stop bei Leerlauf", "Auto-stop when idle"],
    ["towertorch.bandwidth", "Bandbreitenlimits, die nicht greifen", "Bandwidth limits that don't take effect"],
    ["towertorch.maintenance", "Zusammenfassung des Wartungsplans", "The maintenance plan's summary"]
  ];
  var NC_WORDS = {
    nc_add: ["Kanal hinzufügen", "Add a channel"],
    nc_add_hint: ["Wähle, wohin die Warnungen gehen. Ein Dienst lässt sich auch mehrmals hinzufügen, etwa für zwei Discord-Kanäle.", "Pick where the alerts go. A service can be added more than once, say for two Discord channels."],
    nc_services: ["Dienste", "Services"],
    nc_standards: ["E-Mail und Webhooks", "Email and webhooks"],
    nc_empty: ["Noch kein Kanal. Leg einen an, dann erreichen dich die Warnungen von TowerTorch, wo immer du bist.", "No channel yet. Add one, and TowerTorch's alerts reach you wherever you are."],
    nc_name: ["Name", "Name"],
    nc_name_hint: ["Steht über dem Kanal und im Log, wenn eine Warnung nicht ankommt.", "Shown above the channel and in the log when an alert does not get through."],
    nc_on: ["Benachrichtigen", "Notify"],
    nc_on_always: ["Alles", "Everything"],
    nc_on_failure: ["Nur Probleme", "Only problems"],
    nc_events: ["Was er schickt", "What it sends"],
    nc_events_hint: ["Hak an, worüber dieser Kanal dich informieren soll. Sind alle Kästchen angehakt, bekommt er auch, was TowerTorch später dazulernt.", "Tick what this channel should tell you about. With every box ticked, it also carries what TowerTorch adds later."],
    nc_off: ["Ausgeschaltet", "Switched off"],
    nc_no_address: ["Noch keine Adresse", "No address yet"],
    nc_saved: ["Gespeichert", "Saved"],
    nc_address: ["Adresse", "Address"],
    nc_token: ["Token", "Token"],
    nc_token_hint: ["Leer lassen, wenn die Adresse schon einen enthält.", "Leave it empty when the address already carries one."],
    nc_prio_fail: ["Priorität bei Problemen", "Priority of a problem"],
    nc_prio_ok: ["Priorität sonst", "Priority otherwise"],
    nc_method: ["Methode", "Method"],
    nc_headers: ["Header", "Headers"],
    nc_headers_hint: ["Einer pro Zeile, als Name: Wert.", "One per line, as Name: value."],
    nc_body: ["Inhalt", "Body"],
    nc_body_hint: ["Wird so gesendet, wie er dasteht. %%title%%, %%body%%, %%ok%%, %%time%% und %%link%% werden für jede Warnung eingesetzt.", "Sent as written. %%title%%, %%body%%, %%ok%%, %%time%% and %%link%% are filled in for each alert."],
    nc_smtp: ["E-Mail", "Email"],
    nc_smtp_hint: ["Schickt jede Warnung als reine Text-E-Mail über deinen Mailserver.", "Sends each alert as a plain-text email through your mail server."],
    nc_smtp_host: ["Mailserver", "Mail server"],
    nc_smtp_port: ["Port", "Port"],
    nc_smtp_tls: ["Verschlüsselung", "Encryption"],
    nc_tls_none: ["Keine", "None"],
    nc_smtp_user: ["Benutzername", "User name"],
    nc_smtp_password: ["Passwort", "Password"],
    nc_smtp_from: ["Von", "From"],
    nc_smtp_to: ["An", "To"],
    nc_smtp_to_hint: ["Mehrere Adressen werden durch Kommas getrennt.", "Several addresses are separated by commas."],
    nc_apprise_hint: ["Schickt an einen Apprise-API-Server, den du selbst betreibst. Er reicht die Warnung an jeden Dienst weiter, für den sein Schlüssel eingerichtet ist.", "Posts to an Apprise API server you run yourself, which passes the alert on to every service its key is set up for."],
    nc_apprise_urls: ["Apprise-Adressen", "Apprise addresses"],
    nc_apprise_urls_hint: ["Etwa tgram://... oder pover://..., durch Leerzeichen getrennt. Mit ihnen ist die Adresse oben der /notify-Endpunkt des Servers ohne Schlüssel.", "Such as tgram://... or pover://..., separated by spaces. With these, the address above is the server's /notify without a key."],
    nc_apprise_tags: ["Tags", "Tags"],
    nc_apprise_tags_hint: ["Nur die Dienste mit einem dieser Tags bekommen die Warnung. Leer schickt an alle.", "Only the services with one of these tags get the alert. Empty sends to all of them."],
    nc_matrix_hint: ["Schreibt in einen Raum, als das Konto, dem das Zugangstoken gehört. Dieses Konto muss im Raum sein.", "Posts into a room as the account the access token belongs to. That account has to be in the room."],
    nc_matrix_home: ["Matrix-Heimserver", "Matrix homeserver"],
    nc_matrix_room: ["Matrix-Raum", "Matrix room"],
    nc_matrix_token: ["Matrix-Zugangstoken", "Matrix access token"],
    nc_discord_hint: ["Schickt jede Warnung über die Webhook-Adresse in einen Discord-Kanal.", "Posts each alert to a Discord channel through its webhook address."],
    nc_slack_hint: ["Schickt jede Warnung über einen eingehenden Webhook in einen Slack-Kanal.", "Posts each alert to a Slack channel through an incoming webhook."],
    nc_ntfy_hint: ["Veröffentlicht jede Warnung in einem ntfy-Thema. Probleme kommen mit hoher Priorität.", "Publishes each alert to an ntfy topic. Problems arrive with high priority."],
    nc_gotify_hint: ["Schickt jede Warnung an deinen Gotify-Server. Probleme kommen mit höherer Priorität.", "Sends each alert to your Gotify server. Problems arrive with a higher priority."],
    nc_unraid_hint: ["Zeigt jede Warnung in Unraids eigenen Benachrichtigungen. Unraid gibt sie an alle Agenten weiter, die du dort eingerichtet hast.", "Shows each alert in Unraid's own notifications. Unraid passes it on to every agent you set up there."],
    nc_webhook: ["Webhook", "Webhook"],
    nc_webhook_hint: ["Schickt jede Warnung an eine Adresse deiner Wahl, mit der Methode, den Headern und dem Inhalt, die du festlegst.", "Sends each alert to an address of your choice, with the method, headers and body you set."],
    nc_hc_hint: ["Meldet sich bei einem Check von Healthchecks.io.", "Reports to a check on Healthchecks.io."],
    nc_test: ["Test senden", "Send a test"],
    nc_testing: ["Wird gesendet", "Sending"],
    nc_test_ok: ["Gesendet", "Sent"],
    nc_test_failed: ["Nicht gesendet", "Not sent"],
    nc_edit: ["Bearbeiten", "Edit"],
    nc_edit_title: ["Kanal bearbeiten", "Edit the channel"],
    nc_remove: ["Entfernen", "Remove"],
    nc_remove_ask: ["Wirklich entfernen?", "Really remove?"],
    nc_close: ["Schließen", "Close"],
    nc_cancel: ["Abbrechen", "Cancel"],
    nc_back: ["Zurück", "Back"],
    nc_save: ["Speichern", "Save"],
    nc_saved_line: ["Benachrichtigungen gespeichert", "Notifications saved"],
    nc_not_saved: ["Nicht gespeichert", "Not saved"],
    nc_fail_engine: ["TowerTorch ist gerade nicht erreichbar. Lade die Seite gleich noch einmal.", "TowerTorch can't be reached right now. Reload the page in a moment."],
    nc_fail_invalid: ["Etwas fehlt, oder eine Adresse ist keine.", "Something is missing, or an address is not one."],
    nc_fail_canceled: ["Der Test wurde abgebrochen.", "The test was cancelled."],
    nc_fail_dns: ["Der Name des Servers wurde nicht gefunden.", "The server's name could not be found."],
    nc_fail_refused: ["Der Server hat die Verbindung abgelehnt.", "The server refused the connection."],
    nc_fail_tls: ["Die sichere Verbindung ist gescheitert.", "The secure connection failed."],
    nc_fail_timeout: ["Keine Antwort innerhalb der Frist.", "No answer in time."],
    nc_fail_network: ["Das Netzwerk ist ausgefallen.", "The network failed."],
    nc_fail_auth: ["Der Server hat Token oder Anmeldung nicht angenommen.", "The server did not accept the token or the login."],
    nc_fail_not_found: ["Der Server kennt diese Adresse nicht.", "The server knows no such address."],
    nc_fail_redirect: ["Der Server hat die Warnung an eine andere Adresse weitergeleitet, dorthin wird nicht gefolgt.", "The server sent the alert on to another address, which is not followed."],
    nc_fail_rejected: ["Der Server hat die Warnung abgelehnt.", "The server turned the alert down."],
    nc_fail_rate_limited: ["Der Server bittet, vor der nächsten Warnung zu warten.", "The server asks to wait before the next alert."],
    nc_fail_server: ["Beim Server ist ein Fehler aufgetreten.", "The server ran into an error."],
    nc_fail_script: ["Das Benachrichtigungsskript von Unraid ist gescheitert.", "Unraid's notify script failed."],
    nc_fail_no_starttls: ["Der Mailserver bietet kein STARTTLS an.", "The mail server offers no STARTTLS."],
    nc_fail_missing_id: ["Dem Kanal fehlt seine Kennung.", "The channel has no id."],
    nc_fail_duplicate_id: ["Zwei Kanäle tragen dieselbe Kennung.", "Two channels share one id."],
    nc_fail_unknown_kind: ["Diesen Dienst kennt TowerTorch nicht.", "TowerTorch does not know this service."],
    nc_fail_bad_on: ["Wähle, worüber der Kanal benachrichtigt.", "Pick what the channel notifies about."],
    nc_fail_bad_attempts: ["So viele Versuche gehen nicht.", "That many tries are not possible."],
    nc_fail_bad_timeout: ["So lange kann ein Versuch nicht warten.", "A try cannot wait that long."],
    nc_fail_missing_settings: ["Dem Kanal fehlen seine Einstellungen.", "The channel's settings are missing."],
    nc_fail_missing_field: ["Ein Feld, das der Kanal braucht, ist noch leer.", "A field the channel needs is still empty."],
    nc_fail_bad_url: ["Eine Adresse stimmt so noch nicht.", "An address isn't quite right yet."],
    nc_fail_bad_template: ["Ein Platzhalter ist nicht geschlossen. Er steht zwischen zwei %%.", "A placeholder is not closed. It goes between two %%."],
    nc_fail_bad_header: ["Ein Header braucht einen Namen.", "A header needs a name."],
    nc_fail_bad_method: ["Die Methode kann POST, PUT oder GET sein.", "The method can be POST, PUT or GET."],
    nc_fail_bad_priority: ["Prioritäten gehen von 0 bis 10.", "Priorities go from 0 to 10."],
    nc_fail_bad_tls: ["Wähle eine der Verschlüsselungen.", "Pick one of the encryptions."],
    nc_fail_bad_port: ["Der Port ist eine Zahl von 1 bis 65535.", "The port is a number from 1 to 65535."]
  };
  var notifyEl = null;
  var notifyAdapter = {
    load: function () {
      return api("GET", "notify").then(function (d) {
        if (!d || !Array.isArray(d.channels)) throw { code: "engine" };
        return d.channels;
      }, function () { throw { code: "engine" }; });
    },
    // A list the engine cannot use comes back with the kit's problems, which the card puts under
    // their rows. A list it took is read back masked, as the card shows it from then on.
    save: function (list) {
      return api("PUT", "notify", { channels: list }).then(function (r) {
        if (!r || !r.ok) throw { code: "invalid", problems: (r && r.problems) || [] };
        return notifyAdapter.load();
      }, function () { throw { code: "engine" }; });
    },
    test: function (channel) {
      return api("POST", "notifytest", channel).then(function (r) { return { ok: !!(r && r.ok), code: r && r.code }; });
    }
  };
  function notifyCard() {
    if (!notifyEl && window.GlimNotifyCard) {
      var words = {};
      Object.keys(NC_WORDS).forEach(function (k) { words[k] = T(NC_WORDS[k][0], NC_WORDS[k][1]); });
      notifyEl = el("div", "tt-set-notify");
      window.GlimNotifyCard.mount(notifyEl, notifyAdapter, {
        t: words, lang: de ? "de" : "en", kinds: NC_KINDS, marks: window.GlimNotifyMarks, classes: { button: "tt-btn" },
        events: NC_EVENTS.map(function (e) { return { id: e[0], label: T(e[1], e[2]) }; }),
        saved: function (ok, text) { if (window.TTTheme && window.TTTheme.toast) window.TTTheme.toast(text, ok ? "ok" : "error"); }
      });
    }
    return notifyEl;
  }
  function loadNotifyHub() {
    return api("GET", "notifyhub").then(function (d) {
      notifyHub = !!(d && d.hub === true);
      var n = document.getElementById("tt-set-hubnote");
      if (n) n.hidden = !notifyHub;
    }).catch(function () {});
  }
  // Every tt.* write is mirrored into the engine config: localStorage is per origin, so without
  // this the toggles apply only to the origin they were set on.
  var uiSyncT = null, uiPending = {};
  (function () {
    try {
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
        try { if (!same && /^tt[a-z]*\./.test(String(k)) && k !== "tt.stateCache") { uiPending[k] = 1; clearTimeout(uiSyncT); uiSyncT = setTimeout(pushUISettings, 800); } } catch (e) {}
      };
    } catch (e) {}
    // removeItem is intercepted too, or a cleared key never reaches the engine's mirror and the
    // next adopt resurrects the old value. pushUISettings() already reads a missing local value as
    // "delete the server key"; this is what queues the key at all. docker.js and tt-theme.js carry
    // the same interception, and a page runs exactly one of the three.
    try {
      var protoRm = window.__ttNativeRemove || (window.__ttNativeRemove = Storage.prototype.removeItem);
      var origRm = function (k) { protoRm.call(localStorage, k); };
      window.__ttLSRemove = origRm;
      Storage.prototype.removeItem = function (k) {
        if (this !== localStorage) return protoRm.call(this, k);
        origRm(k);
        try { if (/^tt[a-z]*\./.test(String(k)) && k !== "tt.stateCache") { uiPending[k] = 1; clearTimeout(uiSyncT); uiSyncT = setTimeout(pushUISettings, 800); } } catch (e) {}
      };
    } catch (e) {}
    // the writes header.js made before this wrapper existed, see syncedSet() there
    var early = Object.keys(window.__ttLSEarly || {});
    early.forEach(function (k) { uiPending[k] = 1; });
    if (early.length) uiSyncT = setTimeout(pushUISettings, 800);
    delete window.__ttLSEarly;
  })();
  function collectUISettings() { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && /^tt[a-z]*\./.test(k) && k !== "tt.stateCache") o[k] = localStorage.getItem(k); } return o; }
  // Sends only the changed keys, which the engine merges into its copy, one push at a time and
  // inside the config lock, so it cannot race a card's own save. The keys a push carries stay
  // unsynced until its PUT has landed, so the adopt below cannot bring the old value back.
  var uiSending = {}, uiPushing = false, uiQueued = false;
  function pushUISettings() {
    if (uiPushing) { uiQueued = true; return; }
    var keys = Object.keys(uiPending); if (!keys.length) return;
    uiPushing = true;
    var body = {};
    keys.forEach(function (k) { uiSending[k] = 1; delete uiPending[k]; body[k] = localStorage.getItem(k); });
    var unsent = function () { keys.forEach(function (k) { uiPending[k] = 1; }); };
    withConfigLock(function () { return api("PUT", "uisettings", body); }).catch(unsent).then(function () {
      uiPushing = false; uiSending = {};
      if (uiQueued) { uiQueued = false; pushUISettings(); }
    });
  }
  // A write in the last moments before the page goes away would wait out the debounce and die
  // with the page. On pagehide what is still unsynced goes out
  // in one keepalive request that the engine merges into the config itself.
  window.addEventListener("pagehide", function () {
    var keys = Object.keys(uiPending).concat(Object.keys(uiSending));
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
  function uiUnsynced() { var o = {}; Object.keys(uiPending).concat(Object.keys(uiSending)).forEach(function (k) { o[k] = 1; }); return o; }
  function adoptUISettings(u, busy) {
    var changed = false, skip = uiUnsynced();
    Object.keys(busy || {}).forEach(function (k) { skip[k] = 1; });
    // The same migration on the other side of the sync: the engine's ui_settings is the source of
    // truth, so cleaning localStorage alone would let the next adopt restore the old key. The
    // palette moves across in the incoming map, the local copy is cleared, and _migrated tells the
    // loader to persist the cleaned config back to the engine.
    adoptUISettings._migrated = false;
    try {
      if (u && u["tt.flag"] && u["tt.rbpal"]) {
        if (!u["tt.flagpal"]) { u["tt.flagpal"] = u["tt.rbpal"]; delete u["tt.rbpal"]; adoptUISettings._migrated = true; }
        else if (u["tt.flagpal"] === u["tt.rbpal"]) { delete u["tt.rbpal"]; adoptUISettings._migrated = true; }
        // a differing rbpal is a genuine custom rainbow palette and stays
      }
    } catch (e0) {}
    if (adoptUISettings._migrated) { try { localStorage.removeItem("tt.rbpal"); } catch (e1) {} }
    try { Object.keys(u || {}).forEach(function (k) { if (/^tt[a-z]*\./.test(k) && k !== "tt.stateCache" && !skip[k] && localStorage.getItem(k) !== u[k]) { (window.__ttLS || localStorage.setItem.bind(localStorage))(k, u[k]); changed = true; } }); } catch (e) {}
    return changed;
  }
  function csrfToken() {
    try { return (typeof window.csrf_token !== "undefined" && window.csrf_token) || (document.querySelector('input[name="csrf_token"]') || {}).value || ((document.cookie || "").match(/csrf_token=([0-9A-Za-z]+)/) || [])[1] || ""; } catch (e) { return ""; }
  }
  function api(method, path, body, query) {
    var opts = { method: method, headers: { Accept: "application/json" } };
    var u = PROXY + "?path=" + encodeURIComponent(path) + (query ? "&" + new URLSearchParams(query) : "");
    var tk = csrfToken();
    if (method !== "GET") { // emhttp accepts the csrf_token in a form body only
      opts.headers["Content-Type"] = "application/x-www-form-urlencoded";
      opts.body = (tk ? "csrf_token=" + encodeURIComponent(tk) + "&" : "") + "data=" + encodeURIComponent(JSON.stringify(body != null ? body : {}));
    }
    return fetch(u, opts).then(function (r) {
      return r.text().then(function (tx) {
        var d = null; try { d = tx ? JSON.parse(tx) : null; } catch (e) {}
        if (!r.ok) { var err = new Error((d && d.error) || ("HTTP " + r.status)); err.status = r.status; err.code = d && d.error; throw err; }
        return d;
      });
    });
  }
  // The fortress card is GlimStone's, in the language T speaks. It is mounted once and carried
  // into every render, so a repaint keeps its state and an open window. Every step it takes also
  // refreshes the maintenance card, whose steps wait for the fortress.
  var fortressLang = de ? "de" : "en", fortressEl = null;
  function fortressTime(at) {
    var d = new Date(at);
    if (!at || isNaN(d)) return "";
    try { return d.toLocaleString(fortressLang, { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return d.toLocaleString(); }
  }
  // The card says what happened, and this line what it costs the maintenance plan meanwhile.
  function fortressHints(s) {
    s.hints = s.removedHere || s.phraseChanged ? [{ text: T("Bis dahin läuft der Wartungsplan ohne Sicherungen und Updates.", "Until then the maintenance plan runs without backups and updates."), tone: "warn" }] : [];
    return s;
  }
  function fortressStep(p) {
    return p.then(function (s) { if (window.TTMaint && window.TTMaint.refresh) window.TTMaint.refresh(); return fortressHints(s); });
  }
  var fortressAdapter = {
    // An engine that is down, or runs without a fortress, hides the card.
    load: function () { return api("GET", "fortress").then(fortressHints, function (e) { if (e.status === 404 || e.status === 502) return null; throw e; }); },
    join: function (words) { return fortressStep(api("POST", "fortressjoin", { phrase: words.join(" ") })); },
    leave: function () { return fortressStep(api("POST", "fortressleave", {})); },
    stepOut: function () { return fortressStep(api("POST", "fortressout", {})); },
    rejoin: function () { return fortressStep(api("POST", "fortressrejoin", {})); },
    remove: function (id) { return fortressStep(api("POST", "fortressremove", { id: id })); },
    status: function (id) {
      return api("GET", "fortressmember", null, { id: id, lang: fortressLang }).then(function (r) {
        var report = r.report;
        (report.next || []).forEach(function (n) { n.at = fortressTime(n.at); });
        return { report: report, log: (r.log || []).map(function (l) { return { at: fortressTime(l.at), level: l.level, text: l.text }; }) };
      });
    }
  };
  function fortressCard() {
    if (!fortressEl && window.GlimFortressCard) {
      fortressEl = el("div");
      window.GlimFortressCard.mount(fortressEl, fortressAdapter, { lang: fortressLang, app: { id: "towertorch", name: "TowerTorch" } });
      // The card comes unchanged from GlimStone and draws its empty state with a glyph, so the
      // gatehouse takes the glyph's place each time the card draws itself again.
      new MutationObserver(fortressPicture).observe(fortressEl, { childList: true, subtree: true });
    }
    return fortressEl;
  }
  function fortressPicture() {
    var g = fortressEl.querySelector('.glim-fc-empty[data-fortress="out"] > .glim-fc-g');
    if (!g || !window.TTPictures) return;
    var art = el("span", "glim-empty-art");
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = window.TTPictures.emptyArt.fortress;
    g.parentNode.replaceChild(art, g);
  }

  // Writes fields of Unraid's display settings the way its own form does: a post to update.php
  // with the form's #file and #section and the CSRF token, which merges them into dynamix.cfg. A
  // multipart body times out, hence URLSearchParams.
  function postDisplay(fields) {
    var fd = new URLSearchParams();
    fd.append("#file", "dynamix/dynamix.cfg"); fd.append("#section", "display"); fd.append("csrf_token", csrfToken());
    Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); });
    return fetch("/update.php", { method: "POST", body: fd, credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  // Loading the page renders more than once and every render reads the engine again, so a read in
  // flight or answered a moment ago is shared rather than sent again, and a read that fails is
  // tried once more before the page says the engine cannot be reached.
  var sharedReads = {};
  function apiRead(path) {
    var s = sharedReads[path];
    if (s && (!s.at || Date.now() - s.at < 3000)) return s.p;
    var entry = { at: 0 };
    entry.p = api("GET", path).catch(function () {
      return new Promise(function (res) { setTimeout(res, 600); }).then(function () { return api("GET", path); });
    }).then(function (d) { entry.at = Date.now(); return d; }, function (e) { if (sharedReads[path] === entry) delete sharedReads[path]; throw e; });
    sharedReads[path] = entry;
    return entry.p;
  }
  // Serialises the config read, modify and write, so two cards saving at nearly the same moment
  // cannot lose each other's field: each cycle waits for the previous one to settle.
  var cfgChain = Promise.resolve();
  function withConfigLock(fn) { var p = cfgChain.then(fn, fn); cfgChain = p.catch(function () {}); return p; }

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function glyph(name) { return window.TTTheme && window.TTTheme.glyph ? window.TTTheme.glyph(name) : ""; }
  function labelled(b, name, text) { if (window.TTTheme && window.TTTheme.labelled) window.TTTheme.labelled(b, name, text); else b.textContent = text; return b; }
  var cardN = 0;
  function card(title, sub) {
    var c = el("div", "tt-set-card");
    var h = el("div", "tt-set-h", title);
    if (sub) h.appendChild(infoIcon(sub)); // the explanation lives behind the bubble, never on the card
    c.appendChild(h); return c;
  }
  // A control that cannot act right now still answers a press, so it reads as unavailable rather
  // than broken: a shut row's control, a disabled choice and the line of a locked row shake, or
  // glow where nothing may move (TTTheme.deny). Bound on the root once, in the capture phase, so
  // the control's own handler never runs.
  function refuse(e) {
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    var t = e.target, hit = t && t.closest && (t.closest(".tt-set-disabled :is(.tt-seg, .tt-set-toggle, .tt-set-numwrap)") || t.closest("[aria-disabled=true]") || t.closest(".tt-set-locked .tt-set-lockby"));
    if (!hit || !root.contains(hit)) return;
    e.preventDefault(); e.stopPropagation();
    if (window.TTTheme && window.TTTheme.deny) window.TTTheme.deny(hit);
  }
  root.addEventListener("click", refuse, true);
  root.addEventListener("keydown", refuse, true);
  function elk(t) { var s = el("span", "tt-b-k"); s.textContent = t; return s; }
  function elv(t) { var s = el("span", "tt-b-v"); s.textContent = t; return s; }
  // The plugin's one info glyph, shared through tt-theme.js; this is the fallback for a page that
  // loads without it. Hover or keyboard focus shows the explanation in a bubble.
  function infoIcon(tip) { if (window.TTTheme && window.TTTheme.infoIcon) return window.TTTheme.infoIcon(tip); var s = el("span", "tt-info"); s.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.3" /><circle cx="8" cy="4.6" r="0.9" fill="currentColor" /><path d="M8 7v4.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" /></svg>'; if (tip) { s.setAttribute("data-tip", tip); s.setAttribute("aria-label", tip); } s.setAttribute("tabindex", "0"); return s; }
  // normalise a typed hex ("fcc419" / "#FCC419") to "#rrggbb", or "" if invalid.
  function normHex(s) { var v = String(s || "").trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = "#" + v; return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : ""; }

  // A badge-styled on/off toggle, built from a span rather than a button: Unraid's global button
  // CSS paints a border on it and limits the knob's travel.
  function toggle(on, onChange) {
    var t = el("span", "tt-set-toggle" + (on ? " tt-set-toggle-on" : ""));
    t.setAttribute("role", "switch"); t.setAttribute("tabindex", "0"); t.setAttribute("aria-checked", on ? "true" : "false");
    t.appendChild(el("span", "tt-set-knob"));
    function paint() { t.classList.toggle("tt-set-toggle-on", on); t.setAttribute("aria-checked", on ? "true" : "false"); }
    function flip() { on = !on; paint(); onChange(on); }
    t._setOn = function (v) { if (v === on) return; on = v; paint(); }; // a programmatic sync, which fires no onChange
    t.addEventListener("click", flip);
    t.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
    return t;
  }
  // A row that only acts while a switch above it is on is shut while that switch is off: its
  // controls leave the tab order and say so to a screen reader, and the sheet fades them and lets
  // no click through. A selector's chosen segment takes the tab stop back when the row opens.
  function setRowEnabled(row, on) {
    row.classList.toggle("tt-set-disabled", !on);
    Array.prototype.forEach.call(row.querySelectorAll(".tt-seg, .tt-set-toggle"), function (c) {
      if (on) c.removeAttribute("aria-disabled"); else c.setAttribute("aria-disabled", "true");
    });
    Array.prototype.forEach.call(row.querySelectorAll(".tt-set-toggle"), function (t) { t.setAttribute("tabindex", on ? "0" : "-1"); });
    Array.prototype.forEach.call(row.querySelectorAll(".tt-seg-btn"), function (b) { b.setAttribute("tabindex", on && b.classList.contains("tt-seg-on") ? "0" : "-1"); });
    Array.prototype.forEach.call(row.querySelectorAll("input"), function (i) { i.disabled = !on; });
  }
  // The flag palette has its own key, never the rainbow one, so the rainbow editor keeps its
  // colours and the engine paints flag colours only while flag mode is on.
  function applyFlag(f) {
    var n = ((window.TTTheme && window.TTTheme.RB) || PRESETS).length, pal = [];
    for (var k = 0; k < n; k++) pal.push(f.colors[k % f.colors.length]);
    set("tt.flag", f.code); set("tt.flagpal", JSON.stringify(pal));
  }
  // The colour mode lives in the two keys every area script reads, tt.rainbow for a palette and
  // tt.flagmode for a flag as that palette, so the mode needs no key of its own.
  function colorMode() {
    if (get("tt.rainbow", "0") !== "1") return "accent";
    return get("tt.flagmode", "0") === "1" ? "flag" : "rainbow";
  }
  function setColorMode(m) {
    set("tt.rainbow", m === "accent" ? "0" : "1");
    set("tt.flagmode", m === "flag" ? "1" : "0");
    var flags = window.TT_FLAGS || [];
    if (m !== "flag" || !flags.length) return;
    var code = get("tt.flag", "de"), pick = flags.filter(function (f) { return f.code === code; })[0] || flags.filter(function (f) { return f.code === "de"; })[0] || flags[0];
    applyFlag(pick);
  }
  // GlimStone's horizontal selector in its well styling, compact at the end of its row. An option
  // is [value, label, glyph, unavailable]. The arrows move the choice and the focus with it, as in
  // a radio group, and an unavailable choice stays in view and refuses the move. It keeps to one
  // row at every width, and fitStrip() decides how its segments give way.
  function modeSelector(opts, cur, onPick) {
    var box = el("div", "tt-seg tt-set-mode"); box.setAttribute("role", "radiogroup");
    var btns = opts.map(function (o) {
      var on = o[0] === cur, b = el("span", "tt-seg-btn" + (on ? " tt-seg-on" : ""));
      if (o[2]) b.appendChild(segGlyph(o[2]));
      b.appendChild(el("span", null, o[1]));
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on ? "true" : "false"); b.setAttribute("tabindex", on ? "0" : "-1");
      if (o[3]) b.setAttribute("aria-disabled", "true");
      b.addEventListener("click", function () { if (!o[3] && !b.classList.contains("tt-seg-on")) onPick(o[0]); });
      box.appendChild(b);
      return b;
    });
    box.addEventListener("keydown", function (e) {
      var at = btns.indexOf(document.activeElement), to = null;
      if (at < 0) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") to = at + 1;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = at - 1;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = btns.length - 1;
      if (to === null) return;
      e.preventDefault();
      to = Math.max(0, Math.min(btns.length - 1, to));
      if (opts[to][3]) { if (window.TTTheme && window.TTTheme.deny) window.TTTheme.deny(btns[to]); return; }
      if (to !== at) onPick(opts[to][0]);
    });
    watchStrip(box);
    return box;
  }
  // The labels first, then the glyphs alone where every segment has one, then labels cut short.
  // It measures from the labels each time, so a strip that has room again shows them again.
  function fitStrip(box) {
    var segs = Array.prototype.slice.call(box.children);
    box.classList.remove("tt-seg-glyphs", "tt-seg-cut");
    segs.forEach(function (b) { b.removeAttribute("data-tip"); });
    if (box.scrollWidth <= box.clientWidth + 1) return;
    box.classList.add(segs.every(function (b) { return b.querySelector(".tt-seg-ico"); }) ? "tt-seg-glyphs" : "tt-seg-cut");
    segs.forEach(function (b) { var l = b.querySelector("span"); if (l) b.setAttribute("data-tip", l.textContent); });
  }
  var stripWatch = window.ResizeObserver ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { var box = e.target.querySelector(":scope > .tt-set-mode"); if (box) fitStrip(box); });
  }) : null;
  // The row around the strip is watched rather than the strip, whose own width changes with the
  // way it gives way.
  function watchStrip(box) {
    if (!stripWatch) return;
    requestAnimationFrame(function () { if (box.parentNode) stripWatch.observe(box.parentNode); });
  }
  // The selector for a setting that stays on the page: the pick moves the badge and runs onChange.
  function segPicker(opts, cur, onChange) {
    var box = modeSelector(opts, cur, function (v) {
      Array.prototype.forEach.call(box.children, function (b, i) {
        var on = opts[i][0] === v;
        b.classList.toggle("tt-seg-on", on); b.setAttribute("aria-checked", on ? "true" : "false"); b.setAttribute("tabindex", on ? "0" : "-1");
        if (on) b.focus();
      });
      paintToggles();
      onChange(v);
    });
    return box;
  }
  // The one shape of a setting row: its name and (i) at the start, its control at the end.
  function inlineRow(labelText, help, control) {
    var row = el("div", "tt-set-row tt-set-inline"), lw = el("span", "tt-set-lblwrap");
    lw.appendChild(el("span", null, labelText)); lw.appendChild(infoIcon(help));
    row.appendChild(lw); row.appendChild(control);
    return row;
  }
  function toggleRow(labelText, help, on, onChange) { return inlineRow(labelText, help, toggle(on, onChange)); }
  // A tall control such as a colour field beside its name: the name and its bubble at the start of
  // the first line, the control at the row's end.
  function fieldRow(labelText, help, control) {
    var row = el("div", "tt-set-row tt-set-fieldrow"), rl = el("span", "tt-set-rl", labelText);
    if (help) rl.appendChild(infoIcon(help));
    row.appendChild(rl); row.appendChild(control);
    return row;
  }

  // A switch whose value has no effect is left out, and this line stands in its place: it names
  // what decides instead and jumps there.
  function lockRow(label, by, jumpLabel, onJump, help) {
    var end = el("span", "tt-set-colend");
    end.appendChild(el("span", "tt-set-lockby", by));
    end.appendChild(labelled(actionBtn("", "tt-btn tt-set-xbtn", onJump), "Gear", jumpLabel));
    var row = inlineRow(label, help, end);
    row.classList.add("tt-set-locked");
    return row;
  }

  // One logo preview for every card that has one. It runs the tabs' own icon pipeline, which
  // picks the treatment and may swap in a curated glyph, exactly as the area scripts do, so the
  // preview shows what the tab it previews will show. The badge is a real CSS box behind the
  // image, not an feFlood inside the filter, which fills the whole filter region and would ignore
  // the radius. `scope` is the pipeline's per-item scope, so a per-item pin shows up here too.
  function logoPreview(scope, fid) {
    var wrap = el("div", "tt-set-prev");
    var items = [];
    // The background and the tint are two independent pairs: the background draws the badge box
    // in its own colour, falling back to the tint colour and then the accent, while the tint
    // recolours the icon and has its own switch, so a badge alone never forces a recolour.
    // `adopt` is the master switch that hands both colours to the badges.
    var st = { bg: false, bgColor: "", tint: false, color: "", adopt: false, strength: 100, accent: "#FCC419", size: null };
    var bound = false;
    function C() { return window.TTTheme && window.TTTheme.icons; }
    function hex6(c) { c = String(c == null ? "" : c).trim(); return /^#[0-9a-f]{3}$/i.test(c) ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c; }
    function badgeBg() {
      if (/^#[0-9a-f]{6}$/i.test(st.bgColor)) return st.bgColor;
      if (/^#[0-9a-f]{6}$/i.test(st.color)) return st.color;
      return st.accent;
    }
    // A badge colour by position, as the tabs stamp one on each row: the rotating palette while
    // the rainbow is on, the accent otherwise.
    function badgeAt(i) { return window.TTTheme && window.TTTheme.rbColor ? window.TTTheme.rbColor(i, st.accent) : st.accent; }
    // The tile behind the i-th logo. Adopting, it takes the badge colour of its row.
    function tileBg(i) {
      if (!st.bg) return "";
      return st.adopt ? badgeAt(i) : badgeBg();
    }
    // The same ink contract as docker.js iconInk(): nothing while the tint is off. Adopting over a
    // tile, the black or white that reads on that tile; adopting without one, the badge colour
    // docker.js picks for its icons; otherwise the picked tint colour. A colour of its own is kept
    // off the surface colour, and a luminance tint outputs about half the target's luma, so that
    // path doubles the floor. badgeBg() stays the box's own colour and is never the icon's ink.
    function ink(forTint, i) {
      if (!st.tint) return "";
      if (st.adopt && st.bg) return hex6(idealText(tileBg(i)));
      var pick = hex6(st.adopt ? badgeAt(5) : st.color);
      if (!/^#[0-9a-f]{6}$/i.test(pick)) return "";
      var T = window.TTTheme;
      return (T && T.liftSurface) ? hex6(T.liftSurface(pick, st.accent, T.LUM_FLOOR * (forTint ? 2 : 1))) : pick;
    }
    function host(id) {
      var h = document.getElementById(id);
      if (!h) { h = document.createElement("div"); h.id = id; h.setAttribute("aria-hidden", "true"); h.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; document.body.appendChild(h); }
      return h;
    }
    // One filter per ink, since an adopted tile may want black ink beside white. The strength
    // blends either treatment back toward the original, as the VM tab does.
    function filterDef(id, hex, tint) {
      var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, vals;
      var s = Math.max(10, st.strength || 100) / 100, i = 1 - s;
      if (tint) {
        var row = function (c, ix) { var v = [0.2126 * c * s, 0.7152 * c * s, 0.0722 * c * s, 0, 0]; v[ix] += i; return v.join(" "); };
        vals = row(r, 0) + " " + row(g, 1) + " " + row(b, 2) + " 0 0 0 1 0";
      } else {
        var flat = function (c, ix) { var v = [0, 0, 0, 0, (c * s).toFixed(4)]; v[ix] = i.toFixed(4); return v.join(" "); };
        vals = flat(r, 0) + " " + flat(g, 1) + " " + flat(b, 2) + " 0 0 0 1 0";
      }
      return '<filter id="' + id + '" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="' + vals + '"/></filter>';
    }
    function radius() { return "var(--tt-radius-control)"; }   // the live logo tile is a tile
    function size() { return st.size || ({ s: "48px", m: "62px", l: "76px" })[get("tt.sgsize", "m")] || "62px"; }
    // A sample whose name starts with a font-icon prefix is a glyph, monochrome by construction:
    // it inks through the CSS colour and has no raster for a filter to work on.
    function add(src, name) {
      var tile = el("span", "tt-set-tile"), node;
      if (/^(fa-|icon-)/.test(src)) { node = el("i", (/^fa-/.test(src) ? "fa " : "") + src); }
      else { node = el("img"); node.alt = ""; node.src = src; node.onerror = function () { tile.style.display = "none"; }; }
      tile.appendChild(node); wrap.appendChild(tile);
      items.push({ tile: tile, node: node, name: name || "", glyph: node.tagName !== "IMG", src: src });
    }
    function paint() {
      var Ci = C(), rad = radius(), sz = size(), defs = {}, svg = "";
      function filter(hex, tint) {
        if (!hex) return "";
        var id = fid + (tint ? "-tint-" : "-flat-") + hex.slice(1);
        if (!defs[id]) { defs[id] = true; svg += filterDef(id, hex, tint); }
        return "url(#" + id + ")";
      }
      if (Ci) { var names = []; items.forEach(function (it) { if (it.name) names.push(it.name); }); if (names.length) Ci.want(names); }
      items.forEach(function (it, i) {
        it.tile.style.width = it.tile.style.height = sz;
        it.tile.style.borderRadius = rad;
        it.tile.style.background = tileBg(i);
        it.tile.classList.toggle("tt-set-tile-bg", !!st.bg);
        // The plan comes from the pipeline, never from a local guess, so an unknown icon falls
        // through to the safe treatment exactly as it does on the real tab.
        var plan = { treat: "tint", url: "" };
        if (Ci) {
          var res = it.name ? Ci.result(it.name) : null, kind = (res && res.kind !== "pending") ? res.kind : "";
          var spread = it.glyph ? 0 : Ci.spread(it.src);
          var p = Ci.plan(it.name ? Ci.mode(scope, it.name) : Ci.globalMode(), kind, spread, it.glyph ? null : Ci.tile(it.src), scope === "docker" && !!(res && res.own));
          plan = { treat: p.treat, tile: p.tile, url: (!it.glyph && it.name && (p.src === "glyph" || p.src === "color")) ? Ci.svgUrl(it.name) : "" };
        }
        if (it.glyph) {
          it.node.style.fontSize = "calc(" + sz + " * .46)";
          // ink() already answers the picked colour while the tint is on and nothing while it is
          // off, badge or no badge; branching on the badge here would colour the glyph regardless.
          it.node.style.color = plan.treat === "native" ? "" : ink(false, i);
          it.node.style.filter = "none";
        } else {
          var src = plan.url || it.src;
          if (it.node.getAttribute("src") !== src) it.node.src = src;
          it.node.style.filter = plan.treat === "native" ? "none" : plan.treat === "knock" ? (Ci.knock(ink(false, i), plan.tile, st.strength) || "none") : (filter(ink(plan.treat === "tint", i), plan.treat === "tint") || "none");
        }
      });
      host(fid + "-svg").innerHTML = svg ? '<svg xmlns="http://www.w3.org/2000/svg">' + svg + "</svg>" : "";
    }
    // A "pending" name is still being looked up by the engine's workers; the pipeline calls back
    // when an answer lands, so the preview upgrades itself exactly like a real tab row does.
    function bind() { if (bound) return; var Ci = C(); if (Ci && Ci.onResolved) { Ci.onResolved(paint); bound = true; } }
    return {
      el: wrap,
      add: function (src, name) { add(src, name); },
      clear: function () { items = []; wrap.innerHTML = ""; },
      count: function () { return items.length; },
      set: function (o) { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) st[k] = o[k]; bind(); paint(); },
      paint: paint
    };
  }

  // The one background and icon control pair, for every card that has one: the global logos card,
  // the Docker tab's own and every other area's. Each control has its own on/off key and its own
  // colour key, which is what keeps turning the background on from silently switching the icon
  // tint on with it, and the DOM for both is built exactly once.
  //   io.getBg()/setBg(bool)             the background on or off
  //   io.getBgColor()/setBgColor(hex)    its own colour; empty falls back
  //   io.getTint()/setTint(bool)         the icon tint on or off
  //   io.getColor()/setColor(hex)        its own colour
  //   io.getAdopt()/setAdopt(bool)       the master adopt toggle
  //   io.getAccent()                     this scope's accent, for the fallback
  //   io.onChange()                      called after any of those writes
  // It returns the handles a caller may still need, such as the strength slider, and a sync() that
  // repaints every row from the stored values, which an adopt flip on an area card needs.
  //
  // The adopt toggle is one switch, not one per control. Two would each have to resolve the tint
  // to a single flat hue, since the tint is one shared SVG filter for the whole page, so rainbow
  // mode would paint every logo the same colour. It takes over the colours only: the tile then
  // follows rainbow or the accent as any other badge does, per item, and the icon's ink becomes an
  // automatic black or white contrast against it, or the badge colour itself where no tile is
  // behind the icon. The two switches still decide whether there is a tile and whether the icons
  // are tinted, so they stay, and only the pickers give way to a line that says what decides. The
  // colour resolution itself lives on the read side in each area script.
  function logoToggles(into, io) {
    function bgColorEff() {
      var c = io.getBgColor(); if (/^#[0-9a-f]{6}$/i.test(c)) return c;
      var ic = io.getColor(); if (/^#[0-9a-f]{6}$/i.test(ic)) return ic;
      return /^#[0-9a-f]{6}$/i.test(io.getAccent()) ? io.getAccent() : "#FCC419";
    }
    // The master toggle is a global decision, so only the global card shows a switch for it. An
    // area card still reads getAdopt() to dim its colour pickers, it just has no row of its own;
    // that row is not built at all rather than built and hidden.
    var hideAdopt = !!io.hideAdoptRow;
    var adoptTg = null, adoptRow = null;
    if (!hideAdopt) {
      // the master toggle, first in the card and above every other row
      adoptTg = toggle(io.getAdopt(), function (v) { io.setAdopt(v); sync(); io.onChange(); });
      adoptRow = el("div", "tt-set-row tt-set-inline");
      var adoptLbl = el("span", "tt-set-lblwrap"); adoptLbl.appendChild(el("span", null, T("Badge-Farben übernehmen", "Use the badge colours")));
      adoptLbl.appendChild(infoIcon(T("An: Logo-Kacheln und eingefärbte Icons nehmen die Farben der Badges, also den Regenbogen pro Logo oder die Akzentfarbe. Auf einer Kachel wird das Icon schwarz oder weiß, je nachdem, was darauf lesbar ist. Die Schalter darunter bleiben: Sie entscheiden weiter, ob es Kacheln gibt und ob Icons eingefärbt werden. Nur die beiden Farbwähler entfallen.", "On: logo tiles and tinted icons take the badge colours, the rainbow per logo or the accent. On a tile the icon turns black or white, whichever reads on it. The switches below stay and still decide whether there are tiles and whether icons are tinted. Only the two colour pickers are hidden.")));
      adoptRow.appendChild(adoptLbl); adoptRow.appendChild(adoptTg);
    }

    var bgTg = toggle(io.getBg(), function (v) {
      io.setBg(v);
      if (v && !/^#[0-9a-f]{6}$/i.test(io.getBgColor())) { var seed = bgColorEff(); io.setBgColor(seed); bgPickRow._set(seed); }
      sync(); io.onChange();
    });
    var bgRow = el("div", "tt-set-row tt-set-inline"), bgLbl = el("span", "tt-set-lblwrap");
    bgLbl.appendChild(el("span", null, T("Logo-Kacheln", "Logo tiles")));
    bgLbl.appendChild(infoIcon(T("Stellt jedes Logo auf eine farbige Kachel. Aus: die Logos stehen frei.", "Puts every logo on a coloured tile. Off: the logos stand on their own.")));
    bgRow.appendChild(bgLbl); bgRow.appendChild(bgTg);
    var bgPickRow = colourField(io.getBgColor(), function (v) { io.setBgColor(v); sync(); io.onChange(); }, { fallback: bgColorEff() });
    var bgColRow = fieldRow(T("Kachelfarbe", "Tile colour"), T("Die Farbe der Kachel hinter jedem Logo. Leer nimmt die Icon-Farbe, sonst die Akzentfarbe.", "The colour of the tile behind each logo. Empty takes the icon colour, otherwise the accent."), bgPickRow);

    var tintTg = toggle(io.getTint(), function (v) {
      io.setTint(v);
      if (v && !/^#[0-9a-f]{6}$/i.test(io.getColor())) { var seed2 = tintPickRow._get(); io.setColor(seed2); tintPickRow._set(seed2); }
      sync(); io.onChange();
    });
    // The storage key and every name in the code stay as the tint.
    var tintRow = el("div", "tt-set-row tt-set-inline"), tintLbl = el("span", "tt-set-lblwrap");
    tintLbl.appendChild(el("span", null, T("Icons einfärben", "Tint icons")));
    tintLbl.appendChild(infoIcon(T("Färbt die Logos in einer Farbe ein. Wie das je Logo geschieht, entscheidet die Icon-Färbung. Aus: die Logos behalten ihre eigenen Farben.", "Tints the logos in one colour. Icon colouring decides how for each logo. Off: the logos keep their own colours.")));
    tintRow.appendChild(tintLbl); tintRow.appendChild(tintTg);
    var tintPickRow = colourField(io.getColor(), function (v) { io.setColor(v); sync(); io.onChange(); }, { fallback: /^#[0-9a-f]{6}$/i.test(io.getAccent()) ? io.getAccent() : "#FCC419" });
    var tintColRow = fieldRow(T("Icon-Farbe", "Icon colour"), T("Die Farbe, in der die Logos eingefärbt werden.", "The colour the logos are tinted in."), tintPickRow);

    var strRow = el("div", "tt-set-row"), strLbl = el("span", "tt-set-rl", T("Intensität", "Strength"));
    strLbl.appendChild(infoIcon(T("Wie stark die Einfärbung über dem Original liegt.", "How strongly the tint covers the original.")));
    strRow.appendChild(strLbl);
    var strInput = el("input"); strInput.type = "range"; strInput.min = "10"; strInput.max = "100"; strRow.appendChild(strInput);
    // On an area tab the global card decides; on the global card itself it is the badge colour.
    var colours = T("Kachel- und Icon-Farbe", "Tile and icon colour");
    var lockHelp = T("Solange „Badge-Farben übernehmen“ an ist, nehmen Kacheln und eingefärbte Icons die Farben der Badges.", "While “Use the badge colours” is on, tiles and tinted icons take the badge colours.");
    var lock = hideAdopt
      ? lockRow(colours, T("Folgt Allgemein", "Follows General"), T("Zu Logos & Icons", "Go to Logos & icons"), function () { jumpTo("general", T("Logos & Icons", "Logos & icons")); }, lockHelp)
      : lockRow(colours, T("Folgt den Badges", "Follows the badges"), T("Zu den Badges", "Go to Badges"), function () { jumpTo("general", T("Badges", "Badges")); }, lockHelp);

    function sync() {
      if (adoptTg) adoptTg._setOn(io.getAdopt());
      var adopting = io.getAdopt();
      bgTg._setOn(io.getBg());
      bgPickRow._set(io.getBgColor(), bgColorEff());
      tintTg._setOn(io.getTint());
      tintPickRow._set(io.getColor());
      // Adopting takes over the colours alone, so the pickers give way to the line that names
      // what decides and the switches stay. A picker or the strength under a switch that is off
      // has nothing to act on, and the strength only tunes the luminance tint.
      lock.hidden = !adopting || (!io.getBg() && !io.getTint());
      bgColRow.hidden = adopting || !io.getBg();
      tintColRow.hidden = adopting || !io.getTint();
      strRow.hidden = !io.getTint();
    }
    if (adoptRow) into.appendChild(adoptRow);
    into.appendChild(bgRow); into.appendChild(bgColRow);
    into.appendChild(tintRow); into.appendChild(tintColRow);
    into.appendChild(lock);
    into.appendChild(strRow);
    sync();
    return { sync: sync, strInput: strInput, bgToggle: bgTg, tintToggle: tintTg, adoptToggle: adoptTg };
  }

  // Real sample icons per area, for the previews. Fetching the native list pages cannot work:
  // all three ship an empty table body and fill it from their own jQuery after load, and fetch()
  // never executes a page's scripts, so the bytes it gets hold no icon at all. These are the same
  // row-fragment endpoints those pages call, plain server-rendered rows with the real icons in
  // them, identical by construction to what the live tab shows.
  // Three details in the parsing below:
  //  the VM endpoint answers the rows and a script separated by a NUL, and only the first part is
  //  markup; a bare row string handed to DOMParser is discarded, because the parser foster-parents
  //  a row with no table around it, so the fragment is wrapped first; and only the direct row
  //  children of that wrapper count, since a plugin's rendered README can carry its own tables
  //  and images. The plugin endpoint takes init=1 for the server-rendered icon markup and check=1
  //  to skip the remote version check, whose network path lives in the other branch.
  var ICON_SRC = {
    // The fragment carries the src the Docker tab itself renders, including Unraid's stand-in
    // image. Building a URL from the engine's container list instead is a guess, and it is wrong
    // for every container Unraid has no cached icon for: the file 404s and the row comes out as
    // a hole.
    docker: {
      url: "/plugins/dynamix.docker.manager/include/DockerContainers.php",
      cell: "td.ct-name",
      sels: ["span[id] > .img", "img.img", "img", "i.img"],
      name: function (cell) {
        var h = cell.querySelector("[onclick*='addDockerContainerContext']");
        var m = /addDockerContainerContext\('([^']+)'/.exec(h ? (h.getAttribute("onclick") || "") : "");
        return m ? m[1] : "";
      }
    },
    vm: {
      url: "/plugins/dynamix.vm.manager/include/VMMachines.php",
      cell: "td.vm-name",                                                     // a detail or disk row has no such cell and is skipped
      sels: ["span[id^='vm-'] > .img", "img.img", "img", "i.img"],            // the order vms.js uses
      // as vms.js does: a row's VM name is the first argument of its context handler
      name: function (cell) {
        var h = cell.querySelector("[onclick*='addVMContext']");
        var m = /addVMContext\('([^']+)'/.exec(h ? (h.getAttribute("onclick") || "") : "");
        return m ? m[1] : "";
      }
    },
    plugin: {
      url: "/plugins/dynamix.plugin.manager/include/ShowPlugins.php?init=1&check=1",
      cell: "td",
      sels: ["img.list", "i.list", "img", "i"],
      // as plugins.js does: the display name is the README heading in the description cell, with
      // the version cell's own id as the fallback.
      name: function (cell, row) {
        var tds = row.children; if (!tds || tds.length < 4) return "";
        var h = tds[1].querySelector("h1, h2, h3") || tds[1].querySelector("strong, b");
        return (h ? (h.textContent || "").trim() : String(tds[3].id || "").replace(/^vid-/, "")) || "";
      }
    }
  };
  // A disabled tab, no VMs or a slow box yields an empty list, and the caller shows its
  // "nothing to show" line rather than a broken row.
  function rowIcons(kind, max) {
    var cfg = ICON_SRC[kind];
    if (!cfg) return Promise.resolve([]);
    return fetch(cfg.url, { credentials: "same-origin" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (raw) {
      var out = [];
      if (!raw) return out;
      try {
        var rows = String(raw).split("\0")[0];
        var doc = new DOMParser().parseFromString("<table><tbody>" + rows + "</tbody></table>", "text/html");
        var tb = doc.querySelector("tbody");
        var lim = max || 4;
        Array.prototype.slice.call(tb ? tb.children : []).forEach(function (row) {
          if (out.length >= lim || row.tagName !== "TR") return;
          var cell = row.children && row.children[0];
          if (!cell || !cell.matches || !cell.matches(cfg.cell)) return;
          var n = null;
          for (var i = 0; i < cfg.sels.length && !n; i++) n = cell.querySelector(cfg.sels[i]);
          if (!n) return;
          var nm = ""; try { nm = cfg.name(cell, row) || ""; } catch (e2) {}
          if (n.tagName === "IMG") { var s = n.getAttribute("src") || ""; if (s) out.push({ src: s, name: nm }); }
          else { var cls = (n.getAttribute("class") || "").split(/\s+/).filter(function (c) { return /^(fa-|icon-)/.test(c); })[0]; if (cls) out.push({ src: cls, name: nm }); }
        });
      } catch (e) {}
      return out;
    }).catch(function () { return []; });
  }

  function render() {
    // Emptying the root shortens the page, and a layout read while it is rebuilt clamps the scroll
    // to the top, so the page is put back where it stood once the cards are in again.
    var keepY = window.scrollY;
    root.innerHTML = "";
    // The theming snapshot is re-read on every render: these are module-level variables read once
    // at load, and a setting change calls render(), so without this the page repaints from the
    // value it started with and a freshly flipped switch snaps back.
    accent = get("tt.accent", "#FCC419");
    rainbow = get("tt.rainbow", "0") === "1";
    iconcolor = get("tt.iconcolor", "");
    iconstrength = parseInt(get("tt.iconstrength", "100"), 10);
    root.classList.toggle("tt-rainbow", rainbow);
    root.style.setProperty("--tt-accent", accent);
    root.style.setProperty("--tt-accent-text", idealText(accent));

    // The settings search, which filters cards and rows across every tab, opens with "/" or from the
    // command palette and shows above the cards only while it is open.
    var setSearch = el("input", "tt-set-search"); setSearch.type = "search"; setSearch.placeholder = T("Einstellungen durchsuchen …", "Search settings …"); setSearch.spellcheck = false;
    var searchBadge = el("div", "tt-set-searchbadge");
    var searchIcon = el("span", "tt-set-searchicon"); searchIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M14 3.072a8 8 0 0 1 2.32 11.834l5.387 5.387a1 1 0 0 1 -1.414 1.414l-5.388 -5.387a8 8 0 1 1 -.905 -13.249" /></svg>';   // tabler filled/search
    searchBadge.appendChild(searchIcon); searchBadge.appendChild(setSearch);
    searchIcon.addEventListener("click", function (e) { e.stopPropagation(); var open = searchBadge.classList.toggle("tt-open"); if (open) { setSearch.focus(); } else { setSearch.value = ""; runFilter(""); } });
    // Escape clears the query first and puts the search away on a second press.
    setSearch.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (setSearch.value) { setSearch.value = ""; runFilter(""); } else { searchBadge.classList.remove("tt-open"); setSearch.blur(); }
    });
    // The search collapses again on a click beside it, clearing the query and resetting the filter
    // through an input event so the existing listener runs. Bound once, since render() re-enters.
    if (!window.__ttSetSearchDoc) {
      window.__ttSetSearchDoc = true;
      document.addEventListener("click", function (e) {
        var sb = document.querySelector(".tt-set-searchbadge.tt-open");
        if (sb && !sb.contains(e.target)) { sb.classList.remove("tt-open"); var si = sb.querySelector(".tt-set-search"); if (si && si.value) { si.value = ""; try { si.dispatchEvent(new Event("input", { bubbles: true })); } catch (e2) {} } }
      });
    }
    // "/" opens the search from anywhere on the page outside a field. Ctrl+K stays with header.js's
    // command palette, which takes it on every page and here offers this search first. Bound once,
    // since render() re-enters; it looks the badge up when the key is pressed.
    if (!window.__ttSetSearchKey) {
      window.__ttSetSearchKey = true;
      document.addEventListener("keydown", function (e) {
        if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target, tag = t && t.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
        var sb = document.querySelector("#tt-settings .tt-set-searchbadge"), si = sb && sb.querySelector(".tt-set-search");
        if (!si) return;
        e.preventDefault(); sb.classList.add("tt-open"); si.focus();
      });
    }

    // the header names the page, so Unraid's title strip would say it twice
    try { Array.prototype.slice.call(document.querySelectorAll("div.title")).forEach(function (tt) { tt.style.setProperty("display", "none", "important"); }); } catch (e9) {}
    // the section column and one wrap of cards per section
    var tabRow = el("nav", "tt-set-tabs");
    var wrap = el("div", "tt-set-wrap");
    var wrapPlugin = el("div", "tt-set-wrap"), wrapVms = el("div", "tt-set-wrap"), wrapHeader = el("div", "tt-set-wrap"), wrapShares = el("div", "tt-set-wrap");
    var wrapSettings = el("div", "tt-set-wrap");
    var wrapTools = el("div", "tt-set-wrap");   // Werkzeuge shares the /Settings grid config, since Unraid renders both landing pages alike
    var wrapFavorites = el("div", "tt-set-wrap");
    var wrapInfo = el("div", "tt-set-wrap");
    var wrapStart = el("div", "tt-set-wrap");
    var wrapMain = el("div", "tt-set-wrap");    // Allgemein, which also hosts the export and import card
    var wrapFortress = el("div", "tt-set-wrap");
    if (fortressCard()) wrapFortress.appendChild(fortressCard());
    // Each area's adopt key, "1" or unset while it follows the global badge colour and "0" once it
    // has a colour of its own, with that area's key prefix and the switches showing it.
    var ADOPT_PREF = { "tt.styleheader": "tth.", "tt.styleshares": "ttsh.", "tt.styledocker": "ttd.", "tt.styleplugin": "ttp.", "tt.stylevms": "ttv.", "tt.stylesettings": "tts.", "tt.styletools": "ttt.", "tt.stylefavorites": "ttf.", "tt.stylemain": "ttm." };
    var areaSync = {};      // each adopt key's colour lines and area cards, told when the key flips
    var styleCardSync = {}; // each adopt key's refresher, repainting an area card with the effective colour
    function syncAllStyleCards() { for (var k9 in styleCardSync) { try { styleCardSync[k9](); } catch (e9) {} } }
    // the global Logos & icons previews, repainted when a card elsewhere edits the global icon keys
    var repaintLogoPrevs = function () {};
    // The master theming switch. Off keeps the Docker orchestration functions and disables every
    // visual change. It defaults on, so an existing install is unchanged, and the tabs pick a
    // change up through their storage listeners or on the next load.
    var themingCard; // the first Allgemein card, which the backup section moves into
    (function () {
      var tc = card(T("Theming", "Theming"), T("Aus: nur die Docker-Funktionen von TowerTorch bleiben (Startplan, Abhängigkeiten, Health-Gate, Watchdog, Zeitpläne, Limits, Bandbreite, Auto-Stop bei Leerlauf). Das gesamte visuelle Theming, also Badges, Farben, Rainbow, Karten und die Umgestaltung aller Tabs, wird abgeschaltet.", "Off: only TowerTorch's Docker functions remain (start plan, dependencies, health gate, watchdog, schedules, limits, bandwidth, idle auto-stop). All visual theming, meaning badges, colours, rainbow, cards and every tab's restyling, is turned off."));
      tc.appendChild(toggleRow(T("Theming aktiv", "Theming on"), T("Schaltet das Aussehen von TowerTorch an oder aus, die Docker-Funktionen arbeiten weiter.", "Turns TowerTorch's look on or off, while the Docker functions keep working."), localStorage.getItem("tt.theming") !== "0", function (v) { set("tt.theming", v ? "1" : "0"); render(); syncHeaderBar(); syncSharesBar(); }));
      themingCard = tc;
      wrapMain.appendChild(tc);
    })();
    // The logo on Unraid's login page and, when switched on, beside the server name in the header.
    // The file goes to the flash through loginlogo.php, where both read it; without one they show
    // the TowerTorch mark.
    (function () {
      var LOGO_URL = "/plugins/towertorch/server/loginlogo.php";
      var end = el("span", "tt-set-colend"), prev = el("img", "tt-set-loginlogo"), pick = el("input");
      prev.alt = ""; prev.hidden = true; prev.style.maxHeight = "36px"; prev.style.maxWidth = "72px";
      pick.type = "file"; pick.accept = "image/png,image/jpeg,image/webp,image/svg+xml"; pick.hidden = true;
      var choose = labelled(el("button", "tt-btn tt-set-xbtn"), "Upload", T("Logo wählen", "Choose logo")); choose.type = "button";
      var clear = labelled(el("button", "tt-btn tt-set-xbtn"), "Trash", T("Entfernen", "Remove")); clear.type = "button"; clear.hidden = true;
      function show(info) {
        prev.hidden = !info || !info.has; clear.hidden = prev.hidden;
        if (info && info.has) prev.src = info.src;
      }
      function send(fields) {
        var form = new URLSearchParams(fields); form.append("csrf_token", csrfToken());   // multipart times out, see postDisplay
        return fetch(LOGO_URL, { method: "POST", body: form, credentials: "same-origin" })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (info) {
            show(info);
            set("tt.brand.logov", String(Date.now()));   // a new version in the header's image URL skips the cached logo
            syncHeaderBar();
          })
          .catch(function () { failed(null, T("Das Logo wurde nicht gespeichert. Erlaubt sind PNG, JPEG, WebP und SVG bis 1 MB.", "The logo was not saved. PNG, JPEG, WebP and SVG up to 1 MB are allowed.")); });
      }
      choose.addEventListener("click", function () { pick.click(); });
      pick.addEventListener("change", function () {
        if (!pick.files[0]) return;
        var reader = new FileReader();
        reader.onload = function () { send({ logo: String(reader.result).split(",")[1] || "" }); };
        reader.readAsDataURL(pick.files[0]); pick.value = "";
      });
      clear.addEventListener("click", function () { send({ clear: "1" }); });
      [prev, choose, clear, pick].forEach(function (n) { end.appendChild(n); });
      themingCard.appendChild(inlineRow(T("Logo", "Logo"), T("Das Bild über dem Servernamen auf Unraids Anmeldeseite. Im Kopfbereich steht es links vom Servernamen, wenn du es unter Servername einschaltest. Ohne eigenes Bild ist es das TowerTorch-Zeichen. Akzentfarbe und Form der Anmeldeseite folgen den Einstellungen hier, hell oder dunkel folgt Unraids Farbschema.", "The picture above the server name on Unraid's login page. In the header it sits left of the server name once you switch it on under Server name. Without your own, it is the TowerTorch mark. The login page's accent and shape follow the settings here, light or dark follows Unraid's colour theme."), end));
      fetch(LOGO_URL, { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(show).catch(function () {});
    })();
    // Unraid's display settings stay on Unraid's own page, which TowerTorch styles anyway, rather than
    // being mirrored field by field. The few controls kept here write the native setting itself
    // through postDisplay(), and the theme coupling reloads, since the native header only reads its
    // colours on load.
    if (typeof csrf_token !== "undefined") (function () {
      // The header colour pickers live on Unraid's own page too; this card keeps the quick link
      // and the theme coupling below.
      var postDisplayMulti = function (fields) {
        postDisplay(fields).then(function () { location.reload(); })
          .catch(function () { failed(null, T("Die Anzeige-Einstellung wurde nicht gespeichert.", "The display setting was not saved.")); });
      };
      // Matches the native header background and text colour to Unraid's active theme, read from
      // the theme's real body colour.
      function applyHdrAuto(live) {
        try {
          var bg = getComputedStyle(document.body).backgroundColor || "";
          var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (!m) return;
          var toHex = function (n) { return ("0" + (n & 255).toString(16)).slice(-2); };
          var bghex = toHex(+m[1]) + toHex(+m[2]) + toHex(+m[3]);
          var ink = idealText("#" + bghex).replace(/^#/, "");
          var fields = { header: ink, headermetacolor: ink, background: bghex };
          if (live) postDisplay(fields).catch(function () {}); else postDisplayMulti(fields);
        } catch (e9) {}
      }
      // The header rows sit in the Theming card rather than in a card of their own.
      var cCard = themingCard;
      (function () {
        // the label and its bubble on the left, a short button beside it on the right
        var r = el("div", "tt-set-row tt-set-inline");
        var rl = el("span", "tt-set-lblwrap");
        rl.appendChild(el("span", null, T("Native Anzeige-Seite", "Native display page")));
        rl.appendChild(infoIcon(T("Öffnet Unraids Anzeige-Einstellungen im TowerTorch-Stil. Dort liegen unter anderem die Kopfzeilen-Farben, das Banner und die Favoriten-Option.", "Opens Unraid's Display Settings in TowerTorch style, where the header colours, the banner and the favourites option live.")));
        r.appendChild(rl);
        var b = labelled(el("button", "tt-btn"), "Gear", T("Öffnen", "Open")); b.type = "button";
        b.style.marginLeft = "auto";   // flush right, like the switches in the rows around it
        b.addEventListener("click", function () { location.href = "/Settings/DisplaySettings"; });
        r.appendChild(b); cCard.appendChild(r);
        // Unraid's dark and light colour themes, switched in place: the theme sheet and the class
        // on <html> change at once and the display setting follows, so the page keeps its state.
        // The variant left behind is remembered, so a gray theme comes back as gray.
        var unraidTheme = function () {
          var m = /Theme--(black|gray|white|azure)/.exec(document.documentElement.className);
          return m ? m[1] : "black";
        };
        var swapTheme = function (from, to) {
          var sheet = document.querySelector('link[href*="/webGui/styles/themes/' + from + '.css"]');
          if (!sheet) return false;
          var fresh = sheet.cloneNode();
          fresh.href = sheet.href.replace("/themes/" + from + ".css", "/themes/" + to + ".css");
          fresh.addEventListener("load", function () { sheet.remove(); if (get("tt.hdrauto", "1") === "1" && !areaOn("tt.enable.header")) applyHdrAuto(true); });
          sheet.after(fresh);
          document.documentElement.classList.replace("Theme--" + from, "Theme--" + to);
          return true;
        };
        var darkRow = toggleRow(T("Dunkelmodus", "Dark mode"), T("Schaltet Unraids Farbschema zwischen dunkel und hell um und speichert es in den Anzeige-Einstellungen. Die Seite lädt nicht neu.", "Switches Unraid's colour theme between dark and light and saves it in the display settings. The page does not reload."), /^(black|gray)$/.test(unraidTheme()), function (v) {
          var back = function () { darkRow.querySelector(".tt-set-toggle")._setOn(!v); };
          var from = unraidTheme(), to = get("tt.theme." + (v ? "dark" : "light"), v ? "black" : "white");
          set("tt.theme." + (v ? "light" : "dark"), from);
          if (!swapTheme(from, to)) { back(); return failed(null, T("Das Farbschema wurde nicht gefunden.", "The colour theme sheet was not found.")); }
          syncOled();
          postDisplay({ theme: to }).catch(function () {
            swapTheme(to, from); back(); syncOled();
            failed(null, T("Die Anzeige-Einstellung wurde nicht gespeichert.", "The display setting was not saved."));
          });
        });
        cCard.appendChild(darkRow);
        // OLED puts the dark look on true black. It belongs to the screen, so it is kept on this
        // device under a key the engine's mirror leaves alone. Under a light theme the switch keeps
        // its state and its tab stop but refuses a press, and says why in its bubble and, on a
        // touch screen, in a line under the row.
        var oledWhy = T("Geht nur mit eingeschaltetem Dunkelmodus.", "Only works with dark mode on.");
        var oledRow = toggleRow("OLED", T("Echtes Schwarz für OLED- und AMOLED-Bildschirme, solange der Dunkelmodus an ist. Gilt nur für dieses Gerät.", "True black for OLED and AMOLED screens while dark mode is on. Applies to this device only."), get("towertorch.oled", "0") === "1", function (v) {
          set("towertorch.oled", v ? "1" : "0");
          if (v) document.documentElement.setAttribute("data-oled", ""); else document.documentElement.removeAttribute("data-oled");
        });
        oledRow.appendChild(el("span", "tt-set-why", oledWhy));
        var syncOled = function () {
          var dark = /^(black|gray)$/.test(unraidTheme()), tg = oledRow.querySelector(".tt-set-toggle");
          oledRow.classList.toggle("tt-set-refused", !dark);
          if (dark) { tg.removeAttribute("aria-disabled"); tg.removeAttribute("data-tip"); tg.removeAttribute("aria-description"); }
          else { tg.setAttribute("aria-disabled", "true"); tg.setAttribute("data-tip", oledWhy); tg.setAttribute("aria-description", oledWhy); }
        };
        syncOled();
        cCard.appendChild(oledRow);
        var arLabel = T("Kopf-Farben ans Thema koppeln", "Match header colours to the theme");
        var arHelp = T("An: die Kopfzeilen-Hintergrund- und Textfarbe folgen automatisch Unraids Farbschema, also dunkler Hintergrund mit heller Schrift beim dunklen Thema und umgekehrt. Wirkt, wenn TowerTorchs Kopfbereich aus ist.", "On: the header background and text colour follow Unraid's colour scheme automatically, dark background with light text on a dark theme and the reverse on a light one. Applies while TowerTorch's header area is off.");
        // TowerTorch's own header area paints over the native colours, so while it is on the
        // switch has nothing to show and the line says so.
        if (areaOn("tt.enable.header")) cCard.appendChild(lockRow(arLabel, T("Übermalt vom Kopfbereich", "Painted over by the header area"), T("Zu den Bereichen", "Go to Areas"), function () { jumpTo("general", T("Bereiche", "Areas")); }, arHelp));
        else cCard.appendChild(toggleRow(arLabel, arHelp, get("tt.hdrauto", "1") === "1", function (v) { set("tt.hdrauto", v ? "1" : "0"); if (v) applyHdrAuto(); }));
        // Apply the coupling once for a fresh default-on state. It only bites while the TowerTorch header
        // area is off, and the flag is set before the call, so the reload postDisplay triggers
        // cannot loop.
        try { if (get("tt.hdrauto", "1") === "1" && get("tt.hdrauto.done", "0") !== "1") { set("tt.hdrauto.done", "1"); applyHdrAuto(); } } catch (e9) {}
      })();
      // cCard is themingCard, already in the DOM, so re-appending it would reorder the cards. This
      // only keeps the favourites value in sync.
      fetch("/Settings/DisplaySettings", { credentials: "same-origin" }).then(function (r) { return r.text(); }).then(function (html) {
        try {
          var doc = new DOMParser().parseFromString(html, "text/html");
          var form = null;
          Array.prototype.forEach.call(doc.querySelectorAll("form"), function (f) { var s = f.querySelector('input[name="#section"]'); if (s && s.value === "display") form = f; });
          if (!form) return;
          var fav = form.querySelector('select[name="favorites"]'); if (fav) set("tt.hidefavtab", fav.value === "no" ? "1" : "0");
          try { if (window.ttFavGateSync) window.ttFavGateSync(); } catch (eG) {}   // the real native state is known now, so re-gate the Favoriten toggle
          syncHeaderBar();
        } catch (e9) {}
      }).catch(function () {});
    })();
    // Bereiche: enable/disable each area TowerTorch enhances
    (function () {
      var c = card(T("Bereiche", "Areas"), T("Aktiviere, welche Bereiche TowerTorch verschönert. Ein deaktivierter Bereich blendet seinen Tab hier sofort aus.", "Choose which areas TowerTorch enhances. Disabling an area hides its tab here immediately."));
      [
        ["tt.enable.main", T("Start", "Main"), "0", T("Gestaltet den Tab Start mit dem Array und seinen Laufwerken.", "Styles the Main tab with the array and its disks.")],
        ["tt.enable.header", T("Kopfbereich", "Header area"), "0", T("Gestaltet die Menüleiste, den Streifen darüber mit der Status-Insel und die Übersicht.", "Styles the menu bar, the strip above it with the status island, and the Dashboard.")],
        ["tt.enable.shares", T("Freigaben", "Shares"), "0", T("Gestaltet den Tab Freigaben mit den Benutzer- und Laufwerksfreigaben.", "Styles the Shares tab with the user and disk shares.")],
        ["tt.enable.docker", T("Docker", "Docker"), "1", T("Gestaltet den Docker-Tab und das Formular, in dem du einen Container anlegst oder änderst.", "Styles the Docker tab and the form where you add or edit a container.")],
        ["tt.enable.plugins", T("Plugins", "Plugins"), "1", T("Gestaltet den Plugins-Tab.", "Styles the Plugins tab.")],
        ["tt.enable.vms", T("VMs", "VMs"), "1", T("Gestaltet den VMs-Tab.", "Styles the VMs tab.")],
        ["tt.enable.settings", T("Einstellungen und Werkzeuge", "Settings and Tools"), "1", T("Gestaltet die Kacheln und Seiten unter Einstellungen und Werkzeuge.", "Styles the tiles and pages under Settings and Tools.")],
        ["tt.enable.favorites", T("Favoriten", "Favorites"), "1"]
      ].forEach(function (a) {
        var cur = localStorage.getItem(a[0]);
        if (a[0] === "tt.enable.favorites") {
          var row = el("div", "tt-set-row tt-set-inline");
          // The favourites area needs Unraid's own favourites, or there is no tab to enhance.
          // tt.hidefavtab mirrors the native "favorites=no", and the first switch here writes that
          // native setting itself: the Favorites tab comes and goes at once through header.js,
          // which hides it on tt.hidefavtab, so nothing needs a reload. While the native setting
          // is off the area switch has nothing to act on and stays out. ttFavGateSync checks
          // again once the fetch above knows the native state.
          var natRow = el("div", "tt-set-row tt-set-inline"), nlw = el("span", "tt-set-lblwrap");
          nlw.appendChild(el("span", null, T("Favoriten in Unraid", "Favourites in Unraid")));
          nlw.appendChild(infoIcon(T("Schaltet Unraids eigene Einstellung „Favoriten aktiviert“ (Einstellungen › Anzeige) sofort um. Aus blendet den Favoriten-Tab aus und nimmt die Herzen von den Kacheln unter Einstellungen und Werkzeuge.", "Switches Unraid's own setting “Favorites enabled” (Settings › Display Settings) right away. Off hides the Favorites tab and takes the hearts off the Settings and Tools tiles.")));
          natRow.appendChild(nlw);
          var natTgl = toggle(localStorage.getItem("tt.hidefavtab") !== "1", function (v) {
            set("tt.hidefavtab", v ? "0" : "1");
            if (v) localStorage.setItem("tt.enable.favorites", "1");
            favGate(true); syncHeaderBar();
            postDisplay({ favorites: v ? "yes" : "no" }).catch(function () {
              set("tt.hidefavtab", v ? "1" : "0"); natTgl._setOn(!v); favGate(true); syncHeaderBar();
              failed(natTgl, T("Unraids Favoriten-Einstellung wurde nicht gespeichert.", "Unraid's favourites setting was not saved."));
            });
          });
          natRow.appendChild(natTgl);
          var lw = el("span", "tt-set-lblwrap"); lw.appendChild(el("span", null, a[1])); row.appendChild(lw);
          lw.appendChild(infoIcon(T("Gestaltet den Favoriten-Tab im TowerTorch-Stil. Dafür müssen die Favoriten in Unraid an sein.", "Styles the Favorites tab in TowerTorch's look. Needs favourites turned on in Unraid.")));
          var favTgl = toggle(cur == null ? true : cur !== "0", function (v) { localStorage.setItem("tt.enable.favorites", v ? "1" : "0"); refreshTabs(); });
          row.appendChild(favTgl);
          var favGate = function (live) {
            var off = localStorage.getItem("tt.hidefavtab") === "1";
            natTgl._setOn(!off); row.hidden = off;
            favTgl._setOn(localStorage.getItem("tt.enable.favorites") !== "0");
            if (off && localStorage.getItem("tt.enable.favorites") !== "0") { localStorage.setItem("tt.enable.favorites", "0"); favTgl._setOn(false); }
            if (live) refreshTabs();
          };
          favGate(false);
          window.ttFavGateSync = function () { favGate(true); };
          c.appendChild(natRow); c.appendChild(row); return;
        }
        // The header area decides whether the Theming card's header colour switch shows.
        c.appendChild(toggleRow(a[1], a[3], cur == null ? a[2] !== "0" : cur !== "0", function (v) { localStorage.setItem(a[0], v ? "1" : "0"); if (a[0] === "tt.enable.header") render(); else refreshTabs(); }));
      });
      wrapMain.appendChild(c);
    })();
    // The motion level, GlimStone's off, subtle and wild. header.js stamps it on every page; this
    // page stamps it again on change so the choice shows at once. The OS reduce-motion setting
    // wins over every level, in the sheets.
    function motionLevel(v) { return window.TTTheme ? window.TTTheme.motionLevel(v) : (v === "off" || v === "0" ? "off" : v === "wild" || v === "2" ? "wild" : "subtle"); }
    function applyAnim() { document.documentElement.setAttribute("data-tt-motion", motionLevel(get("tt.anim", "subtle"))); }
    applyAnim();
    if (themingCard) {
      themingCard.appendChild(segRow(T("Bewegung", "Motion"),
        [["off", T("Aus", "Off"), "IconMotionOff"], ["subtle", T("Dezent", "Subtle"), "IconMotionSubtle"], ["wild", T("Wild", "Wild"), "IconMotionWild"]],
        motionLevel(get("tt.anim", "subtle")),
        function (v) { set("tt.anim", v); applyAnim(); },
        T("Aus: nichts bewegt sich. Dezent: kurze Übergänge und Einblendungen. Wild: kräftigere Effekte, etwa Hauptleisten-Tabs, die beim Überfahren hüpfen. Wenn im System „Bewegung reduzieren“ an ist, gilt das bei jeder Stufe.", "Off: nothing moves. Subtle: short transitions and fades. Wild: stronger effects, such as main-bar tabs that hop on hover. If the system is set to reduce motion, that wins at every level.")));
    }
    // The section order follows the main menu. header.js persists a drag-reordered menu, and this
    // reads it loosely: either shape is accepted, and anything else falls back to the order below.
    var NAVDEF = ["Start", "Favorites", "Freigaben", "Einstellungen", "Docker", "Plugins", "VMs", "Werkzeuge", "Stats", "Apps"];
    var navOrder = NAVDEF;
    try { var no9 = JSON.parse(get("tt.navorder.all", "null")); var arr9 = no9 && no9.left ? no9.left : no9; if (arr9 && arr9.length && typeof arr9.forEach === "function") navOrder = arr9; } catch (e9b) {}
    // The on-screen menu order comes first, so these sub-tabs mirror the main tabs exactly; the
    // persisted snapshot and the default above are only fallbacks.
    try {
      var liveToks9 = [];
      Array.prototype.forEach.call(document.querySelectorAll("#menu .nav-tile .nav-item:not(.util) > a[href]"), function (a9) {
        var h9 = (a9.getAttribute("href") || "").replace(/^\//, "").split(/[/?#]/)[0].toLowerCase();
        if (h9 && liveToks9.indexOf(h9) < 0) liveToks9.push(h9);
      });
      if (liveToks9.length >= 2) navOrder = liveToks9;
    } catch (e9x) {}
    // one normalised token per entry, so an href and a label compare equal
    var navToks = [];
    navOrder.forEach(function (k9) { navToks.push(String(k9).replace(/^\//, "").split(/[/?#]/)[0].toLowerCase()); });
    function navRank(aliases) { var best = -1; aliases.forEach(function (a9) { var i9 = navToks.indexOf(a9); if (i9 >= 0 && (best < 0 || i9 < best)) best = i9; }); return best; }
    // Allgemein comes first and Kopfbereich second, both chrome rather than menu tabs. The rest
    // follow the menu order, with anything missing from it keeping its relative order at the end.
    // Each section carries a stable id, which is what tt.settab persists.
    var SECS = [
      { id: "general", t: T("Allgemein", "General"), w: wrapMain, key: null },
      { id: "header", t: T("Kopfbereich", "Header area"), w: wrapHeader, key: "tt.enable.header" }
    ];
    [
      { id: "main", t: T("Start", "Main"), w: wrapStart, key: "tt.enable.main", tabs: ["start", "main"] },
      { id: "shares", t: T("Freigaben", "Shares"), w: wrapShares, key: "tt.enable.shares", tabs: ["freigaben", "shares"] },
      { id: "docker", t: T("Docker", "Docker"), w: wrap, key: "tt.enable.docker", tabs: ["docker"] },
      { id: "plugins", t: T("Plugins", "Plugins"), w: wrapPlugin, key: "tt.enable.plugins", tabs: ["plugins"] },
      { id: "vms", t: T("VMs", "VMs"), w: wrapVms, key: "tt.enable.vms", tabs: ["vms"] },
      { id: "settings", t: T("Einstellungen", "Settings"), w: wrapSettings, key: "tt.enable.settings", tabs: ["einstellungen", "settings"] },
      { id: "tools", t: T("Werkzeuge", "Tools"), w: wrapTools, key: "tt.enable.settings", tabs: ["werkzeuge", "tools"] },
      { id: "favorites", t: T("Favoriten", "Favorites"), w: wrapFavorites, key: "tt.enable.favorites", tabs: ["favorites", "favoriten"] }
    ].map(function (s9, i9) { return { s: s9, i: i9, r: navRank(s9.tabs) }; })
      .sort(function (a9, b9) { return (a9.r < 0 ? 1e9 + a9.i : a9.r) - (b9.r < 0 ? 1e9 + b9.i : b9.r) || a9.i - b9.i; })
      .forEach(function (d9) { SECS.push(d9.s); });
    // The fortress stands just above Info, as in every plugin.
    SECS.push({ id: "fortress", t: T("Festung", "Fortress"), w: wrapFortress, key: null });
    SECS.push({ id: "info", t: T("Info", "Info"), w: wrapInfo, key: null });   // GlimStone's Info tile comes last
    // Without cards the sections stand in these groups, the menu's areas in the middle.
    var SET_GROUPS = [
      { id: "tt", t: "TowerTorch", ids: ["general", "header"] },
      { id: "areas", t: T("Bereiche", "Areas") },
      { id: "more", t: T("Mehr", "More"), ids: ["fortress", "info"] }
    ];
    var NAV_NAME = "TowerTorch";
    var tabBtns = [], resetOrderRow = null;
    function areaOn(key) { if (!key) return true; var v = localStorage.getItem(key); return v == null ? !OFF_BY_DEFAULT[key] : v !== "0"; }
    function showSec(i) {
      if (!SECS[i] || !areaOn(SECS[i].key)) i = 0; // never land on a hidden section
      localStorage.setItem("tt.settab", SECS[i].id); // the id, not the index, or a menu reorder restores the wrong tab
      SECS.forEach(function (sc, j) {
        var on = j === i;
        sc.w.style.display = on ? "" : "none";
        tabBtns[j].classList.toggle("tt-set-tab-on", on);
        if (on) tabBtns[j].setAttribute("aria-current", "page"); else tabBtns[j].removeAttribute("aria-current");
        tabBtns[j].setAttribute("tabindex", on ? "0" : "-1");
      });
      paintSetTabs();
    }
    function phoneStep(list) { setRoot = list; if (list) body.setAttribute("data-root", ""); else body.removeAttribute("data-root"); }
    // A press opens the section, and on a phone its page takes the list's place.
    function openSec(i) { phoneStep(false); showSec(i); if (phoneNow()) window.scrollTo(0, 0); }
    // Opens a tab and brings one of its cards into view, for a row that names who decides its value.
    jumpTo = function (secId, cardTitle) {
      var ix = -1; SECS.forEach(function (sc, j) { if (sc.id === secId) ix = j; });
      if (ix < 0) return;
      if (setSearch.value) { setSearch.value = ""; searchBadge.classList.remove("tt-open"); restore(); }
      phoneStep(false);
      showSec(ix);
      var target = null;
      Array.prototype.forEach.call(SECS[ix].w.querySelectorAll(".tt-set-card > .tt-set-h"), function (h) { if (!target && (h.textContent || "").trim() === cardTitle) target = h.parentNode; });
      if (!target) return;
      try { target.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { target.scrollIntoView(); }
      var first = target.querySelector("[tabindex='0'], a[href], input, .tt-dsel-trigger");
      if (first) try { first.focus({ preventScroll: true }); } catch (e) {}
    };
    function shownTiles() { return Array.prototype.filter.call(tabRow.querySelectorAll(".tt-set-tab"), function (b) { return !b.hidden; }); }
    function navCards() { return tabRow.classList.contains("tt-set-tiles"); }
    // Every tile owns the rainbow position of its place in the column, which its fill shows once it
    // is chosen and its glyph under the pointer, and the banner takes the first. The sheet does the
    // painting from these vars. A chosen fill under the pointer steps toward the text, or away from
    // its ink where that step would cost the words their contrast, as the accent's own hover does.
    function paintSetTabs() {
      var rb = get("tt.rainbow", "0") === "1", rbC = (window.TTTheme && window.TTTheme.rbColor) || function (i, a) { return a; };
      var hovers = window.TTTheme && window.TTTheme.accentHovers, ramp = navCards() || !(window.TTTheme && window.TTTheme.lightTheme()) ? "dark" : "light";
      shownTiles().forEach(function (b, i) {
        if (rb) {
          var c = rbC(i, accent), h = hovers ? hovers(c)[ramp] : "";
          b.style.setProperty("--tt-rb-c", c); b.style.setProperty("--tt-rb-ct", idealText(c));
          b.style.setProperty("--tt-rb-ch", h || "color-mix(in srgb, " + c + " 85%, var(--tt-text))");
        } else { b.style.removeProperty("--tt-rb-c"); b.style.removeProperty("--tt-rb-ct"); b.style.removeProperty("--tt-rb-ch"); }
      });
      if (rb) hero.style.setProperty("--tt-hero-tint", rbC(0, accent)); else hero.style.removeProperty("--tt-hero-tint");
    }
    // A switched-off area loses its tile at once, and if its tab was open, Allgemein opens. A group
    // left with no tile goes with it.
    function refreshTabs() {
      var activeHidden = false;
      SECS.forEach(function (sc, j) {
        var on = areaOn(sc.key);
        tabBtns[j].hidden = !on;
        if (!on && tabBtns[j].classList.contains("tt-set-tab-on")) { activeHidden = true; sc.w.style.display = "none"; }
      });
      Array.prototype.forEach.call(tabRow.querySelectorAll(".tt-set-group"), function (g9) { g9.hidden = !g9.querySelector(".tt-set-tab:not([hidden])"); });
      if (activeHidden) showSec(0); else paintSetTabs();
    }
    function groupOf(id) { var g = "areas"; SET_GROUPS.forEach(function (g9) { if (g9.ids && g9.ids.indexOf(id) >= 0) g = g9.id; }); return g; }
    // GlimStone's settings navigation. With cards the tiles stand in one column in the person's
    // order; without cards they are rows under the group titles in the menu's order, and a stored
    // order waits until the layout is with cards again.
    function buildNav() {
      var cards = document.documentElement.getAttribute("data-tt-layout") !== "flat", own = SECS.map(function (sc) { return sc.id; });
      tabRow.className = "tt-set-tabs " + (cards ? "tt-set-tiles" : "tt-set-list");
      tabRow.textContent = "";
      if (cards) setNavOrder(own, storedSetOrder()).forEach(function (id) { tabRow.appendChild(tabBtns[own.indexOf(id)]); });
      else SET_GROUPS.forEach(function (g9) {
        var grp = tabRow.appendChild(el("div", "tt-set-group")), title = grp.appendChild(el("div", "tt-set-group-t", g9.t));
        title.id = "tt-set-group-" + g9.id;
        grp.setAttribute("role", "group"); grp.setAttribute("aria-labelledby", title.id);
        SECS.forEach(function (sc, j) { if (groupOf(sc.id) === g9.id) grp.appendChild(tabBtns[j]); });
      });
      tabBtns.forEach(function (b) { if (cards) b.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown"); else b.removeAttribute("aria-keyshortcuts"); });
      if (resetOrderRow) resetOrderRow.hidden = !setNavReordered(own, storedSetOrder());
      refreshTabs();
    }
    tabRow.setAttribute("aria-label", NAV_NAME);
    SECS.forEach(function (sc, i) {
      var b = el("button", "tt-set-tab"); b.type = "button";
      b.setAttribute("aria-label", sc.t);
      b.appendChild(tabGlyph(sc.id)); b.appendChild(el("span", "tt-set-tablbl", sc.t));
      var chev = b.appendChild(el("span", "tt-set-chev")); chev.setAttribute("aria-hidden", "true"); chev.innerHTML = glyph("Back");
      b.addEventListener("click", function () { openSec(i); });
      tabBtns.push(b);
    });
    // One tab stop with a roving tabindex: the arrows, Home and End move the focus along the column
    // and Enter, Space or a click opens the section. With cards Alt and an arrow move the tile.
    function navKey(e) {
      var shown = shownTiles(), at = shown.indexOf(document.activeElement), by = reorderStep(e), to = -1;
      if (at < 0) return;
      if (by) {
        if (!navCards()) return;
        e.preventDefault();
        if (at + by >= 0 && at + by < shown.length) moveTile(shown[at], at + by, true);
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowDown") to = Math.min(shown.length - 1, at + 1);
      else if (e.key === "ArrowUp") to = Math.max(0, at - 1);
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = shown.length - 1;
      if (to < 0) return;
      e.preventDefault();
      shown.forEach(function (b, j) { b.setAttribute("tabindex", j === to ? "0" : "-1"); });
      shown[to].focus();
    }
    tabRow.addEventListener("keydown", navKey);
    // Puts a tile at a place among the shown ones and keeps the new order. A move from the keyboard
    // keeps the focus on the tile and is said aloud.
    function moveTile(b, to, keyboard) {
      var own = SECS.map(function (sc) { return sc.id; }), sc = SECS[tabBtns.indexOf(b)];
      var next = moveSetTile(setNavOrder(own, storedSetOrder()), shownTiles().map(function (t) { return SECS[tabBtns.indexOf(t)].id; }), sc.id, to);
      if (!next) return;
      slideTiles(function () { saveSetOrder(own, next); buildNav(); });
      if (!keyboard) return;
      b.focus();
      say(setNavMoved(sc.t, to + 1, shownTiles().length));
    }
    // The tiles slide from where they were drawn into their new places.
    function slideTiles(change) {
      var tiles = shownTiles(), was = tiles.map(function (t) { return t.getBoundingClientRect().top; });
      tiles.forEach(function (t) { t.classList.add("tt-set-still"); t.style.translate = ""; });
      change();
      tiles.forEach(function (t, i) { var d = was[i] - t.getBoundingClientRect().top; t.style.translate = d ? "0 " + d + "px" : ""; });
      void tabRow.offsetHeight;
      tiles.forEach(function (t) { t.classList.remove("tt-set-still"); t.style.translate = ""; });
    }
    var navSay = el("div", "tt-set-say"); navSay.setAttribute("role", "status"); navSay.setAttribute("aria-live", "polite");
    function say(text) { navSay.textContent = text; }
    // GlimStone's reordering by dragging, with cards: a mouse lifts a tile once it has moved 4px with
    // the button down and a finger once it has rested 450ms. The held tile follows the pointer while
    // the others tremble and slide aside, Escape puts it back, and a drop opens nothing.
    var press = null, drag = null;
    function armDrag() {
      var tiles = shownTiles(), from = tiles.indexOf(press.item);
      if (from < 0) return;
      var boxes = tiles.map(function (t) { return { top: t.offsetTop, h: t.offsetHeight }; });
      drag = { item: press.item, from: from, to: from, boxes: boxes, step: boxes[1] ? boxes[1].top - boxes[0].top : boxes[0].h };
      tabRow.classList.add("tt-set-armed"); drag.item.classList.add("tt-set-lift");
      window.addEventListener("keydown", dragEscape, true);
      try { drag.item.setPointerCapture(press.id); } catch (e) {}
    }
    function followDrag(y) {
      var b = drag.boxes, at = b[drag.from], end = b[b.length - 1];
      var dy = Math.max(b[0].top - at.top, Math.min(y - press.y, end.top + end.h - at.top - at.h));
      drag.to = dragPlace(b, drag.from, dy);
      shownTiles().forEach(function (t, i) {
        if (t === drag.item) return;
        var s = dragShift(i, drag.from, drag.to, drag.step);
        t.style.translate = s ? "0 " + s + "px" : "";
      });
      drag.item.style.translate = "0 " + dy + "px";
    }
    function dropDrag(cancel) {
      var d = drag; drag = null;
      window.removeEventListener("keydown", dragEscape, true);
      tabRow.classList.remove("tt-set-armed"); d.item.classList.remove("tt-set-lift");
      if (cancel || d.to === d.from) slideTiles(function () {}); else moveTile(d.item, d.to, false);
    }
    function dragEscape(e) { if (e.key !== "Escape" || !drag) return; e.preventDefault(); e.stopPropagation(); press = null; dropDrag(true); }
    function endPress(e, cancel) {
      if (!press || e.pointerId !== press.id) return;
      clearTimeout(press.timer); press = null;
      if (!drag) return;
      if (!cancel) {
        var stop = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
        tabRow.addEventListener("click", stop, true);
        setTimeout(function () { tabRow.removeEventListener("click", stop, true); }, 0);
      }
      dropDrag(cancel);
    }
    tabRow.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || drag || !navCards()) return;
      var t = e.target && e.target.closest ? e.target.closest(".tt-set-tab") : null;
      if (!t || t.parentNode !== tabRow) return;
      press = { id: e.pointerId, touch: e.pointerType !== "mouse", x: e.clientX, y: e.clientY, item: t };
      if (press.touch) press.timer = setTimeout(armDrag, 450);
    });
    tabRow.addEventListener("pointermove", function (e) {
      if (!press || e.pointerId !== press.id) return;
      if (drag) { followDrag(e.clientY); return; }
      var far = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (press.touch && far > 8) { clearTimeout(press.timer); press = null; }
      else if (!press.touch && far > 4) { armDrag(); if (drag) followDrag(e.clientY); }
    });
    tabRow.addEventListener("pointerup", function (e) { endPress(e, false); });
    tabRow.addEventListener("pointercancel", function (e) { endPress(e, true); });
    // A finger that has lifted a tile moves the tile, not the page, and a long press opens no menu.
    tabRow.addEventListener("touchmove", function (e) { if (drag) e.preventDefault(); }, { passive: false });
    tabRow.addEventListener("contextmenu", function (e) { if (drag || (press && press.touch)) e.preventDefault(); });
    // Between a phone and 1024px the column shows the glyphs alone, and each name moves into its
    // bubble.
    window.__ttSetTabTips = function () {
      var narrow = window.matchMedia && window.matchMedia("(min-width: 601px) and (max-width: 1023px)").matches;
      tabBtns.forEach(function (b, i) { if (narrow) b.setAttribute("data-tip", SECS[i].t); else b.removeAttribute("data-tip"); });
    };
    window.__ttSetTabTips();
    if (!window.__ttSetTabTipsBound && window.matchMedia) {
      window.__ttSetTabTipsBound = true;
      var narrowMq = window.matchMedia("(min-width: 601px) and (max-width: 1023px)");
      var onNarrow = function () { window.__ttSetTabTips(); };
      if (narrowMq.addEventListener) narrowMq.addEventListener("change", onNarrow); else narrowMq.addListener(onNarrow);
    }
    var hero = el("div", "tt-hero"), heroLogo = el("img", "tt-hero-logo"), heroText = el("div", "tt-hero-text");
    hero.innerHTML = '<span class="tt-hero-mark" aria-hidden="true"></span>';
    heroLogo.src = "/plugins/towertorch/images/towertorch.png"; heroLogo.alt = "";
    hero.appendChild(heroLogo);
    heroText.appendChild(el("h1", "tt-hero-name", "TowerTorch"));
    heroText.appendChild(el("p", "tt-hero-claim", "Your server's UI on fire. Your disks stay cool."));
    hero.appendChild(heroText);
    root.appendChild(hero);
    var body = el("div", "tt-set-body"), main = el("div", "tt-set-main");
    body.appendChild(tabRow); body.appendChild(main); body.appendChild(navSay);
    root.appendChild(body);
    buildNav();
    // On a phone the page opens on the list of sections, and a render keeps the step that shows.
    if (setRoot === null) setRoot = phoneNow();
    phoneStep(setRoot);
    alignSetTabs(); // indent the page to the first main-menu tab
    var back = el("button", "tt-set-back"); back.type = "button";
    back.innerHTML = glyph("Back"); back.appendChild(el("span", null, NAV_NAME));
    back.addEventListener("click", function () { phoneStep(true); window.scrollTo(0, 0); var on = tabRow.querySelector(".tt-set-tab-on"); if (on) on.focus({ preventScroll: true }); });
    main.appendChild(back);
    main.appendChild(searchBadge);
    [wrapMain, wrapStart, wrapHeader, wrapShares, wrap, wrapPlugin, wrapVms, wrapSettings, wrapTools, wrapFavorites, wrapFortress, wrapInfo].forEach(function (w) { main.appendChild(w); });

    var c1 = card(T("Badges", "Badges"), T("Akzentfarbe und Farbmodus der Badges und der Grundton der Flächen.", "Accent colour and colour mode of the badges, and the ground tone of the surfaces."));
    // One colour mode at a time, and below the selector only the controls of the chosen one.
    var mode = colorMode();
    var modes = [["accent", T("Akzent", "Accent"), "IconAccent"], ["rainbow", T("Regenbogen", "Rainbow"), "IconRainbow"]];
    if (window.TT_FLAGS && window.TT_FLAGS.length) modes.push(["flag", T("Flagge", "Flag"), "IconFlag"]);
    var modeRow = el("div", "tt-set-row tt-set-inline tt-set-colourmode");
    var modeLbl = el("span", "tt-set-lblwrap");
    modeLbl.appendChild(el("span", null, T("Farbmodus", "Colour mode")));
    modeLbl.appendChild(infoIcon(T("Akzent: alles in einer Farbe. Regenbogen: jedes Badge nimmt eine Farbe aus der Palette. Flagge: die Palette sind die Farben eines Landes.", "Accent: everything in one colour. Rainbow: every badge takes a colour from the palette. Flag: the palette is a country's colours.")));
    modeRow.appendChild(modeLbl);
    modeRow.appendChild(modeSelector(modes, mode, function (m) {
      setColorMode(m); render(); syncHeaderBar(); syncSharesBar();
      var on = root.querySelector(".tt-set-colourmode .tt-seg-on"); if (on) on.focus({ preventScroll: true });
    }));
    c1.appendChild(modeRow);
    // GlimStone's accent row. The handler pushes the new colour onto the live bars as well: the
    // header and the shares area own isolated vars, so writing --tt-accent here alone would leave
    // them until the next reload. The logo previews fall back to the accent for their tiles and
    // ink, so they repaint with it.
    var accentRow = hueChoice(T("Akzentfarbe", "Accent colour"), presetChoices(), normHex(accent) || "#fcc419", function () { return accent; }, function (v) { accent = v; set("tt.accent", v); root.style.setProperty("--tt-accent", v); root.style.setProperty("--tt-accent-text", idealText(v)); if (window.TTTheme && window.TTTheme.paintAccentInks) window.TTTheme.paintAccentInks(root.style, v); paintPrev(); syncAllStyleCards(); repaintLogoPrevs(); tintPrev(); syncHeaderBar(); syncSharesBar(); });
    if (mode === "accent") c1.appendChild(inlineRow(T("Akzentfarbe", "Accent colour"), T("Die Farbe aller Badges, Schalter und Knöpfe im Farbmodus Akzent.", "The colour of every badge, switch and button in the Accent colour mode."), accentRow)).classList.add("tt-set-accent");
    // on: every reload deals a fresh colour mapping; off: the colours stay put
    var rrot = el("div", "tt-set-row tt-set-inline");
    var rrotL = el("span", "tt-set-lblwrap");
    rrotL.appendChild(el("span", null, T("Automatische Farbenrotation", "Automatic colour rotation")));
    rrotL.appendChild(infoIcon(T("Mischt die Rainbow-Farben bei jedem Neuladen der Seite neu durch, statt die Reihenfolge fest zu lassen.", "Reshuffles the rainbow colours on every page reload instead of keeping the order fixed.")));
    rrot.appendChild(rrotL);
    rrot.appendChild(toggle(get("tt.rainbowrot", "1") !== "0", function (v) { set("tt.rainbowrot", v ? "1" : "0"); syncHeaderBar(); syncSharesBar(); }));
    // Every palette colour is editable: clicking a swatch marks it and opens the colour field below
    // it for that place. The palette is stored as JSON in tt.rbpal, which the Docker tab reads live.
    var RBDEF = (window.TTTheme && window.TTTheme.RB) || ["#FF8389", "#FF832B", "#FCC419", "#6FDC8C", "#3DDBD9", "#1D99F3", "#BE95FF", "#FF7EB6"]; // the shared palette, or the swatches and the live UI disagree
    var rbpal = null; try { rbpal = JSON.parse(get("tt.rbpal", "null")); } catch (e) { rbpal = null; }
    if (!rbpal || rbpal.length !== RBDEF.length) rbpal = RBDEF.slice();
    var rbrow = el("div", "tt-set-swatches tt-fill"), rbIdx = -1;
    var rbPick = colourField(rbpal[0], function (v) {   // its own key, so editing it never touches the flag palette
      if (rbIdx < 0) return;
      var sw = rbrow.children[rbIdx];
      rbpal[rbIdx] = v; sw.style.background = v; sw.setAttribute("data-tip", v); swMark(sw, true, v);
      set("tt.rbpal", JSON.stringify(rbpal)); syncHeaderBar(); syncSharesBar();
      // everything on this page that wears a palette colour, previews, switches and badges alike
      paintPrev(); paintToggles(); paintCardHeads(); paintSetTabs(); repaintLogoPrevs(); tintPrev();
    });
    rbPick.hidden = true;
    rbpal.forEach(function (cx, ix) {
      var sw = actionBtn("", "tt-set-sw", function () {
        rbIdx = ix; rbPick.hidden = false; rbPick._set(rbpal[ix]);
        Array.prototype.forEach.call(rbrow.querySelectorAll(".tt-set-sw"), function (o, j) { swMark(o, j === ix, rbpal[j]); });
      });
      sw.style.background = cx; sw.setAttribute("data-tip", cx); sw.setAttribute("aria-label", cx);
      rbrow.appendChild(sw);
    });
    // a reset glyph right of the swatches, the same size as one of them
    var rbReset = el("span", "tt-set-ibtn");
    rbReset.setAttribute("data-tip", T("Farben zurücksetzen", "Reset colours"));
    rbReset.innerHTML = glyph("Refresh");
    rbReset.addEventListener("click", function () { del("tt.rbpal"); render(); syncHeaderBar(); syncSharesBar(); });
    rbrow.appendChild(rbReset);
    var rbCol = el("div", "tt-set-pickrow"); rbCol.appendChild(rbrow); rbCol.appendChild(rbPick);
    if (mode === "rainbow") { c1.appendChild(rrot); c1.appendChild(fieldRow(T("Palette", "Palette"), T("Ein Klick auf eine Farbe öffnet darunter den Farbwähler für diesen Platz der Palette.", "Clicking a colour opens the colour picker for that place in the palette below it."), rbCol)); }
    // In flag mode a country's colours become the active palette, cycled to fill every slot, and
    // drive the same engine. The picker searches
    // by name and shows real flag images; an emoji flag renders as two letter boxes on Windows.
    if (window.TT_FLAGS && window.TT_FLAGS.length) {
      var FLAG_BASE = "/plugins/towertorch/images/flags/";
      // The bundled SVG shows the country's actual pattern, and a code with no SVG falls back to
      // the colour-stripe swatch.
      var flagImg = function (f9, big) {
        var im = document.createElement("img");
        im.className = "tt-flag-img" + (big ? " tt-flag-img-lg" : "");
        im.src = FLAG_BASE + f9.code + ".svg"; im.alt = f9.name_de; im.loading = "lazy"; im.draggable = false;
        im.onerror = function () { try { if (im.parentNode) im.parentNode.replaceChild(flagSwatch(f9.colors, big), im); } catch (e9) {} };
        return im;
      };
      var flagSwatch = function (colors, big) {
        var s = el("span", "tt-flag-sw" + (big ? " tt-flag-sw-lg" : "")); var n = colors.length, stops = [];
        for (var i9 = 0; i9 < n; i9++) { stops.push(colors[i9] + " " + Math.round(i9 / n * 100) + "% " + Math.round((i9 + 1) / n * 100) + "%"); }
        s.style.background = "linear-gradient(to bottom, " + stops.join(", ") + ")"; return s;
      };
      var curFlag = function () { var c9 = get("tt.flag", ""); for (var j9 = 0; j9 < window.TT_FLAGS.length; j9++) if (window.TT_FLAGS[j9].code === c9) return window.TT_FLAGS[j9]; return null; };
      var fr = el("div", "tt-set-row tt-flag-row"), frl = el("span", "tt-set-rl", T("Land", "Country"));
      frl.appendChild(infoIcon(T("Die Farben der Flagge werden zur Palette, der Reihe nach wiederholt, bis alle acht Plätze belegt sind.", "The flag's colours become the palette, repeated in order until all eight places are filled.")));
      fr.appendChild(frl);
      if (mode === "flag") c1.appendChild(fr);
      // A picker of its own, since a native select cannot show flag images: a real flag, the name,
      // and a search over both.
      var picker = el("div", "tt-flag-picker");
      var trigger = el("div", "tt-flag-trigger"); trigger.setAttribute("tabindex", "0");
      // the trigger reads as a button, with no caret
      var renderTrigger = function () { trigger.innerHTML = ""; var f0 = curFlag(); if (f0) { trigger.appendChild(flagImg(f0)); trigger.appendChild(el("span", "tt-flag-name", f0.name_de)); } else trigger.appendChild(el("span", "tt-flag-name", T("Land wählen", "Choose a country"))); };
      renderTrigger();
      var panel = el("div", "tt-flag-panel"); panel.style.display = "none";
      var search = el("input", "tt-flag-search"); search.type = "text"; search.placeholder = T("Suchen…", "Search…"); search.spellcheck = false; panel.appendChild(search);
      var list = el("div", "tt-flag-list");
      var buildList = function (q) {
        list.innerHTML = ""; q = (q || "").toLowerCase();
        window.TT_FLAGS.forEach(function (f0) {
          if (q && f0.name_de.toLowerCase().indexOf(q) < 0 && f0.name.toLowerCase().indexOf(q) < 0 && f0.code.indexOf(q) < 0) return;
          var row = el("div", "tt-flag-item"); row.appendChild(flagImg(f0)); row.appendChild(el("span", "tt-flag-name", f0.name_de));
          row.addEventListener("click", function () { applyFlag(f0); render(); syncHeaderBar(); syncSharesBar(); });
          list.appendChild(row);
        });
      };
      buildList(""); panel.appendChild(list);
      search.addEventListener("input", function () { buildList(search.value); });
      var openPanel = function () {
        panel.style.display = ""; search.value = ""; buildList("");
        // Pinning the panel fixed at the trigger escapes the card's overflow clip, and capping the
        // list to the room below it keeps the whole country list scrollable.
        try {
          var r = trigger.getBoundingClientRect();
          panel.style.position = "fixed"; panel.style.left = Math.round(r.left) + "px"; panel.style.top = Math.round(r.bottom + 4) + "px"; panel.style.right = "auto"; panel.style.width = Math.round(r.width) + "px";
          list.style.maxHeight = Math.max(140, Math.min(300, window.innerHeight - r.bottom - 68)) + "px";
        } catch (e8) {}
        try { search.focus(); } catch (e9) {}
        var closer = function (e9) { if (!picker.contains(e9.target)) { panel.style.display = "none"; document.removeEventListener("click", closer, true); } };
        setTimeout(function () { document.addEventListener("click", closer, true); }, 0);   // removes itself, so it cannot leak across a render
      };
      var closePanel = function () { panel.style.display = "none"; try { trigger.focus(); } catch (e9) {} };
      trigger.addEventListener("click", function () { if (panel.style.display !== "none") panel.style.display = "none"; else openPanel(); });
      // The country picker is a closed field standing for one value, so it wheel-steps like the
      // other selection fields. It has no <select> behind it, so tt-theme.js's shared handler
      // cannot serve it and the step is spelled out here against the same list the panel uses,
      // clamped at both ends. The commit is the click path's, but the full render is debounced: it
      // rebuilds the page, which would tear the element out from under the cursor on every notch.
      var flagRenderT = null;
      trigger.addEventListener("wheel", function (e9) {
        if (e9.ctrlKey || e9.metaKey || e9.altKey) return;
        if (panel.style.display !== "none") return;                 // an open panel scrolls its own list
        var d9 = e9.deltaY || e9.deltaX; if (!d9) return;
        var list9 = window.TT_FLAGS, cur9 = get("tt.flag", ""), ix9 = -1;
        for (var j9 = 0; j9 < list9.length; j9++) if (list9[j9].code === cur9) { ix9 = j9; break; }
        var nx9 = ix9 < 0 ? (d9 > 0 ? 0 : list9.length - 1) : ix9 + (d9 > 0 ? 1 : -1);
        if (nx9 < 0 || nx9 >= list9.length) return;                 // clamped, so the page scrolls instead
        e9.preventDefault();
        applyFlag(list9[nx9]);
        renderTrigger();                                            // the field repaints as a pick would
        syncHeaderBar(); syncSharesBar();
        clearTimeout(flagRenderT); flagRenderT = setTimeout(function () { render(); }, 450);
      }, { passive: false });
      // Enter, space or the down arrow opens the panel; then the arrows move the highlight, Enter
      // picks and Escape closes. The search matches either name and the country code.
      trigger.addEventListener("keydown", function (e9) { if (e9.key === "Enter" || e9.key === " " || e9.key === "ArrowDown") { e9.preventDefault(); openPanel(); } });
      var moveSel = function (dir) { var items = list.querySelectorAll(".tt-flag-item"); if (!items.length) return; var cur = list.querySelector(".tt-flag-item.tt-sel"); var idx = cur ? Array.prototype.indexOf.call(items, cur) : -1; idx += dir; if (idx < 0) idx = 0; if (idx >= items.length) idx = items.length - 1; if (cur) cur.classList.remove("tt-sel"); items[idx].classList.add("tt-sel"); items[idx].scrollIntoView({ block: "nearest" }); };
      search.addEventListener("keydown", function (e9) { if (e9.key === "ArrowDown") { e9.preventDefault(); moveSel(1); } else if (e9.key === "ArrowUp") { e9.preventDefault(); moveSel(-1); } else if (e9.key === "Enter") { e9.preventDefault(); var sel = list.querySelector(".tt-flag-item.tt-sel") || list.querySelector(".tt-flag-item"); if (sel) sel.click(); } else if (e9.key === "Escape") { e9.preventDefault(); closePanel(); } });
      picker.appendChild(trigger); picker.appendChild(panel);
      fr.appendChild(picker);
      // the selected flag's colours, shown apart from the rainbow editor
      var f1 = curFlag();
      if (f1 && mode === "flag") {
        var frow = el("div", "tt-set-swatches tt-fill"), fcol = el("div", "tt-set-pickrow");
        // The same count as the rainbow row, cycled from the flag's own colours, which matches the
        // palette the engine paints and keeps both rows the same shape.
        var fpal = []; for (var kf = 0; kf < RBDEF.length; kf++) fpal.push(f1.colors[kf % f1.colors.length]);
        fpal.forEach(function (c9) { var sw9 = el("span", "tt-set-sw"); sw9.style.background = c9; sw9.setAttribute("data-tip", c9); frow.appendChild(sw9); });
        var fReset = el("span", "tt-set-ibtn"); fReset.setAttribute("data-tip", T("Flagge zurücksetzen", "Reset flag"));
        fReset.innerHTML = glyph("Refresh");
        fReset.addEventListener("click", function () { del("tt.flag"); del("tt.flagpal"); setColorMode("accent"); render(); syncHeaderBar(); syncSharesBar(); });
        frow.appendChild(fReset);
        fcol.appendChild(frow);
        c1.appendChild(fieldRow(T("Flaggenfarben", "Flag colours"), T("Die Farben der gewählten Flagge, so wie sie die Palette füllen. Der Pfeil setzt die Flagge zurück.", "The chosen flag's colours as they fill the palette. The arrow resets the flag."), fcol));
      }
    }
    // GlimStone's three shapes, in its order. A name stored before them shows as the shape it reads as.
    themingCard.appendChild(segRow(T("Form", "Shape"), [["round", T("Rund", "Round"), "IconCornerRound"], ["soft", T("Weich", "Soft"), "IconCornerSoft"], ["square", T("Eckig", "Square"), "IconCornerSquare"]], shapeName(get("tt.badgeshape", "soft")), function (v) { set("tt.badgeshape", v); applyShape(); syncHeaderBar(); syncSharesBar(); },
      T("Karten, Felder und Knöpfe ändern ihre Ecken gemeinsam.", "Cards, fields and buttons change their corners together.")));
    // One global badge style: glass adds a sheen to every badge at once, flat is the solid look.
    themingCard.appendChild(segRow(T("Badge-Stil", "Badge style"), [["flat", T("Flach", "Flat"), "IconBadgeFlat"], ["glass", T("Glas", "Glass"), "IconBadgeGlass"]], get("tt.badgeglass", "0") === "1" ? "glass" : "flat", function (v) { set("tt.badgeglass", v === "glass" ? "1" : "0"); document.documentElement.classList.toggle("tt-badge-glass", v === "glass" && get("tt.theming", "1") !== "0"); syncHeaderBar(); syncSharesBar(); },
      T("Flach: einfarbige Badges. Glas: ein Glanz auf jedem Badge.", "Flat: solid badges. Glass: a sheen on every badge.")));
    // GlimStone's light, glyph and layout axes. header.js stamps them on every page before the
    // first paint; this page stamps them again on change so the choice shows at once.
    themingCard.appendChild(lightRow());
    // The ground tone's strength sets how far the look this card sets leans (GlimStone rule 56).
    themingCard.appendChild(segRow(HUE_TEXT.strength, [["neutral", HUE_TEXT.neutral, "IconToneNeutral"], ["soft", HUE_TEXT.soft, "IconToneSoft"], ["strong", HUE_TEXT.strong, "IconToneStrong"]], toneStrength(get("tt.tonestrength", "soft")), function (v) { set("tt.tonestrength", v); stampTone(); }, HUE_TEXT.strengthHint)).classList.add("tt-set-tonestrength");
    themingCard.appendChild(segRow(T("Symbole", "Glyphs"), [["filled", T("Gefüllt", "Filled"), "IconGlyphsFilled"], ["line", T("Linie", "Line"), "IconGlyphsLine"]], glyphStyle(get("tt.glyphs", "filled")), function (v) { set("tt.glyphs", v); document.documentElement.setAttribute("data-tt-glyphs", v); },
      T("Gefüllt: volle Symbole. Linie: gezeichnete Umrisse. Marken behalten ihre Form.", "Filled: solid glyphs. Line: drawn outlines. Brand marks keep their shape.")));
    themingCard.appendChild(segRow("Layout", [["cards", T("Mit Karten", "With cards"), "IconLayoutCards"], ["flat", T("Ohne Karten", "Without cards"), "IconLayoutFlat"]], layoutName(get("tt.layout", "cards")), function (v) { set("tt.layout", v); document.documentElement.setAttribute("data-tt-layout", v); buildNav(); },
      T("Karten geben jeder Gruppe von Einstellungen eine eigene Fläche. Ohne Karten liegen die Gruppen flach auf ihrer Karte. Mit Karten stehen die Bereiche links als Kacheln, die du in deine eigene Reihenfolge ziehen kannst, auch mit Alt und den Pfeiltasten. Ohne Karten sind sie eine ruhige Liste in Gruppen.",
        "Cards give every group of settings a surface of its own. Without cards the groups lie flat on their card. With cards the sections on the left are tiles you can drag into an order of your own, or move with Alt and the arrow keys. Without cards they are a calm list in groups.")));
    // GlimStone offers to put the tiles back beside the Layout setting, while they stand in an order
    // of their own. Put back, they follow the main menu again.
    resetOrderRow = themingCard.appendChild(el("div", "tt-set-row tt-set-inline"));
    resetOrderRow.appendChild(el("span", "tt-set-spacer"));
    resetOrderRow.appendChild(labelled(actionBtn("", "tt-btn", function () { del("tt.setorder"); buildNav(); var t9 = tabRow.querySelector(".tt-set-tab-on"); if (t9) t9.focus({ preventScroll: true }); }), "Refresh", T("Reihenfolge der Kacheln zurücksetzen", "Reset tile order")));
    resetOrderRow.hidden = !setNavReordered(SECS.map(function (sc) { return sc.id; }), storedSetOrder());
    // The ground tone's colours under the accent and the colour mode's own rows, in every colour
    // mode, since the stone follows the accent in all of them. Its strength stands in the first card.
    var toneRow = hueChoice(HUE_TEXT.tone, [["", HUE_TEXT.follow]].concat(presetChoices()), normHex(get("tt.tone", "")), function () { return normHex(get("tt.tone", "")) || accent; }, function (v) { set("tt.tone", v); stampTone(); });
    c1.appendChild(inlineRow(HUE_TEXT.tone, HUE_TEXT.toneHint, toneRow)).classList.add("tt-set-tone");
    // The reactive toggle covers every colour mode: everything rests grey, colours on hover, and
    // the active item stays lit.
    var rmode = el("div", "tt-set-row tt-set-inline");
    var rmodeL = el("span", "tt-set-lblwrap");
    rmodeL.appendChild(el("span", null, T("Reaktiver Modus", "Reactive mode")));
    rmodeL.appendChild(infoIcon(T("An: alles ruht grau und färbt sich beim Überfahren, Aktives bleibt farbig. Gilt global für alle Farbmodi (Regenbogen, Flagge und Normal) und alle Bereiche, Logo-Kacheln eingeschlossen.", "On: everything rests grey and colours on hover, and the active item stays coloured. Global across every colour mode (rainbow, flag and accent) and every area, logo tiles included.")));
    rmode.appendChild(rmodeL);
    rmode.appendChild(toggle(get("tt.rbmode", "all") === "active", function (v) { set("tt.rbmode", v ? "active" : "all"); paintSetTabs(); syncHeaderBar(); syncSharesBar(); }));
    c1.appendChild(rmode);
    var snR = el("div", "tt-set-row tt-set-inline");
    var snL = el("span", "tt-set-lblwrap");
    snL.appendChild(el("span", null, T("Zustandsanzeigen nativ färben", "Native state colours")));
    snL.appendChild(infoIcon(T("An: Auslastungsbalken und Status-Badges behalten ihre native Zustandsfarbe (grün, orange, rot). Aus: sie werden in den aktuellen Farbmodus integriert. Zustands-Punkte bei Containern und Laufwerken bleiben nativ, denn bei ihnen ist die Farbe die einzige Information. Mit „Zustandsfarben aus“ nehmen alle die Akzentfarbe.", "On: usage bars and status badges keep their native state colour (green, orange, red). Off: they fold into the current colour mode. The state dots on containers and drives stay native, because for them the colour is the only information there is. With “State colours off” they all take the accent colour.")));
    snR.appendChild(snL);
    snR.appendChild(toggle(get("tt.statenative", "0") === "1", function (v) { set("tt.statenative", v ? "1" : "0"); syncHeaderBar(); syncSharesBar(); }));
    // Off wins over native: with the state colours off there is no state colour left to keep.
    var monoOn = get("tt.statemono", "0") === "1";
    c1.appendChild(toggleRow(T("Zustandsfarben aus", "State colours off"),
      T("An: Zustandsanzeigen nehmen die Akzentfarbe statt Grün, Orange und Rot. Das gilt für Status-Badges, Zustands-Punkte, Auslastungsbalken und die Chips der Kopfleiste, auch in Plugins, die TowerTorchs Farben übernehmen, etwa bei deren Fehler- und Lücken-Badges. Was ein Zustand bedeutet, steht weiter im Tooltip.",
        "On: state indicators take the accent colour instead of green, orange and red. This covers status badges, state dots, usage bars and the header chips, also in plugins that take TowerTorch's colours, such as their error and vulnerability badges. What a state means is still in its tooltip."),
      monoOn, function (v) { monoOn = v; set("tt.statemono", v ? "1" : "0"); setRowEnabled(snR, !monoOn); syncHeaderBar(); syncSharesBar(); }));
    c1.appendChild(snR);
    setRowEnabled(snR, !monoOn);
    c1.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview")));
    var prev = el("div", "tt-set-prev");
    // Eight mixed badges, so the whole palette sweep is visible; paintPrev colours each by index.
    var pvName = el("span", "tt-b tt-b-lg", "nextcloud");
    var pvVal = el("span", "tt-b"); pvVal.appendChild(elk("CPU")); pvVal.appendChild(elv("2/8"));
    var pvVal2 = el("span", "tt-b"); pvVal2.appendChild(elk("RAM")); pvVal2.appendChild(elv("1.2G"));
    var pvName2 = el("span", "tt-b tt-b-lg", "plex");
    var pvVal3 = el("span", "tt-b"); pvVal3.appendChild(elk("IP")); pvVal3.appendChild(elv(".20.9"));
    var pvVal4 = el("span", "tt-b"); pvVal4.appendChild(elk("Port")); pvVal4.appendChild(elv("443"));
    var pvName3 = el("span", "tt-b tt-b-lg", "grafana");
    var pvTab = el("span", "tt-navtab tt-navtab-on", "Docker");
    [pvName, pvVal, pvVal2, pvName2, pvVal3, pvVal4, pvName3, pvTab].forEach(function (x9) { prev.appendChild(x9); });
    prev.id = "tt-set-prev"; c1.appendChild(prev);
    wrapMain.appendChild(c1);
    // The global badge colour is set once, in the card above. This card says that every area
    // follows it and lists only the areas set apart, each with its way back.
    var EXC_AREAS = [
      ["tt.styleheader", "header", T("Kopfbereich", "Header area")],
      ["tt.stylemain", "main", T("Start", "Main")],
      ["tt.styleshares", "shares", T("Freigaben", "Shares")],
      ["tt.styledocker", "docker", T("Docker", "Docker")],
      ["tt.styleplugin", "plugins", T("Plugins", "Plugins")],
      ["tt.stylevms", "vms", T("VMs", "VMs")],
      ["tt.stylesettings", "settings", T("Einstellungen", "Settings")],
      ["tt.styletools", "tools", T("Werkzeuge", "Tools")],
      ["tt.stylefavorites", "favorites", T("Favoriten", "Favorites")]
    ];
    var cExc = card(T("Bereichsfarben", "Area colours"));
    wrapMain.appendChild(cExc);
    function paintExceptions() {
      Array.prototype.slice.call(cExc.querySelectorAll(".tt-set-row")).forEach(function (r) { r.parentNode.removeChild(r); });
      var own = [], follow = [];
      EXC_AREAS.forEach(function (a) {
        var sec = SECS.filter(function (s9) { return s9.id === a[1]; })[0];
        if (sec && areaOn(sec.key)) (localStorage.getItem(a[0]) === "0" ? own : follow).push(a);
      });
      var lead = el("div", "tt-set-row"), lw = el("span", "tt-set-lblwrap");
      lw.appendChild(el("span", null, own.length ? T("Alle Bereiche folgen der globalen Badge-Farbe, bis auf diese:", "Every area follows the global badge colour, except these:") : T("Alle Bereiche folgen der globalen Badge-Farbe", "Every area follows the global badge colour")));
      lw.appendChild(infoIcon(T("Eine eigene Farbe bekommt ein Bereich über „Ausnahme hinzufügen“ oder in seinem eigenen Tab. Alle übrigen Bereiche ändern sich mit der globalen Farbe.", "Add an exception here or on the area's own tab to give it a colour of its own. Every other area changes with the global colour.")));
      lead.appendChild(lw); cExc.appendChild(lead);
      own.forEach(function (a) {
        var row = el("div", "tt-set-row tt-set-inline"), nm = el("span", "tt-set-lblwrap"), dot = el("span", "tt-set-excdot");
        dot.style.background = get(ADOPT_PREF[a[0]] + "accent", "#FCC419");
        nm.appendChild(dot); nm.appendChild(el("span", null, a[2]));
        nm.appendChild(infoIcon(T("Dieser Bereich hat eine eigene Farbe, bis du „Globale Farbe nutzen“ wählst.", "This area has a colour of its own until you pick “Use the global colour”.")));
        row.appendChild(nm);
        row.appendChild(labelled(actionBtn("", "tt-btn", function () { setOwnColour(a[0], false); }), "Refresh", T("Globale Farbe nutzen", "Use the global colour")));
        cExc.appendChild(row);
      });
      if (follow.length) {
        var add = el("div", "tt-set-row"), addL = add.appendChild(el("span", "tt-set-rl", T("Ausnahme hinzufügen", "Add an exception")));
        addL.appendChild(infoIcon(T("Gibt einem Bereich eine eigene Farbe, die du danach in seinem Tab wählst.", "Gives an area a colour of its own, which you then pick on its tab.")));
        add.appendChild(areaPicker(T("Bereich wählen", "Choose an area"), follow, function (a) { setOwnColour(a[0], true); localStorage.setItem("tt.settab", a[1]); render(); }));
        cExc.appendChild(add);
      }
      paintSelects();
    }
    paintExceptions();
    // Density and tile size are each one key every list reads, so they sit here with the other
    // global controls rather than being repeated per tab.
    if (themingCard) themingCard.appendChild(segRow(T("Dichte", "Density"), [["compact", T("Kompakt", "Compact"), "IconRowCompact"], ["normal", "Normal", "IconRowMedium"], ["airy", T("Luftig", "Airy"), "IconRowComfortable"]], density, function (v) { density = v; set("tt.density", v); }, T("Gilt global für alle Listen: Docker, Start, Freigaben und VMs.", "Applies globally to every list: Docker, Start, Shares and VMs.")));
    if (themingCard) themingCard.appendChild(tileSizeRow());
    // The global logos card edits the shared icon keys every adopting tab resolves through eff().
    // It carries the same controls as a per-area card and the same preview: this is where the icon
    // treatment is decided, so it is the last card that should show no logo. Three sections, one
    // per area, each with that area's real icons.
    (function () {
      var cLI = card(T("Logos & Icons", "Logos & icons"), T("Globale Logo- und Icon-Farben. Bereiche ohne eigene Farbe folgen ihnen.", "Global logo and icon colours. Areas without a colour of their own follow them."));
      // the three previews at the bottom of this card, repainted by every control in it
      var gPrevs = [];
      // Each preview shows what the global values make of that area's icons. An area with a colour
      // of its own previews its own values on its own tab, so nothing here depends on it.
      function gpaint() {
        var look = { bg: get("tt.iconbg", "0") === "1", bgColor: get("tt.iconbgcolor", ""), tint: tintOnAt("tt."), color: get("tt.iconcolor", ""), adopt: get("tt.iconbgrainbow", "0") === "1", strength: parseInt(get("tt.iconstrength", "100"), 10) || 100, accent: get("tt.accent", "#FCC419"), size: "48px" };
        gPrevs.forEach(function (p9) { try { p9.set(look); } catch (e9) {} });
        // The colouring mode only acts on tinted icons, so without the tint its row is shut.
        setRowEnabled(modeRow, tintOnAt("tt."));
      }
      function gsync() { gpaint(); syncAllStyleCards(); syncHeaderBar(); syncSharesBar(); } // an adopting area card repaints with the new globals
      var gLT = logoToggles(cLI, {
        getBg: function () { return get("tt.iconbg", "0") === "1"; },
        setBg: function (v) { set("tt.iconbg", v ? "1" : "0"); },
        getBgColor: function () { return get("tt.iconbgcolor", ""); },
        setBgColor: function (v) { set("tt.iconbgcolor", v); },
        getTint: function () { return tintOnAt("tt."); },
        setTint: function (v) { set("tt.icontint", v ? "1" : "0"); },
        getColor: function () { return get("tt.iconcolor", ""); },
        setColor: function (v) { set("tt.iconcolor", v); },
        getAdopt: function () { return get("tt.iconbgrainbow", "0") === "1"; },
        setAdopt: function (v) { set("tt.iconbgrainbow", v ? "1" : "0"); set("tt.iconadoptsplit", "1"); },
        getAccent: function () { return get("tt.accent", "#FCC419"); },
        onChange: gsync
      });
      gLT.strInput.value = String(parseInt(get("tt.iconstrength", "100"), 10) || 100);
      gLT.strInput.addEventListener("input", function () { set("tt.iconstrength", gLT.strInput.value); gsync(); });
      // Icon-Färbung, global: how the two icon treatments are chosen, as opposed to the
      // colour they use (that is the picker above). See tt-theme.js for the chain itself.
      // The default is "auto"; the other three are manual overrides and are respected even
      // where the automatic choice would have picked differently.
      var modeRow = segRow(T("Icon-Färbung", "Icon colouring"),
        [["auto", T("Automatisch", "Automatic"), "IconTintAuto"], ["native", T("Natives Icon", "Native icon"), "IconTintNative"], ["flat", T("Nachzeichnen", "Redraw"), "IconTintFlatten"], ["tint", T("Tönen", "Tone"), "IconTintLuminance"]],
        get("tt.iconmode", "auto"),
        function (v) { set("tt.iconmode", v); gsync(); },
        T("Ein Logo ist entweder eine einzelne durchgehende Form oder ein kleines mehrfarbiges Bild. Eine Form kann man komplett in deiner Farbe nachzeichnen und sie bleibt erkennbar; ein Bild würde dabei zum Farbklecks, weil Hintergrund und Motiv dieselbe Farbe bekämen. Darum zwei Behandlungen:\n\nAutomatisch (empfohlen): TowerTorch sieht sich jedes Logo an. Formen werden nachgezeichnet, für bekannte Programme wird dafür sogar ein echtes Marken-Logo geholt; Bilder werden nur eingefärbt.\nNatives Icon: nichts einfärben. Für bekannte Programme nimmt TowerTorch dabei ein sauberes Marken-Logo in seinen eigenen Farben, sonst bleibt das Logo, wie es ist.\nNachzeichnen: alles nachzeichnen, auch Bilder.\nTönen: alles nur einfärben, auch Formen.\n\nDie Wahl wirkt, sobald „Icons einfärben“ an ist. Einzelne Container, VMs und Plugins kannst du in ihrem eigenen Fenster abweichend einstellen; diese Einzelwahl gewinnt immer gegen die Einstellung hier. „Original-Logo“ im Startplan-Fenster eines Containers behält sein eigenes Logo und färbt es wie die anderen ein. Ein Icon, das du im Container selbst eingetragen hast, wird ebenfalls nie ersetzt.",
          "A logo is either one solid shape or a small multi-colour picture. A shape can be redrawn entirely in your colour and stays recognisable; a picture would turn into a blob, because its background and its mark would end up the same colour. Hence two treatments:\n\nAutomatic (recommended): TowerTorch looks at each logo. Shapes are redrawn, and for a well-known app a real brand logo is fetched to redraw; pictures are only tinted.\nNative icon: no colouring. For a well-known app TowerTorch still uses a clean brand logo in its own colours, otherwise the logo stays as it is.\nRedraw: redraw everything, pictures included.\nTone: only tint everything, shapes included.\n\nThe choice applies once “Tint icons” is on. Individual containers, VMs and plugins can be set differently in their own window; that per-item choice always wins over the setting here. “Original logo” in a container's start plan window keeps its own logo and colours it like the rest. An icon you set yourself in the container is never swapped either."));
      cLI.appendChild(modeRow);
      cLI.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview")));
      // Three preview sections, each with that area's real icons, each running the same pipeline
      // the real tab runs, so the choice above is visible without leaving this tab.
      [
        ["docker", T("Docker-Container", "Docker containers")],
        ["vm", T("VMs", "VMs")],
        ["plugin", T("Plugins", "Plugins")]
      ].forEach(function (sec9) {
        var lbl9 = el("div", "tt-set-sublbl", sec9[1]);
        cLI.appendChild(lbl9);
        var p9 = logoPreview(sec9[0], "tt-set-gprev-" + sec9[0]);
        var empty9 = el("div", "tt-set-prev-empty", T("Keine Symbole gefunden.", "No icons found."));
        empty9.style.display = "none";
        cLI.appendChild(p9.el); cLI.appendChild(empty9);
        gPrevs.push(p9);
        var fill9 = function (list9) {
          (list9 || []).slice(0, 4).forEach(function (it9) { p9.add(it9.src, it9.name || ""); });
          if (!p9.count()) empty9.style.display = "";
          gpaint();
        };
        // One mechanism for all three: the same row-fragment endpoint that area's own page asks,
        // since the pages themselves only ever return an empty skeleton. An empty answer shows
        // the line above instead.
        rowIcons(sec9[0], 4).then(fill9);
      });
      gpaint();
      repaintLogoPrevs = gpaint;
      wrapMain.appendChild(cLI);
    })();
    // Docker is an area like the others: an adopt card and its own badges card at the top of its
    // tab. buildStyleCards writes the area's own accent key, which docker.js resolves through its
    // adopt-gated reader, so an install that never touches it follows the global colour.
    var cV = card(T("Ansicht", "View"));
    viewRow(cV);
    wrap.appendChild(cV);
    var cD = card(T("Stil", "Style"));
    cD.appendChild(colourRow("tt.styledocker"));
    wrap.appendChild(cD);
    buildStyleCards("ttd.", wrap, [], true);

    var c2 = card(T("Logos", "Logos"), T("Logo-Kacheln und Icons einfärben werden getrennt geschaltet, jedes mit seiner eigenen Farbe.", "Logo tiles and Tint icons are switched separately, each with its own colour."));
    // This Docker card edits the same global keys, not a scoped copy of them.
    function c2OnChange() {
      var on = get("tt.iconbg", "0") === "1";
      c2.classList.toggle("tt-bg-mode", on);
      tprevWrap.classList.toggle("tt-prev-bg", on);
      try { tintPrev(); } catch (e9) {}
      syncAllStyleCards(); // the global icon keys changed, so an adopting area card follows
      repaintLogoPrevs();
    }
    var c2LT = logoToggles(c2, {
      getBg: function () { return get("tt.iconbg", "0") === "1"; },
      setBg: function (v) { set("tt.iconbg", v ? "1" : "0"); },
      getBgColor: function () { return get("tt.iconbgcolor", ""); },
      setBgColor: function (v) { set("tt.iconbgcolor", v); },
      getTint: function () { return tintOnAt("tt."); },
      setTint: function (v) { set("tt.icontint", v ? "1" : "0"); },
      getColor: function () { return get("tt.iconcolor", ""); },
      setColor: function (v) { set("tt.iconcolor", v); },
      // These already read and write the global key, so hideAdoptRow is all it takes to keep this
      // card from showing a second copy of that switch.
      getAdopt: function () { return get("tt.iconbgrainbow", "0") === "1"; },
      setAdopt: function (v) { set("tt.iconbgrainbow", v ? "1" : "0"); set("tt.iconadoptsplit", "1"); },
      getAccent: function () { return get("tt.accent", "#FCC419"); },
      onChange: c2OnChange,
      hideAdoptRow: true
    });
    c2LT.strInput.value = String(iconstrength);
    c2LT.strInput.addEventListener("input", function () { iconstrength = parseInt(c2LT.strInput.value, 10); set("tt.iconstrength", c2LT.strInput.value); try { tintPrev(); } catch (e9) {} syncAllStyleCards(); repaintLogoPrevs(); });
    // The tile size is one global key, and its control lives once in the Theming card. This Docker
    // card keeps the preview, which sizePrev() resizes whenever that control changes.
    function tileSizeRow() {
      // the tip goes through `help`, so the icon lands inside the label as it does on every row
      return segRow(T("Kachelgröße", "Tile size"), [["s", T("Klein", "Small"), "IconSizeSmall"], ["m", T("Mittel", "Medium"), "IconSizeMedium"], ["l", T("Groß", "Large"), "IconSizeLarge"]], get("tt.sgsize", "m"), function (v) { set("tt.sgsize", v); try { sizePrev(); } catch (e) {} }, T("Gilt global: dieselbe Größe steuert das Einstellungen- und Werkzeuge-Raster und die Docker- und Plugin-Logos.", "Global: the same size drives the Settings and Tools grid and the Docker and Plugin logos."));
    }
    c2.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview")));
    var dockPrev = logoPreview("docker", "tt-set-dockprev");
    var tprevWrap = dockPrev.el;
    // the preview logos take the size the tile-size control selects, so a change shows at once
    function sizePrev() { tintPrev(); }
    // Up to four real container logos, from the Docker tab's own row fragment; the plugin's logo
    // is the fallback when the tab has nothing to show. The name rides along, since the pipeline
    // needs it to look a glyph up and to honour a per-container pin.
    rowIcons("docker", 4).then(function (l9) {
      (l9 || []).forEach(function (it9) { dockPrev.add(it9.src, it9.name || ""); });
      if (!dockPrev.count()) dockPrev.add("/plugins/towertorch/images/towertorch.png", "");
      tintPrev();
    }).catch(function () { dockPrev.add("/plugins/towertorch/images/towertorch.png", ""); tintPrev(); });
    function tintPrev() {
      dockPrev.set({ bg: get("tt.iconbg", "0") === "1", bgColor: get("tt.iconbgcolor", ""), tint: tintOnAt("tt."), color: get("tt.iconcolor", ""), adopt: get("tt.iconbgrainbow", "0") === "1", strength: parseInt(get("tt.iconstrength", "100"), 10) || 100, accent: get("tt.accent", "#FCC419") });
    }
    c2.appendChild(tprevWrap); tintPrev(); c2OnChange(); sizePrev();   // the preview is the card's last block, sized to the tile-size control
    wrap.appendChild(c2);
    // Docker's logo card stands in for an area logo card, so it shows only with an exception too.
    var showC2 = function (own) { c2.classList.toggle("tt-set-off", !own); };
    showC2(localStorage.getItem("tt.styledocker") === "0");
    (areaSync["tt.styledocker"] = areaSync["tt.styledocker"] || []).push(showC2);

    var cApps = card(T("App-Logos", "App logos"));
    imageLogosRow(cApps);
    wrap.appendChild(cApps);

    // The containers pinned to their original logo, the same pin their Startplan window sets. It
    // stands outside the Logos card, which hides while Docker follows the global colour.
    var cOrig = card(T("Original-Logos", "Original logos"));
    wrap.appendChild(cOrig);
    var origNames = [], origMissing = {}, origChecked = false;
    // Unraid keeps a container's logo only after it downloaded the template's icon once, so a dead
    // icon address leaves its question-mark stand-in in the row and the pin has nothing to show.
    function checkOriginals() {
      if (origChecked) return;
      origChecked = true;
      rowIcons("docker", 1000).then(function (list) {
        list.forEach(function (it) { if (it.name) origMissing[it.name] = /\/question\.png(\?|$)/.test(it.src); });
        paintOriginals();
      });
    }
    function paintOriginals() {
      var Ci = window.TTTheme && window.TTTheme.icons;
      if (!Ci) return;
      Array.prototype.slice.call(cOrig.querySelectorAll(".tt-set-row")).forEach(function (r) { r.parentNode.removeChild(r); });
      var all = Ci.overrides(), pinned = [];
      Object.keys(all).forEach(function (k) { if (all[k] === "original" && k.indexOf("docker:") === 0) pinned.push(k.slice(7)); });
      var shown = function (low) { return origNames.filter(function (n) { return n.toLowerCase() === low; })[0] || low; };
      var lead = el("div", "tt-set-row"), lw = el("span", "tt-set-lblwrap");
      lw.appendChild(el("span", null, pinned.length ? T("Diese Container zeigen ihr eigenes Logo:", "These containers show their own logo:") : T("Kein Container zeigt sein Original-Logo", "No container shows its original logo")));
      lw.appendChild(infoIcon(T("Ein Container mit Original-Logo behält sein Logo und bekommt nie ein anderes, eingefärbt wird es aber wie alle anderen Icons. Dieselbe Wahl gibt es im Startplan-Fenster des Containers unter „Icon-Färbung“.", "A container with its original logo keeps that logo and never gets another one, but it is still coloured like every other icon. The same choice sits in the container's Start plan window under “Icon colouring”.")));
      lead.appendChild(lw); cOrig.appendChild(lead);
      pinned.sort().forEach(function (low) {
        var row = el("div", "tt-set-row tt-set-inline tt-set-origrow"), nm = el("span", "tt-set-lblwrap");
        var real = shown(low);
        nm.appendChild(el("span", null, real));
        checkOriginals();
        if (origMissing[real]) {
          var miss = el("span", "tt-set-colstate", T("Kein eigenes Logo vorhanden", "No logo of its own"));
          miss.appendChild(infoIcon(T("Die Logo-Adresse im Template dieses Containers antwortet nicht, deshalb hat Unraid nie ein Logo gespeichert. Trag im Container unter „Symbol-URL“ eine Adresse ein, die ein Bild liefert; danach erscheint es hier als Original-Logo.", "The icon address in this container's template does not answer, so Unraid never stored a logo. Enter an address that serves a picture under “Icon URL” in the container; it then shows here as the original logo.")));
          nm.appendChild(miss);
        }
        row.appendChild(nm);
        row.appendChild(labelled(actionBtn("", "tt-btn", function () { Ci.setOverride("docker", low, ""); paintOriginals(); tintPrev(); }), "Trash", T("Entfernen", "Remove")));
        cOrig.appendChild(row);
      });
      var free = origNames.filter(function (n) { return pinned.indexOf(n.toLowerCase()) < 0; });
      if (free.length) {
        var add = el("div", "tt-set-row tt-set-origadd"), addL = add.appendChild(el("span", "tt-set-rl", T("Ausnahme hinzufügen", "Add an exception")));
        addL.appendChild(infoIcon(T("Gibt einem Container sein Original-Logo.", "Gives a container its original logo.")));
        add.appendChild(areaPicker(T("Container wählen", "Choose a container"), free.map(function (n) { return [n, n, n]; }), function (it) { Ci.setOverride("docker", it[0], "original"); paintOriginals(); tintPrev(); }));
        cOrig.appendChild(add);
      }
    }
    paintOriginals();
    apiRead("state").then(function (st) {
      origNames = ((st && st.containers) || []).map(function (c) { return c.name; }).filter(Boolean).sort(function (a, b) { return a.localeCompare(b); });
      paintOriginals();
    }).catch(function () {});

    var c3 = card(T("Spalten / Badges je Ansicht", "Columns / badges per view"), T("Welche Badges in der einfachen und in der erweiterten Ansicht erscheinen.", "Which badges appear in the basic and the advanced view."));
    var tbl = el("table", "tt-set-tbl");
    var basic = T("Einfach", "Basic"), advanced = T("Erweitert", "Advanced");
    var thr = el("tr"); thr.appendChild(el("th")); thr.appendChild(thc(basic)); thr.appendChild(thc(advanced)); tbl.appendChild(thr);
    COLS.forEach(function (c, i) {
      var tr = el("tr"), hue = window.TTTheme ? window.TTTheme.rbColor(i, accent) : accent;   // one palette position per column
      tr.appendChild(el("td", "tt-set-cname", c.label)).appendChild(infoIcon(c.help));
      tr.appendChild(chkCell(c.key, "s", hue, c.label + ", " + basic)); tr.appendChild(chkCell(c.key, "a", hue, c.label + ", " + advanced)); tbl.appendChild(tr);
    });
    c3.appendChild(tbl);
    wrap.appendChild(c3);

    function shapeName(v) { return window.TTTheme ? window.TTTheme.shapeName(v) : (/^(round|pill|circle)$/.test(v) ? "round" : v === "square" ? "square" : "soft"); }
    function applyShape() { document.documentElement.setAttribute("data-tt-shape", shapeName(get("tt.badgeshape", "soft"))); }
    applyShape();
    function lightLevel(v) { return /^(off|edge|glow|stone)$/.test(v) ? v : "edge"; }
    function glyphStyle(v) { return v === "line" ? "line" : "filled"; }
    function layoutName(v) { return v === "flat" ? "flat" : "cards"; }
    // Stone is glow with a grain over the page, a level no picker offers: five more taps on glow
    // while it is chosen find it. It is offered while it is chosen and, once found, for as long as
    // this page stays open, and the count lives only here.
    var stoneFound = false, stoneTaps = 0;
    function lightRow() {
      var cur = lightLevel(get("tt.light", "edge"));
      var opts = [["off", T("Aus", "Off"), "IconLightOff"], ["edge", T("Kante", "Edge"), "IconLightEdge"], ["glow", T("Glanz", "Glow"), "IconLightGlow"]];
      if (cur === "stone" || stoneFound) opts.push(["stone", T("Stein", "Stone"), "IconLightStone"]);
      function pick(v) { set("tt.light", v); document.documentElement.setAttribute("data-tt-light", v); stoneTaps = 0; }
      var row = segRow(T("Licht", "Light"), opts, cur, pick,
        T("Kante: eine helle Oberkante auf Karten und Knöpfen. Glanz: Licht fällt von oben ein, Akzent, Auswahl und Schalter leuchten sanft. Aus: nur Schatten.", "Edge: a light top edge on cards and buttons. Glow: light falls in from above, and the accent, the selection and the switches glow softly. Off: shadows only."));
      // In the capture phase the stored level is still the one before this tap, so the tap that
      // chooses glow does not count.
      var glowBtn = row.querySelectorAll(".tt-seg-btn")[2];
      if (glowBtn) glowBtn.addEventListener("click", function () {
        if (lightLevel(get("tt.light", "edge")) !== "glow" || ++stoneTaps < 5) return;
        stoneFound = true; pick("stone");
        var next = lightRow(); row.parentNode.replaceChild(next, row);
        var on = next.querySelector(".tt-seg-on"); if (on) on.focus();
      }, true);
      return row;
    }

    // Notifications are engine-side and saved to the flash.
    var c5 = card(T("Benachrichtigungen", "Notifications"), T("Jeder Kanal schickt die Warnungen von TowerTorch an einen Dienst: Watchdog-Neustarts, fehlgeschlagene Starts, Zeitplan-Fehler und mehr. Leg so viele an, wie du magst, und teste jeden für sich.", "Each channel sends TowerTorch's alerts to one service: watchdog restarts, failed starts, schedule errors and more. Add as many as you like and test each one on its own."));
    c5.appendChild(hubNote());
    if (notifyCard()) c5.appendChild(notifyCard());
    wrap.appendChild(c5);
    if (window.TTMaint) wrap.appendChild(window.TTMaint.card(card(window.TTMaint.t("mw.title"), window.TTMaint.t("mw.info")), function () { jumpTo("fortress"); }));

    var c6 = card(T("Bandbreite", "Bandwidth"), T("Schnittstelle im Container, auf der die Limits gesetzt werden. Leer heißt automatisch, also die Default-Route des Containers, und ist die Empfehlung. Pro-Container-Limits stellst du im Docker-Tab ein.", "The interface inside the container the limits are applied to. Blank means automatic, the container's default route, which is the recommendation. Per-container limits are set in the Docker tab."));
    var ifrow = el("div", "tt-set-row"), ifl = ifrow.appendChild(el("span", "tt-set-rl", T("Schnittstelle", "Interface")));
    ifl.appendChild(infoIcon(T("Die Netzwerkschnittstelle im Container, auf der die Limits greifen. Leer heißt automatisch.", "The network interface inside the container the limits act on. Empty means automatic.")));
    var ifin = el("input", "tt-set-txt"); ifin.id = "tt-set-iface"; ifin.type = "text"; ifin.placeholder = T("automatisch", "automatic"); ifin.value = shapeIface; ifin.maxLength = 15; ifin.spellcheck = false; ifin.setAttribute("list", "tt-iface-list");
    var dl = el("datalist"); dl.id = "tt-iface-list"; ["eth0", "eth1", "eth2"].forEach(function (n) { var o = el("option"); o.value = n; dl.appendChild(o); });
    ifin.addEventListener("input", function () { shapeIface = ifin.value.trim(); shapeDirty = true; afterQuiet("shape", function () { saveShape(document.getElementById("tt-set-iface")); }); });
    ifrow.appendChild(ifin); ifrow.appendChild(dl); c6.appendChild(ifrow);
    wrap.appendChild(c6);

    // A browser fires no storage event in the document that wrote the key, so the header and the
    // shares bar are pushed their new state directly on this page.
    function syncHeaderBar() { try { if (typeof window.ttHeaderApply === "function") window.ttHeaderApply(); } catch (e) {} }
    function syncSharesBar() { try { if (typeof window.ttSharesApply === "function") window.ttSharesApply(); } catch (e) {} }
    function setOwnColour(key, own) {
      localStorage.setItem(key, own ? "0" : "1");
      // An area set apart for the first time starts from the global accent, so its colour does not
      // jump to the built-in default and its picker shows what is in effect.
      var p = ADOPT_PREF[key];
      if (own && p && localStorage.getItem(p + "accent") == null) set(p + "accent", get("tt.accent", "#FCC419"));
      (areaSync[key] || []).forEach(function (f) { f(own); });
      if (styleCardSync[key]) styleCardSync[key]();
      paintExceptions(); syncHeaderBar(); syncSharesBar();
    }
    // An area's colour line, in the words of the Bereichsfarben card on General: the area follows
    // the global colour until it gets an exception, and only then shows badge and logo cards of its own.
    function colourRow(key) {
      var row = el("div", "tt-set-row tt-set-inline tt-set-colour"), lw = el("span", "tt-set-lblwrap");
      lw.appendChild(el("span", null, T("Farbe", "Colour")));
      lw.appendChild(infoIcon(T("Ohne Ausnahme folgt der Bereich der Badge-Farbe aus Allgemein. Mit einer Ausnahme bekommt er auf diesem Tab eigene Badge- und Logo-Karten.", "Without an exception the area follows the badge colour from General. With one it gets badge and logo cards of its own on this tab.")));
      row.appendChild(lw);
      var end = el("span", "tt-set-colend"), state = el("span", "tt-set-colstate"), dot = el("span", "tt-set-excdot"), word = el("span");
      state.appendChild(dot); state.appendChild(word); end.appendChild(state);
      var btn = actionBtn("", "tt-btn tt-set-xbtn", function () { setOwnColour(key, localStorage.getItem(key) !== "0"); });
      end.appendChild(btn); row.appendChild(end);
      function paint(own) {
        dot.style.background = own ? get(ADOPT_PREF[key] + "accent", "#FCC419") : get("tt.accent", "#FCC419");
        word.textContent = own ? T("Eigene Farbe", "Own colour") : T("Folgt Allgemein", "Follows General");
        if (own) labelled(btn, "Refresh", T("Globale Farbe nutzen", "Use the global colour")); else labelled(btn, "Add", T("Ausnahme hinzufügen", "Add an exception"));
      }
      paint(localStorage.getItem(key) === "0");
      (areaSync[key] = areaSync[key] || []).push(paint);
      return row;
    }
    // The tabbed-view row reads inverted to its storage: on means the native Unraid sub-tabs,
    // which is the default, and off means the sub-tabs stacked as TowerTorch sections. Only an area that
    // has sub-tabs gets one.
    function tabviewRow(area, applyFn) {
      var row = el("div", "tt-set-row tt-set-inline");
      var lw = el("span", "tt-set-lblwrap");
      lw.appendChild(el("span", null, T("Tabansicht", "Tabbed view")));
      lw.appendChild(infoIcon(T("Aus: die Unterreiter dieses Tabs werden als TowerTorch-Abschnitte untereinander gestapelt. Unraids globale Tabansicht ist der Master: steht sie auf „Ohne Tabs“, rendert Unraid überall Abschnitte und dieser Schalter wirkt nicht.", "Off: this tab's sub-tabs stack as TowerTorch sections. Unraid's own tabbed view is the master: set to non-tabbed, Unraid renders sections everywhere and this switch has no effect.")));
      row.appendChild(lw);
      row.appendChild(toggle(get("tt.sections." + area, "0") === "0", function (v) { set("tt.sections." + area, v ? "0" : "1"); if (applyFn) applyFn(); }));
      return row;
    }
    var cP = card(T("Stil", "Style"));
    cP.appendChild(colourRow("tt.styleplugin"));
    cP.appendChild(tabviewRow("plugins", syncPluginsBar));
    var cPV = card(T("Ansicht", "View"));
    pluginViewRow(cPV);
    wrapPlugin.appendChild(cPV);
    // Every area carries the same style cards on its own key prefix, which apply while its adopt
    // toggle is off.
    function buildStyleCards(P, into, samples, noLogos) {
      // Picking a colour in an area's card means that area uses its own style, so its adopt
      // toggle goes off; otherwise the read side keeps resolving the global accent and the pick
      // has no visible effect. Turning adopt back on follows the global colour again.
      var ADOPT = { "ttd.": "tt.styledocker", "ttp.": "tt.styleplugin", "ttv.": "tt.stylevms", "tth.": "tt.styleheader", "tts.": "tt.stylesettings", "ttt.": "tt.styletools", "ttsh.": "tt.styleshares", "ttf.": "tt.stylefavorites", "ttm.": "tt.stylemain" };
      var adoptKey = ADOPT[P];
      // The card always shows the effective colour: the global accent while adopt is on, the
      // area's own while it is off, so the fields jump the moment it is flipped.
      function effAcc() { return (adoptKey && localStorage.getItem(adoptKey) !== "0") ? get("tt.accent", "#FCC419") : get(P + "accent", "#FCC419"); }
      var acc = effAcc(), istr = parseInt(get(P + "iconstrength", "100"), 10) || 100;
      function useOwn() {
        if (adoptKey && localStorage.getItem(adoptKey) !== "0") setOwnColour(adoptKey, true);
        else { syncHeaderBar(); syncSharesBar(); }
      }
      var cA = card(T("Badges", "Badges"), T("Akzentfarbe und Farbmodus der Badges.", "Accent colour and colour mode of the badges."));
      var accLabel = T("Akzentfarbe", "Accent colour"), accHelp = T("Die Farbe der Badges in diesem Bereich. Eine Wahl hier gibt dem Bereich eine eigene Farbe.", "The colour of the badges in this area. A pick here gives the area a colour of its own.");
      var pr = colourField(acc, function (v) { acc = v; set(P + "accent", v); useOwn(); paintPv(); });
      // Rainbow and flag are global modes with one palette in the Badges card, and every badge of
      // an area then takes its colour from that palette. The accent has nothing to colour, so a
      // line naming the colour mode stands in its place, and with no setting left the card shows
      // no preview either.
      var palMode = get("tt.rainbow", "0") === "1";
      if (palMode) cA.appendChild(lockRow(accLabel, T("Folgt dem Farbmodus", "Follows the colour mode"), T("Zu den Badges", "Go to Badges"), function () { jumpTo("general", T("Badges", "Badges")); }, accHelp));
      else cA.appendChild(fieldRow(accLabel, accHelp, pr));
      // The header and shares areas restyle Unraid tab bars, so their previews are tab pills, one
      // of them active. Every other area previews what its own tab paints in this colour: names as
      // large badges, values with their key, the Settings and Tools headings, the Favorites tiles.
      var isTabs = P === "tth." || P === "ttsh.";
      var pv = el("div", "tt-set-prev" + (isTabs ? " tt-set-navprev" : ""));
      var activeIx = P === "ttsh." ? 0 : 2; // one active tab, like the real bar
      var pvBadges;
      if (isTabs) {
        var TABS = P === "ttsh."
          ? [T("Benutzer-Freigaben", "User Shares"), T("Laufwerks-Freigaben", "Disk Shares")]
          : [T("Übersicht", "Main"), "Shares", "Docker", "VMs", T("Einstellungen", "Settings"), "Tools"];
        pvBadges = TABS.map(function (nm9) { return el("span", "tt-navtab", nm9); });
        pvBadges[activeIx].classList.add("tt-navtab-on");
      } else {
        var mkName = function (t9) { return el("span", "tt-b tt-b-lg", t9); };
        var mkVal = function (k9, v9) { var b8 = el("span", "tt-b"); if (k9) b8.appendChild(elk(k9)); b8.appendChild(elv(v9)); return b8; };
        var mkTile = function (g9) {
          var t8 = el("span", "tt-set-tile");
          t8.style.width = t8.style.height = "48px"; t8.style.borderRadius = "var(--tt-radius-control)"; t8.style.fontSize = "22px";
          t8.innerHTML = glyph(g9); return t8;
        };
        pvBadges = ({
          "ttd.": function () { return [mkName("nextcloud"), mkVal("CPU", "2/8"), mkVal("RAM", "1.2G"), mkName("plex"), mkVal("IP", ".20.9"), mkVal("Port", "443"), mkName("grafana")]; },
          "ttv.": function () { return [mkName("Windows 11"), mkVal("CPU", "4"), mkVal("RAM", "8G"), mkName("Home Assistant"), mkVal("IP", ".20.30"), mkVal("BW", "100M")]; },
          "ttp.": function () { return [mkVal("Von", "dlandon"), mkVal("Version", "2026.10.01"), mkVal("", "Changelog"), mkVal("Von", "Squid"), mkVal("Version", "2026.09.14"), mkVal("", "Changelog")]; },
          "ttm.": function () { return [mkName(T("Parität", "Parity")), mkVal("", "18 TB"), mkName("Disk 1"), mkVal("", "34 °C"), mkName("Cache"), mkVal("", "1 TB")]; },
          "tts.": function () { return [mkName(T("Systemeinstellungen", "System Settings")), mkName(T("Netzwerkdienste", "Network Services")), mkName(T("Benutzerwerkzeuge", "User Utilities"))]; },
          "ttt.": function () { return [mkName(T("Über", "About")), mkName(T("Systeminformationen", "System Information")), mkName(T("Benutzerwerkzeuge", "User Utilities"))]; },
          "ttf.": function () { return ["Star", "Gear", "Folder"].map(mkTile); }
        })[P]();
      }
      pvBadges.forEach(function (b9) { pv.appendChild(b9); });
      function paintPv() {
        pvBadges.forEach(function (b9, i9) {
          if (isTabs && i9 !== activeIx) return;   // an idle tab keeps its grey pill
          b9.style.setProperty("background", acc, "important"); b9.style.setProperty("color", idealText(acc), "important");
        });
        swMarkRow(pr._row, acc);   // the preset row's tick follows the colour the preview shows
      }
      paintPv();
      if (!palMode) { cA.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview"))); cA.appendChild(pv); }
      // An adopt flip or a global edit repaints this card with the effective colour, and the Logos
      // card below with the effective icon values. cBLT, applyBgClasses and tp are assigned further
      // down, and this refresher only ever runs once buildStyleCards has finished.
      if (adoptKey) styleCardSync[adoptKey] = function () {
        acc = effAcc();
        pr._set(acc, "#FCC419");
        paintPv();
        cBLT.sync();
        cBLT.strInput.value = String(effIconStrength());
        applyBgClasses(); tp();
      };
      into.appendChild(cA);
      var cB = card(T("Logos", "Logos"), T("Logo-Kacheln und Icons einfärben werden getrennt geschaltet, jedes mit seiner eigenen Farbe.", "Logo tiles and Tint icons are switched separately, each with its own colour."));
      // ga() says whether this area adopts: with it on the card reads and previews the global icon
      // values, with it off the area's own. Every change here means the area uses its own style,
      // so the setters below always write the area's own key whatever ga() currently answers.
      function ga() { return !!adoptKey && localStorage.getItem(adoptKey) !== "0"; }
      function bgColorAt(prefix) {
        var c = get(prefix + "iconbgcolor", ""); if (/^#[0-9a-f]{6}$/i.test(c)) return c;
        var ic = get(prefix + "iconcolor", ""); if (/^#[0-9a-f]{6}$/i.test(ic)) return ic;
        return acc;
      }
      function effIconBg() { return (ga() ? get("tt.iconbg", "0") : get(P + "iconbg", P === "tts." || P === "ttt." ? "1" : "0")) === "1"; }
      function effIconStrength() { return parseInt(ga() ? get("tt.iconstrength", "100") : get(P + "iconstrength", "100"), 10) || 100; }
      function applyBgClasses() { var on = effIconBg(); cB.classList.toggle("tt-bg-mode", on); tpw.classList.toggle("tt-prev-bg", on); }
      var cBLT = logoToggles(cB, {
        getBg: effIconBg,
        setBg: function (v) { set(P + "iconbg", v ? "1" : "0"); useOwn(); },
        getBgColor: function () { return ga() ? bgColorAt("tt.") : bgColorAt(P); },
        setBgColor: function (v) { set(P + "iconbgcolor", v); useOwn(); },
        getTint: function () { return ga() ? tintOnAt("tt.") : tintOnAt(P); },
        setTint: function (v) { set(P + "icontint", v ? "1" : "0"); useOwn(); },
        getColor: function () { return ga() ? get("tt.iconcolor", "") : get(P + "iconcolor", ""); },
        setColor: function (v) { set(P + "iconcolor", v); useOwn(); },
        // Adopting the rainbow is a global decision, flipped only on the global logos card, so
        // this answers the global key whatever ga() says: an area's own icon colours and whether
        // they follow the rainbow are separate questions. setAdopt is never called while
        // hideAdoptRow is set, and stays as a no-op in case a caller shows the row again.
        getAdopt: function () { return get("tt.iconbgrainbow", "0") === "1"; },
        setAdopt: function () {},
        getAccent: function () { return acc; },
        onChange: function () { applyBgClasses(); try { tp(); } catch (e9) {} repaintLogoPrevs(); },
        hideAdoptRow: true
      });
      cBLT.strInput.value = String(istr);
      cBLT.strInput.addEventListener("input", function () { set(P + "iconstrength", cBLT.strInput.value); useOwn(); try { tp(); } catch (e9) {} repaintLogoPrevs(); });
      cB.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview")));
      // the pipeline scope this area's items live under, so a per-item pin shows up here too
      var PAREA = { "ttd.": "docker", "ttv.": "vm", "ttp.": "plugin" }[P];   // the areas whose rows carry real per-item logos
      var PSCOPE = PAREA || "docker";
      var pvl = logoPreview(PSCOPE, "tt-set-tint-" + P.replace(/[^a-z]/g, ""));
      var tpw = pvl.el;
      // A sample whose name starts with a font-icon prefix is a glyph, which logoPreview renders
      // as an <i> coloured through CSS; the Settings and Tools tiles pass those rather than
      // raster paths, which is why their sample list looks empty.
      var addSamples = function () { (samples || []).forEach(function (s9) { pvl.add(s9, ""); }); };
      // Docker, VMs and Plugins have real per-item logos, from the same row fragments the global
      // card uses, so the preview shows this box's own. The canned samples are the fallback for a
      // box with none of them, and could never be more than stand-ins anyway.
      if (PAREA && !noLogos) {
        rowIcons(PAREA, 4).then(function (l9) {
          (l9 || []).forEach(function (it9) { pvl.add(it9.src, it9.name || ""); });
          if (!pvl.count()) addSamples();
          tp();
        }).catch(function () { addSamples(); tp(); });
      } else {
        addSamples();
      }
      function tp() {
        var ga9 = ga();
        // The adopt state is the global key, like getAdopt() above, so the preview never
        // disagrees with what that answers.
        pvl.set({
          bg: effIconBg(), bgColor: ga9 ? get("tt.iconbgcolor", "") : get(P + "iconbgcolor", ""),
          tint: ga9 ? tintOnAt("tt.") : tintOnAt(P), color: ga9 ? get("tt.iconcolor", "") : get(P + "iconcolor", ""),
          adopt: get("tt.iconbgrainbow", "0") === "1", strength: effIconStrength(), accent: acc, size: "48px"
        });
      }
      cB.appendChild(tpw); tp(); applyBgClasses();
      // initial paint = the EFFECTIVE values (cA already initialises via effAcc(); run the
      // refresher once so cB starts on the global icon values while adopt is ON, own while OFF)
      if (adoptKey) { try { styleCardSync[adoptKey](); } catch (e9) {} }
      if (!noLogos) into.appendChild(cB); // header tab: badges only, no logo card
      if (adoptKey) {
        var showCards = function (own) { cA.classList.toggle("tt-set-off", !own); cB.classList.toggle("tt-set-off", !own); };
        showCards(localStorage.getItem(adoptKey) === "0");
        (areaSync[adoptKey] = areaSync[adoptKey] || []).push(showCards);
      }
    }
    // The adopt "Stil" card leads every section, followed by the Badges and Logos cards. The menu
    // bar section has the same cards as Plugins and VMs, plus the footer switch and the status
    // island card.
    var cV = card(T("Stil", "Style"));
    cV.appendChild(colourRow("tt.stylevms"));
    cV.appendChild(tabviewRow("vms", syncVmsBar));
    var cH = card(T("Stil", "Style"));
    cH.appendChild(colourRow("tt.styleheader"));
    // The footer bar is hidden by default. header.js applies it, and it sits in the Theming card
    // rather than here: it is one global on/off for a page element, like density and tile size,
    // not part of the header area itself.
    if (themingCard) {
      var cHf = el("div", "tt-set-row tt-set-inline");
      var cHfL = el("span", "tt-set-lblwrap");
      cHfL.appendChild(el("span", null, T("Fußleiste ausblenden", "Hide footer bar")));
      cHfL.appendChild(infoIcon(T("Blendet die untere Statusleiste komplett aus.", "Hides the bottom status bar completely.")));
      cHf.appendChild(cHfL);
      cHf.appendChild(toggle(get("tt.footer", "1") !== "0", function (v) { set("tt.footer", v ? "1" : "0"); syncHeaderBar(); }));
      themingCard.appendChild(cHf);
    }
    var cSh = card(T("Stil", "Style"));
    cSh.appendChild(colourRow("tt.styleshares"));
    cSh.appendChild(tabviewRow("shares", syncSharesBar));
    var cShV = card(T("Ansicht", "View"));
    shareViewRow(cShV);
    wrapShares.appendChild(cShV);
    var cSet = card(T("Stil", "Style"));
    cSet.appendChild(colourRow("tt.stylesettings"));
    // tile size of the /Settings + /Tools grid is the GLOBAL tt.sgsize control in Allgemein (no per-tab copy).
    var cFav = card(T("Stil", "Style"));
    cFav.appendChild(colourRow("tt.stylefavorites"));
    var cStart = card(T("Stil", "Style"));
    cStart.appendChild(colourRow("tt.stylemain"));
    cStart.appendChild(tabviewRow("main", syncSharesBar));
    var cDisks = card(T("Ansicht", "View"));
    diskViewRow(cDisks);
    wrapStart.appendChild(cDisks);
    wrapHeader.appendChild(cH); wrapShares.appendChild(cSh); wrapPlugin.appendChild(cP); wrapVms.appendChild(cV); wrapSettings.appendChild(cSet); wrapFavorites.appendChild(cFav); wrapStart.appendChild(cStart);
    var cTools = card(T("Stil", "Style"));
    cTools.appendChild(colourRow("tt.styletools"));
    wrapTools.appendChild(cTools);
    function syncPluginsBar() { try { if (typeof window.ttPluginsApply === "function") window.ttPluginsApply(); } catch (e) {} }
    function syncVmsBar() { try { if (typeof window.ttVmsApply === "function") window.ttVmsApply(); } catch (e) {} }
    buildStyleCards("tth.", wrapHeader, [], true);
    // Kopfbereich covers the main menu bar AND the top strip: the Status-Insel (top strip)
    // belongs to THIS area. header.js renders it and reads tt.island / tt.tempwarn live.
    (function () {
      var cI = card(T("Status-Insel", "Status island"), T("Die Status-Insel im oberen Streifen gehört zum Kopfbereich.", "The status island in the top strip belongs to the header area."));
      // What the island shows only matters while it is shown, so those rows are shut while it is off.
      var shown = [];
      var gate = function () { var on = get("tt.island", "1") !== "0"; shown.forEach(function (r) { setRowEnabled(r, on); }); };
      cI.appendChild(toggleRow(T("Status-Insel anzeigen", "Show status island"), T("Zeigt oben rechts die Insel mit den Werten des Servers.", "Shows the island with the server's readings at the top right."), get("tt.island", "1") !== "0", function (v) { set("tt.island", v ? "1" : "0"); gate(); syncHeaderBar(); }));
      // one switch per chip; header.js renders them in a fixed order and reads the keys live
      shown.push(cI.appendChild(el("div", "tt-set-lbl", T("Angezeigte Elemente", "Shown elements"))));
      [
        ["uptime", T("Betriebszeit", "Uptime"), T("Wie lange der Server schon läuft.", "How long the server has been running.")],
        ["os", T("Unraid-Edition", "Unraid edition"), T("Welche Unraid-Lizenz der Server hat, etwa Plus oder Pro.", "Which Unraid licence the server has, such as Plus or Pro.")],
        ["version", T("Unraid-Version", "Unraid version"), T("Die Unraid-Version, die gerade läuft.", "The Unraid version that is running.")],
        ["array", T("Array-Zustand", "Array state"), T("Ob das Array gestartet oder gestoppt ist.", "Whether the array is started or stopped.")],
        ["fill", T("Array-Füllstand", "Array usage"), T("Wie voll das Array ist, als Balken mit Prozentwert.", "How full the array is, as a bar with a percentage.")],
        ["ram", T("RAM-Auslastung", "RAM usage"), T("Wie viel Arbeitsspeicher belegt ist.", "How much memory is in use.")],
        ["cpu", T("CPU-Last", "CPU load"), T("Wie stark der Prozessor gerade arbeitet.", "How busy the processor is right now.")],
        ["containers", T("Laufende Container", "Running containers"), T("Wie viele Container laufen und wie viele gestoppt sind.", "How many containers are running and how many are stopped.")],
        ["net", T("Netzwerk-Traffic", "Network traffic"), T("Wie viel der Server gerade empfängt und sendet.", "How much the server is receiving and sending right now.")],
        ["temps", T("Temperaturen", "Temperatures"), T("Die Temperaturen von Prozessor und Mainboard, farbig ab der Warnschwelle.", "The processor and board temperatures, coloured from the warning threshold up.")]
      ].forEach(function (it) {
        shown.push(cI.appendChild(toggleRow(it[1], it[2], get("tt.isl." + it[0], "1") !== "0", function (v) { set("tt.isl." + it[0], v ? "1" : "0"); syncHeaderBar(); })));
      });
      shown.push(cI.appendChild(tempWarnRow(syncHeaderBar)));
      gate();
      wrapHeader.appendChild(cI);
    })();
    // The main-tab icons are markup TowerTorch inserts rather than a native element, so they get an on/off
    // of their own. header.js reads the key live and both inserts and removes them on a flip;
    // nothing else clears an icon already in the DOM.
    (function () {
      var cT = card(T("Haupttabs", "Main tabs"), T("Icon (Tabler, MIT-lizenziert) und/oder Text vor jedem Haupttab-Namen (Übersicht, Docker, VMs, …). Beides aus ist möglich, zeigt dann eine leere Pille.", "Icon (Tabler, MIT licensed) and/or text for every main tab label (Dashboard, Docker, VMs, …). Turning both off is possible and shows an empty pill."));
      cT.appendChild(toggleRow(T("Icons anzeigen", "Show icons"), T("Setzt vor jeden Tab der Menüleiste ein kleines Symbol.", "Puts a small icon before every tab in the menu bar."), get("tt.tabicons", "1") !== "0", function (v) { set("tt.tabicons", v ? "1" : "0"); try { window.ttTabIcons && window.ttTabIcons(); } catch (e) {} }));
      // an icon-only mode beside the icon switch, in the same card, since both fill the same pill
      cT.appendChild(toggleRow(T("Text anzeigen", "Show text"), T("Zeigt den Namen in jedem Tab, ohne ihn bleibt nur das Symbol.", "Shows the name in each tab, without it only the icon stays."), get("tt.tabtext", "1") !== "0", function (v) { set("tt.tabtext", v ? "1" : "0"); try { window.ttTabIcons && window.ttTabIcons(); } catch (e) {} }));
      wrapHeader.appendChild(cT);
    })();
    // GlimStone's label engine on Unraid's own buttons, beside the main tabs' icon and text.
    // labels.js reads the key on every page and redraws at once on a change.
    (function () {
      var LM = ["text", "textGlyph", "glyph", "reactive"], cur = get("tt.labels.buttons", "textGlyph");
      var cL = card(T("Beschriftungen", "Labels"), T("Wie viel von einem Bedienelement gezeigt wird: seine Wörter, sein Symbol oder beides.", "How much of a control is shown: its words, its symbol, or both."));
      cL.appendChild(dropRow(T("Buttons", "Buttons"),
        [["text", T("Text", "Text"), "IconLabelText"], ["textGlyph", T("Text und Symbol", "Text and symbol"), "IconLabelTextGlyph"], ["glyph", T("Symbol", "Symbol"), "IconLabelGlyph"], ["reactive", T("Reaktiv", "Reactive"), "IconLabelReactive"]],
        LM.indexOf(cur) < 0 ? "textGlyph" : cur,
        function (v) { set("tt.labels.buttons", v); try { window.ttLabelsApply && window.ttLabelsApply(); } catch (e) {} },
        T("Gilt für Unraids eigene Buttons, die TowerTorch als Badge zeichnet. Reaktiv zeigt nur das Symbol und blendet die Wörter ein, sobald du darauf zeigst oder sie mit der Tastatur erreichst. Ein Button ohne passendes Symbol behält seinen Text.",
          "Applies to Unraid's own buttons that TowerTorch draws as badges. Reactive shows the symbol alone and slides the words in when you point at it or reach it with the keyboard. A button without a matching symbol keeps its text.")));
      wrapHeader.appendChild(cL);
    })();
    // The server name's look. header.js reads the tt.brand.* keys live and inlines them, so the
    // real header is the preview. The look is set with dropdowns, the size also by a value of its
    // own, and the colour with a picker like every other colour control here.
    (function () {
      var cB = card(T("Servername", "Server name"), T("Aussehen des Servernamens oben links. Änderungen erscheinen live im Kopfbereich.", "Look of the server name at the top left. Changes appear live in the header."));
      // A name for TowerTorch's header alone: Unraid's own server name stays as it is, and an empty field
      // shows it again. The field shows it as the placeholder, read where header.js reads it.
      var nmRow = el("div", "tt-set-row"), nmL = el("span", "tt-set-rl", T("Angezeigter Name", "Display name"));
      nmL.appendChild(infoIcon(T("Der Name, den TowerTorch oben links im Kopfbereich zeigt. Leer zeigt Unraids Servernamen. Unraids eigener Servername bleibt dabei, wie er ist.", "The name TowerTorch shows at the top left of the header. Empty shows Unraid's server name. Unraid's own server name stays as it is.")));
      var nmIn = el("input", "tt-set-txt"); nmIn.id = "tt-set-brandname"; nmIn.type = "text"; nmIn.maxLength = 40; nmIn.spellcheck = false;
      nmIn.value = get("tt.brand.name", ""); nmIn.placeholder = (document.title.split("/")[0] || "").trim() || "Unraid";
      nmIn.addEventListener("input", function () { var v = nmIn.value.trim(); if (v) set("tt.brand.name", v); else del("tt.brand.name"); syncHeaderBar(); });
      nmRow.appendChild(nmL); nmRow.appendChild(nmIn); cB.appendChild(nmRow);
      cB.appendChild(toggleRow(T("Logo zeigen", "Show logo"), T("Zeigt das Logo links vom Servernamen, dasselbe wie auf der Anmeldeseite. Ein eigenes wählst du unter Theming bei Logo, ohne eines ist es das TowerTorch-Zeichen. Es wächst mit der Größe des Namens.", "Shows the logo left of the server name, the same one as on the login page. Pick your own under Theming at Logo; without one it is the TowerTorch mark. It grows with the name's size."), get("tt.brand.logo", "0") === "1", function (v) { set("tt.brand.logo", v ? "1" : "0"); syncHeaderBar(); }));
      var SZ = ["16", "18", "20", "22", "24", "26", "28", "30", "32", "36", "40", "44", "48", "56", "64"].map(function (s) { return [s, s + " px"]; });
      cB.appendChild(ownValueRow({
        key: "tt.brand.size", def: "30", min: 10, max: 120, unit: "px", presets: SZ,
        label: T("Größe", "Size"),
        aria: T("Eigene Schriftgröße in px", "Own font size in px"),
        help: T("Die Schriftgröße des Servernamens.", "The font size of the server name.")
      }, syncHeaderBar));
      cB.appendChild(dropRow(T("Stärke", "Weight"), [["300", T("Dünn", "Thin"), "IconWeightThin"], ["400", "Normal", "IconWeightRegular"], ["500", "Medium", "IconWeightMedium"], ["650", T("Halbfett", "Semibold"), "IconWeightSemibold"], ["800", T("Fett", "Bold"), "IconWeightBold"]], get("tt.brand.weight", "650"), function (v) { set("tt.brand.weight", v); syncHeaderBar(); },
        T("Wie kräftig der Servername geschrieben ist.", "How heavy the server name is set.")));
      cB.appendChild(dropRow(T("Kursiv", "Italic"), [["0", T("Normal", "Normal"), "IconUpright"], ["1", T("Kursiv", "Italic"), "IconItalic"]], get("tt.brand.italic", "0"), function (v) { set("tt.brand.italic", v); syncHeaderBar(); },
        T("Stellt den Servernamen schräg.", "Sets the server name in italics.")));
      // System faces, which render where the client has them. The Google families below are
      // downloaded, so they render anywhere.
      var SYS = [
        ['Arial,Helvetica,sans-serif', "Arial"],
        ['"Arial Black",Gadget,sans-serif', "Arial Black"],
        ['Bahnschrift,"DIN",sans-serif', "Bahnschrift"],
        ['Baskerville,"Baskerville Old Face",serif', "Baskerville"],
        ['"Bodoni MT","Didot",serif', "Bodoni"],
        ['"Book Antiqua","Palatino Linotype",serif', "Book Antiqua"],
        ['Calibri,"Segoe UI",sans-serif', "Calibri"],
        ['Cambria,Georgia,serif', "Cambria"],
        ['Candara,"Segoe UI",sans-serif', "Candara"],
        ['"Cascadia Code","Cascadia Mono",Consolas,monospace', "Cascadia"],
        ['"Century Gothic","Apple Gothic",sans-serif', "Century Gothic"],
        ['Consolas,"Lucida Console",monospace', "Consolas"],
        ['Constantia,Georgia,serif', "Constantia"],
        ['Corbel,"Segoe UI",sans-serif', "Corbel"],
        ['"Courier New",Courier,monospace', "Courier New"],
        ['Didot,"Bodoni MT",serif', "Didot"],
        ['"Franklin Gothic Medium","Arial Narrow",sans-serif', "Franklin Gothic"],
        ['Futura,"Trebuchet MS",sans-serif', "Futura"],
        ['Garamond,"Times New Roman",serif', "Garamond"],
        ['Geneva,Verdana,sans-serif', "Geneva"],
        ['Georgia,"Times New Roman",serif', "Georgia"],
        ['"Gill Sans","Gill Sans MT",sans-serif', "Gill Sans"],
        ['"Helvetica Neue",Helvetica,Arial,sans-serif', "Helvetica Neue"],
        ['"Hoefler Text",Georgia,serif', "Hoefler Text"],
        ['Impact,Charcoal,sans-serif', "Impact"],
        ['"Lucida Console",Monaco,monospace', "Lucida Console"],
        ['Menlo,Monaco,monospace', "Menlo"],
        ['Monaco,"Lucida Console",monospace', "Monaco"],
        ['Optima,Segoe,sans-serif', "Optima"],
        ['"Palatino Linotype","Book Antiqua",Palatino,serif', "Palatino"],
        ['Perpetua,Georgia,serif', "Perpetua"],
        ['"Segoe UI",system-ui,sans-serif', "Segoe UI"],
        ['Tahoma,Geneva,sans-serif', "Tahoma"],
        ['"Times New Roman",Times,serif', "Times New Roman"],
        ['"Trebuchet MS",Helvetica,sans-serif', "Trebuchet MS"],
        ['Verdana,Geneva,sans-serif', "Verdana"]
      ];
      var GF = (window.TTTheme && window.TTTheme.gfonts) ? window.TTTheme.gfonts : [];
      var rest = SYS.slice();
      GF.forEach(function (gf) { var val = '"' + gf[0] + '",' + gf[1]; rest.push([val, gf[0], val]); }); // Google faces (always render)
      rest.sort(function (a, b) { return a[1].localeCompare(b[1]); });   // system and Google faces in one alphabetical list
      var FONTS = [["", T("Standard", "Default")], ['system-ui,-apple-system,"Segoe UI",sans-serif', "System"]]
        .concat(rest).map(function (f) { return [f[0], f[1], f[2] || f[0]]; }); // o[2] = self-preview face
      // load the Google faces so their dropdown previews (and any chosen one on this page) actually render
      try { if (window.TTTheme && window.TTTheme.loadGFonts) window.TTTheme.loadGFonts(GF.map(function (gf) { return gf[0]; })); } catch (e) {}
      cB.appendChild(dropRow(T("Schriftart", "Font"), FONTS, get("tt.brand.font", ""), function (v) { set("tt.brand.font", v); syncHeaderBar(); },
        T("Die Schrift des Servernamens. Standard nimmt Unraids eigene.", "The server name's font. Default uses Unraid's own.")));
      var brandCol = colourField(get("tt.brand.color", ""), function (v) { if (v) set("tt.brand.color", v); else del("tt.brand.color"); syncHeaderBar(); }, { fallback: "#f4f4f4", placeholder: "#F4F4F4", clearable: true });
      cB.appendChild(fieldRow(T("Farbe", "Colour"), T("Ein leeres Hex-Feld lässt den Namen in der hellen Standardfarbe.", "An empty hex field leaves the name in the light default colour."), brandCol));
      wrapHeader.appendChild(cB);
    })();
    // One show-and-hide per utility icon in the top right; on means visible. header.js stamps a
    // class per key, which the sheet hides the matching button on. The keys are the native button
    // classes.
    (function () {
      var cIc = card(T("Kopf-Icons", "Header icons"), T("Blende einzelne Icons oben rechts aus. Aus heißt versteckt.", "Hide individual icons in the top right. Off means hidden."));
      // The help icon is absent because its inline help moved into the bubbles, and the bell and
      // burger because they are integral: hiding one left its badge without an icon.
      [
        ["lang", T("Sprache", "Language"), T("Zeigt den Knopf, der die Sprache wechselt.", "Shows the button that switches the language.")],
        ["search", T("Suche", "Search"), T("Zeigt den Knopf für die Suche.", "Shows the search button.")],
        ["logout", T("Abmelden", "Logout"), T("Zeigt den Knopf zum Abmelden.", "Shows the button that logs you out.")],
        ["terminal", T("Terminal", "Terminal"), T("Zeigt den Knopf, der ein Terminal auf dem Server öffnet.", "Shows the button that opens a terminal on the server.")],
        ["browse", T("Datei-Verwaltung", "File manager"), T("Zeigt den Knopf, der die Datei-Verwaltung öffnet.", "Shows the button that opens the file manager.")],
        ["feedback", T("Feedback", "Feedback"), T("Zeigt den Knopf, mit dem du Lime Technology Feedback schickst.", "Shows the button that sends feedback to Lime Technology.")],
        ["info", T("Info", "Info"), T("Zeigt den Knopf mit den Systeminfos des Servers.", "Shows the button with the server's system info.")],
        ["log", T("Protokoll", "Log"), T("Zeigt den Knopf, der das Systemprotokoll öffnet.", "Shows the button that opens the system log.")]
      ].forEach(function (ic) {
        cIc.appendChild(toggleRow(ic[1], ic[2], get("tt.hideicon." + ic[0], "0") === "0", function (v) { set("tt.hideicon." + ic[0], v ? "0" : "1"); syncHeaderBar(); }));
      });
      wrapHeader.appendChild(cIc);
    })();
    buildStyleCards("ttsh.", wrapShares, [], true); // the shares tab pills are glyphs, so badges only
    buildStyleCards("tts.", wrapSettings, ["fa-cog", "fa-globe", "fa-star"], false); // the settings tiles are glyphs, so the preview shows sample ones
    buildStyleCards("ttt.", wrapTools, ["fa-wrench", "fa-terminal", "fa-hdd-o"], false);
    buildStyleCards("ttp.", wrapPlugin, ["/plugins/dynamix.plugin.manager/images/dynamix.plugin.manager.png", "/plugins/dynamix.docker.manager/images/dynamix.docker.manager.png", "/plugins/towertorch/images/towertorch.png"]);
    buildStyleCards("ttv.", wrapVms, ["/plugins/dynamix.vm.manager/templates/images/linux.png", "/plugins/dynamix.vm.manager/templates/images/windows.png", "/plugins/towertorch/images/towertorch.png"]);
    buildStyleCards("ttf.", wrapFavorites, ["fa-star", "fa-heart", "fa-cog"], false); // glyph tiles again
    buildStyleCards("ttm.", wrapStart, [], true); // /Main has value and name badges but no per-row logos
    // Export, import and reset of every tt-family setting, one row in the Theming card with the
    // three buttons together at its end.
    (function () {
      var cX = themingCard;
      var lblw = el("span", "tt-set-lblwrap");
      lblw.appendChild(el("span", null, T("Sichern & Übertragen", "Backup & transfer")));
      lblw.appendChild(infoIcon(T("Exportiert alle TowerTorch-Einstellungen (tt.*-Schlüssel) als JSON-Datei. Der Import schreibt sie zurück und lädt die Seite neu.", "Exports every TowerTorch setting (tt.* keys) as a JSON file. Import writes them back and reloads the page.")));
      var ex = labelled(el("span", "tt-btn tt-set-xbtn"), "Export", T("Exportieren", "Export"));
      ex.addEventListener("click", function () {
        try {
          // every tt-family key but tt.stateCache, the same set the engine mirrors
          var blob = new Blob([JSON.stringify(collectUISettings(), null, 2)], { type: "application/json" });
          var a = el("a"); a.href = URL.createObjectURL(blob); a.download = "towertorch-settings.json";
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        } catch (e) { failed(ex, T("Export fehlgeschlagen: ", "Export failed: ") + ((e && e.message) || e)); }
      });
      var im = labelled(el("span", "tt-btn tt-set-xbtn"), "Import", T("Importieren", "Import"));
      var fin = el("input"); fin.type = "file"; fin.accept = ".json,application/json"; fin.style.display = "none";
      fin.addEventListener("change", function () {
        var f = fin.files && fin.files[0]; fin.value = ""; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          var o = null;
          try { o = JSON.parse(String(rd.result)); } catch (e) { failed(im, T("Keine gültige JSON-Datei.", "Not a valid JSON file.")); return; }
          if (window.TTTheme) o = window.TTTheme.backupWithCurrentKeys(o);
          // it has to be a flat object of tt-family string keys, and never tt.stateCache
          var ks = o && typeof o === "object" && !Array.isArray(o) ? Object.keys(o) : [];
          var bad = ks.filter(function (k) { return !/^tt[a-z]*\./.test(k) || k === "tt.stateCache" || typeof o[k] !== "string"; });
          if (!ks.length || bad.length) { failed(im, T("Ungültiges Format: erwartet wird ein flaches Objekt mit tt.*-Textwerten.", "Invalid format: expected a flat object of tt.* string values.")); return; }
          var w = window.__ttLS || localStorage.setItem.bind(localStorage); // a raw write, bypassing the mirror debounce
          ks.forEach(function (k) { try { w(k, o[k]); } catch (e) {} });
          // The engine mirror is written before the reload: the reloaded page adopts ui_settings
          // from the engine, which would otherwise revert the import.
          withConfigLock(function () {
            return api("GET", "config").then(function (c) {
              if (!c || typeof c !== "object") return;
              var u = c.ui_settings || {};
              ks.forEach(function (k) { u[k] = o[k]; });
              c.ui_settings = u;
              return api("PUT", "config", c);
            });
          }).then(function () { location.reload(); }, function () { location.reload(); });
        };
        rd.onerror = function () { failed(im, T("Datei konnte nicht gelesen werden.", "Could not read the file.")); };
        rd.readAsText(f);
      });
      im.addEventListener("click", function () { fin.click(); });
      // Reset clears every tt.* key and the engine mirror and reloads, after a window has asked.
      // The start plan and the engine config outside ui_settings stay.
      var rs = labelled(el("span", "tt-btn tt-set-xbtn"), "Refresh", T("Alles zurücksetzen", "Reset all"));   // the colour of Export and Import beside it, never red
      if (window.TTTheme) window.TTTheme.pressable(rs);   // focus comes back here when the window closes
      rs.addEventListener("click", function () {
        if (!window.TTTheme || !window.TTTheme.ask) return;
        window.TTTheme.ask({
          title: T("Alle Einstellungen zurücksetzen?", "Reset all settings?"),
          text: T("Alles, was TowerTorch im Browser speichert, also Farben, Form und Bereiche, geht auf den Standard zurück, die Kopie in der Engine auch. Danach lädt die Seite neu. Startplan, Zeitpläne, Limits und Benachrichtigungen bleiben.",
            "Everything TowerTorch keeps in the browser, such as colours, shape and areas, goes back to its default, including the engine's copy, and the page reloads. The start plan, schedules, limits and notifications stay."),
          ok: T("Zurücksetzen", "Reset"), glyph: "Refresh", cancel: T("Abbrechen", "Cancel"), danger: true, opener: rs, onOk: resetAll
        });
      });
      function resetAll() {
        try {
          var kill = []; for (var i9 = 0; i9 < localStorage.length; i9++) { var k9 = localStorage.key(i9); if (k9 && /^tt[a-z]*\./.test(k9) && k9 !== "tt.stateCache") kill.push(k9); }
          kill.forEach(function (k9) { try { localStorage.removeItem(k9); } catch (e9) {} });
          withConfigLock(function () { return api("GET", "config").then(function (c) { if (!c || typeof c !== "object") return; c.ui_settings = {}; return api("PUT", "config", c); }); })
            .then(function () { location.reload(); }, function () { location.reload(); });
        } catch (e) { failed(rs, T("Zurücksetzen fehlgeschlagen: ", "Reset failed: ") + ((e && e.message) || e)); }
      }
      var brow = el("div", "tt-set-row tt-set-inline"), bend = el("span", "tt-set-colend");
      bend.appendChild(ex); bend.appendChild(im); bend.appendChild(rs);
      brow.appendChild(lblw); brow.appendChild(bend);
      cX.appendChild(brow); cX.appendChild(fin);
    })();
    // The search filters cards and rows across every tab, matching a row's text and the
    // explanations in its bubbles, so a word that only stands in an (i) still finds its row. An
    // empty query restores the tabbed view.
    var searchEmpty = el("div", "tt-set-empty"); searchEmpty.style.display = "none";
    searchEmpty.innerHTML = '<span class="glim-empty-art" aria-hidden="true">' + window.TTPictures.emptyArt.search + '</span>';
    var emptyText = el("div"), emptyTitle = el("div", "tt-set-empty-t", T("Keine Treffer", "No matches")), emptyHint = el("div", "tt-set-empty-h");
    emptyText.appendChild(emptyTitle); emptyText.appendChild(emptyHint); searchEmpty.appendChild(emptyText);
    main.appendChild(searchEmpty);
    function restore() {
      Array.prototype.forEach.call(root.querySelectorAll(".tt-set-card, .tt-set-row, .tt-set-lbl, .tt-set-prose, .tt-ver-head, .tt-ver-foot, .tt-ver-row"), function (e9) { e9.style.removeProperty("display"); });
      searchEmpty.style.display = "none";
      var st9 = localStorage.getItem("tt.settab"), ix9 = 0; SECS.forEach(function (sc9, j9) { if (sc9.id === st9) ix9 = j9; }); showSec(ix9);
    }
    function runFilter(q) {
      var raw = (q || "").trim(); q = raw.toLowerCase();
      if (!q) { restore(); return; }
      // The matches come from every tab, so no tile is the chosen one while a query stands.
      tabBtns.forEach(function (b) { b.classList.remove("tt-set-tab-on"); b.removeAttribute("aria-current"); });
      SECS.forEach(function (sc9) { sc9.w.style.display = ""; });
      var shown = 0;
      Array.prototype.forEach.call(root.querySelectorAll(".tt-set-card"), function (cardEl) {
        var h9 = cardEl.querySelector(".tt-set-h"), titleHit = !!h9 && searchText(h9).indexOf(q) >= 0, any = false;
        Array.prototype.forEach.call(cardEl.querySelectorAll(".tt-set-row, .tt-set-lbl, .tt-set-prose, .tt-ver-head, .tt-ver-foot, .tt-ver-row"), function (r9) {
          var hit = titleHit || searchText(r9).indexOf(q) >= 0; r9.style.display = hit ? "" : "none"; if (hit) any = true;
        });
        cardEl.style.display = (titleHit || any) ? "" : "none";
        if (titleHit || any) shown++;
      });
      // The fortress card has no rows of TowerTorch's, so it stays as a whole while its text matches.
      var fortressHit = searchText(wrapFortress).indexOf(q) >= 0;
      wrapFortress.style.display = fortressHit ? "" : "none";
      if (fortressHit) shown++;
      emptyHint.textContent = T("Keine Einstellung enthält „" + raw + "“.", "No setting contains “" + raw + "”.");
      searchEmpty.style.display = shown ? "none" : "";
    }
    // The Info tab in GlimStone's order: Version, Components, Help, About.
    (function () {
      wrapInfo.appendChild(versionCard());
      wrapInfo.appendChild(componentsCard());

      var cHelp = card(T("Hilfe", "Help"));
      cHelp.appendChild(el("p", "tt-set-prose", T("Probleme, Wünsche oder Verbesserungsvorschläge? Mach gern ein Issue auf GitHub auf, oder schau auf Discord vorbei.", "Problems, wishes or suggestions? You're welcome to open an issue on GitHub, or come say hi on Discord.")));
      var hrow = el("div", "tt-rbtn-rows");
      hrow.appendChild(readmeBtn({ brand: "github", name: "GitHub", mark: BRAND_MARKS.github, href: REPO }));
      hrow.appendChild(readmeBtn({ brand: "discord", name: "Discord", mark: BRAND_MARKS.discord, href: DISCORD }));
      var bug = readmeBtn({ brand: "house", name: T("Fehlerbericht", "Bug report"), sub: T("Herunterladen", "Download"), mark: BRAND_MARKS.bug, run: function () { downloadBugReport(bug); } });
      hrow.appendChild(bug);
      cHelp.appendChild(hrow);
      wrapInfo.appendChild(cHelp);

      var cAbout = card(T("Über", "About"));
      cAbout.appendChild(el("p", "tt-set-prose", T("TowerTorch schmiede ich ganz allein, in meiner Freizeit, an einem Schreibtisch, der schon bessere Burgen gesehen hat. Ich bin ein einfacher Ritter ohne volle Schatzkammer und meine Apps bringen mir keinen einzigen Taler ein. Jede Zeile Code, jede Übersetzung und jeder gefixte Fehler entsteht in meinen freien Stunden.", "I forge TowerTorch all on my own, in my spare time, at a desk that has seen better castles. I'm a simple knight without a full treasury, and my apps don't earn me a single coin. Every line of code, every translation and every bug I fix comes out of my free hours.")));
      cAbout.appendChild(el("p", "tt-set-prose", T("Leistet dir TowerTorch treue Dienste, dann wirf deinem Ritter eine Münze zu. Das hilft mir wirklich, hält das Feuer in der Schmiede am Brennen und zahlt den Kaffee oder die Spezi. Je nach Laune.", "If TowerTorch serves you well, toss a coin to your knight. It really helps, keeps the fire in the forge burning and pays for the coffee or the cola. Depends on my mood.")));
      // The give row in its house form: hosted pages first, the wallet last. Each opens its window
      // in the page (give.js) and keeps its address for a middle click.
      var give = el("div", "tt-rbtn-rows tt-set-give"), G = window.TTGive || {};
      give.appendChild(readmeBtn({ brand: "coffee", name: "Buy me a coffee", art: BRAND_MARKS.coffee, href: "https://buymeacoffee.com/junkerderprovinz", open: G.coffee }));
      give.appendChild(readmeBtn({ brand: "paypal", name: "PayPal", mark: BRAND_MARKS.paypal, href: "https://www.paypal.com/donate/?hosted_button_id=76FVV52TKXTUS", open: G.paypal }));
      give.appendChild(readmeBtn({ brand: "bitcoin", name: T("Krypto", "Crypto"), mark: BRAND_MARKS.bitcoin, href: "https://junkerderprovinz.github.io/junkerderprovinz/", open: G.crypto }));
      cAbout.appendChild(give);
      wrapInfo.appendChild(cAbout);
    })();
    refreshTabs();
    // tt.settab holds a section id; an older numeric index, or anything unknown, lands on the
    // first section.
    var st0 = localStorage.getItem("tt.settab"), ix0 = 0;
    SECS.forEach(function (sc9, j9) { if (sc9.id === st0) ix0 = j9; });
    showSec(ix0);
    setSearch.addEventListener("input", function () { runFilter(setSearch.value); });
    paintPrev(); paintToggles(); paintSelects(); paintCardHeads();
    if (window.scrollY !== keepY) window.scrollTo(0, keepY);
  }
  // This page's own .tt-dsel dropdowns take the colour mode through the painter every area shares
  // (tt-theme.js); without the stamp each option would show the flat accent in rainbow and flag
  // mode. It runs from the same render step as paintToggles(), so the two cannot drift apart.
  function paintSelects() { try { if (window.TTTheme && window.TTTheme.paintSelects) window.TTTheme.paintSelects(root || document); } catch (e) {} }
  // The shaping interface saves as it changes, once typing has been quiet for a moment, keeping
  // what was typed. Each save reads the live config, changes its own field and writes it back, so
  // the schedules, the watchdogs and the rest survive, and a failed read writes nothing.
  function saveConfigField(change) {
    return withConfigLock(function () {
      return api("GET", "config").then(function (c) {
        if (!c || typeof c !== "object") throw new Error("config unreadable");
        change(c);
        return api("PUT", "config", c).then(function () { fullConfig = c; });
      });
    });
  }
  var quietT = {};
  function afterQuiet(key, fn) { clearTimeout(quietT[key]); quietT[key] = setTimeout(fn, 800); }
  function saveShape(ctl) {
    return saveConfigField(function (c) { c.shape_iface = shapeIface || ""; })
      .catch(function (e) { failed(ctl, /bad shaping interface/.test(String(e && e.message)) ? T("Ungültige Schnittstelle", "Invalid interface") : T("Nicht gespeichert. Ist die Engine erreichbar?", "Not saved. Is the engine reachable?")); });
  }
  // dark text on a light background and white on a dark one, by perceived luminance
  function idealText(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return "#fff"; var n = parseInt(m[1], 16), lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; var L = 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255), w = 1.05 / (L + 0.05), g = 22; if (w > (L + 0.05) / (lin(g) + 0.05) && w >= 4.5) return "#fff"; while ((L + 0.05) / (lin(g) + 0.05) < 4.5) g--; return "#" + ("0" + g.toString(16)).slice(-2).repeat(3); }
  // The preview uses the real palette, so it matches what the Docker tab shows.
  function paintPrev() { var p = document.getElementById("tt-set-prev"); if (!p) return; var DEF = (window.TTTheme && window.TTTheme.RB) || ["#FF8389", "#FF832B", "#FCC419", "#6FDC8C", "#3DDBD9", "#1D99F3", "#BE95FF", "#FF7EB6"]; var pal = DEF; try { var fj = get("tt.flagmode", "0") === "1" ? JSON.parse(get("tt.flagpal", "null")) : null; var j = (fj && fj.length) ? fj : JSON.parse(get("tt.rbpal", "null")); if (j && j.length) pal = j; } catch (e) {} if (window.TTTheme && window.TTTheme.surfacePalette) pal = window.TTTheme.surfacePalette(pal, accent); Array.prototype.slice.call(p.children).forEach(function (b, i) { var c = rainbow ? pal[i % pal.length] : accent; b.style.background = c; b.style.color = idealText(c); }); }
  // Every toggle on this page follows the colour engine. In rainbow mode each takes its own slot
  // from the shared seed, as the badges elsewhere do; otherwise the stamp is cleared and the
  // track's CSS falls back through the shared vars to the accent.
  function paintToggles() {
    if (!root) return;
    var rbC = (window.TTTheme && window.TTTheme.rbColor) || function (i, a) { return a; };
    var tgls = root.querySelectorAll(".tt-set-toggle, .tt-set-mode .tt-seg-on");   // the chosen mode wears a colour of its own, like a switch
    for (var i = 0; i < tgls.length; i++) {
      var t = tgls[i];
      if (rainbow) { var c = rbC(i, accent); t.style.setProperty("--tt-rb-c", c); t.style.setProperty("--tt-rb-ct", idealText(c)); }
      else { t.style.removeProperty("--tt-rb-c"); t.style.removeProperty("--tt-rb-ct"); }
    }
    // A lit view sketch wears the colour of the segment chosen above it, so the two always agree.
    Array.prototype.forEach.call(root.querySelectorAll(".tt-set-viewslot"), function (slot) {
      var on = slot.querySelector(".tt-set-mode .tt-seg-on"), c = on ? on.style.getPropertyValue("--tt-rb-c") : "";
      Array.prototype.forEach.call(slot.closest(".tt-set-card").querySelectorAll(".tt-set-vp"), function (fig) {
        if (c && fig.classList.contains("tt-set-vp-on")) fig.style.setProperty("--tt-rb-c", c); else fig.style.removeProperty("--tt-rb-c");
      });
    });
  }
  // A card title counts through the palette from the first card of its own tab, so every tab
  // starts on the same hue. Without rainbow the stamp goes and the badge falls back to the accent.
  function paintCardHeads() {
    var rbC = (window.TTTheme && window.TTTheme.rbColor) || function (i, a) { return a; };
    Array.prototype.forEach.call(root.querySelectorAll(".tt-set-wrap"), function (w) {
      Array.prototype.forEach.call(w.querySelectorAll(".tt-set-card > .tt-set-h"), function (h, i) {
        if (rainbow) { var c = rbC(i, accent); h.style.setProperty("--tt-rb-c", c); h.style.setProperty("--tt-rb-ct", idealText(c)); }
        else { h.style.removeProperty("--tt-rb-c"); h.style.removeProperty("--tt-rb-ct"); }
      });
    });
  }
  function thc(t) { var e = el("th", null, t); return e; }
  // Each cell of the badge-visibility matrix is GlimStone's slim checkbox in its badge's colour,
  // drawn on the input so the code keeps reading .checked. The row and the column heading name it.
  function chkCell(key, v, color, name) { var td = el("td", "tt-set-chk"); var cb = el("input", "tt-checkbox"); cb.type = "checkbox"; cb.setAttribute("aria-label", name); cb.checked = !!(colview[key] && colview[key][v]); if (rainbow && color) { cb.style.setProperty("--tt-rb-c", color); cb.style.setProperty("--tt-rb-ct", idealText(color)); } cb.addEventListener("change", function () { var cur = colview[key] || { s: true, a: true }; colview[key] = { s: cur.s, a: cur.a }; colview[key][v] = cb.checked; set("tt.colview2", JSON.stringify(colview)); }); td.appendChild(cb); return td; }
  function fill(s, vals) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in vals ? vals[k] : m; }); }
  // "3 minutes ago" or "yesterday" in the page's language, the way GlimStone's timeAgo says it.
  function timeAgo(at, now) {
    var f = new Intl.RelativeTimeFormat(de ? "de" : "en", { numeric: "auto" }), value = Math.round((at - now) / 1000);
    var steps = [["second", 60], ["minute", 60], ["hour", 24]];
    for (var i = 0; i < steps.length; i++) {
      if (Math.abs(value) < steps[i][1]) return f.format(i ? value : 0, steps[i][0]);
      value = Math.round(value / steps[i][1]);
    }
    return f.format(value, "day");
  }
  // A version reads as plain text and opens the newest release of its project, so a number never
  // leads to a tag that a folded patch took away. A build that is no release, such as dev, says so
  // and has no link, since the link would lead nowhere.
  function verNumber(ver, repo) {
    var v = String(ver || "").replace(/^v/, "");
    if (!/^\d+(\.\d+)+$/.test(v)) return el("span", "tt-ver-num", fill(CARD_TEXT.unreleased, { version: v }));
    var a = el("a", "tt-ver-num", v);
    a.href = repo + "/releases/latest"; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  // GlimStone's Version card: the plugin and its number, then one last row with where the updates
  // stand at its start and the buttons at its end. A plugin has no update switch, its check asks
  // Unraid, and its one action leads to the Plugins tab, where Unraid installs the update.
  function versionCard() {
    var W = CARD_TEXT, state = { kind: "checking" };
    var c = card(W.title, fill(W.hint, { app: "TowerTorch" }));
    var head = el("div", "tt-ver-head");
    head.appendChild(el("span", "tt-ver-app", "TowerTorch"));
    head.appendChild(verNumber(TT_VER, REPO));
    var foot = el("div", "tt-ver-foot"), line = el("p", "tt-ver-state"), acts = el("div", "tt-ver-actions");
    line.setAttribute("role", "status");
    // While a new version is out, "What's new" opens that version's notes, so its number needs no link.
    var news = labelled(actionBtn("", "tt-btn tt-set-xbtn tt-ver-news", function () { openReleaseNotes(news, state.kind === "available" ? state.version : ""); }), "WhatsNew", W.whatsNew);
    news.insertBefore(el("span", "tt-ver-dot"), news.firstChild);
    var chk = labelled(actionBtn("", "tt-btn tt-set-xbtn tt-ver-check", function () { run(true); }), "Sync", W.check);
    var go = labelled(el("a", "tt-btn tt-set-xbtn tt-ver-go"), "Sync", W.plugins);
    go.href = "/Plugins";
    acts.appendChild(news); acts.appendChild(chk); acts.appendChild(go);
    foot.appendChild(line); foot.appendChild(acts);
    c.appendChild(head); c.appendChild(foot);
    function paint() {
      // "Up to date" is a finding, so it needs a check behind it.
      var kind = state.kind === "current" && !state.checkedAt ? "unchecked" : state.kind;
      var face = {
        unchecked: [W.unchecked, "neutral"],
        checking: [W.checking, "neutral"],
        current: [W.current, "ok", state.checkedAt && fill(W.checked, { when: timeAgo(state.checkedAt, new Date()) })],
        available: [fill(W.available, { version: state.version }), "warn"],
        failed: [W.failed, "fail", state.reason]
      }[kind];
      line.textContent = ""; line.setAttribute("data-tone", face[1]);
      line.appendChild(el("span", "tt-ver-line", face[0]));
      if (face[2]) line.appendChild(el("span", "tt-ver-note", face[2]));
      // Once a new version is found there is nothing left to look for.
      chk.style.display = state.kind === "available" ? "none" : "";
      chk.setAttribute("aria-disabled", String(state.kind === "checking"));
      go.style.display = state.kind === "available" ? "" : "none";
    }
    function run(check) {
      state = { kind: "checking" }; paint();
      askUpdates(check).then(function (r) {
        var s = updateState(r);
        // Unraid has not looked yet on this boot, so the first visit looks once.
        if (s.kind === "unchecked" && !check) return run(true);
        state = s; paint();
      }).catch(function (e) { state = { kind: "failed", reason: (e && e.message) || String(e) }; paint(); });
    }
    run(false);
    return c;
  }
  // Where the updates stand, in GlimStone's terms. Unraid's plugin manager answers, so this tab and
  // the Plugins tab never disagree. Without a file from Unraid's last check there is nothing to compare.
  function updateState(r) {
    if (!r || !r.latest) return { kind: "unchecked" };
    if (verCmp(r.latest, r.installed || TT_VER) > 0) return { kind: "available", version: String(r.latest).replace(/^v/, "") };
    return { kind: "current", checkedAt: r.checkedAt ? new Date(r.checkedAt * 1000) : null };
  }
  function askUpdates(check) {
    var opts = { method: check ? "POST" : "GET", headers: { Accept: "application/json" }, credentials: "same-origin" };
    if (check) { // emhttp accepts the csrf_token in a form body only
      opts.headers["Content-Type"] = "application/x-www-form-urlencoded";
      opts.body = "csrf_token=" + encodeURIComponent(csrfToken());
    }
    return fetch(UPDATE_API, opts).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) {
        if (!r.ok) throw new Error((d && d.error) || "HTTP " + r.status);
        return d;
      });
    });
  }
  // GlimStone's Components card: every other version TowerTorch is made of, what each is in its
  // (i), and GlimStone's row last. Every part ships with the plugin's own release, so there is no
  // switch to update them on their own. The engine names the parts ParleyPort brings, so they show
  // the versions its build carries.
  function componentsCard() {
    var W = CARD_TEXT, c = card(W.components, fill(W.componentsHint, { app: "TowerTorch" }));
    var rows = el("ul", "tt-ver-rows"), engine = componentRow("Engine", W.engineHint, "", REPO);
    var gls = componentRow("GlimStone", W.design, GLS_VER, GLS_REPO);
    rows.appendChild(engine.li);
    rows.appendChild(gls.li);
    c.appendChild(rows);
    // the version of the daemon that is running, so an update that did not restart it shows
    apiRead("state").then(function (st) {
      if (st && st.version) engine.number(String(st.version));
      else engine.status(T("unbekannt", "unknown"), "warn");
      // by name, with ParleyPort last so it stays next to GlimStone
      ((st && st.components) || []).slice().sort(function (a, b) {
        return (a.name === "ParleyPort") - (b.name === "ParleyPort") || a.name.localeCompare(b.name, "en", { sensitivity: "base" });
      }).forEach(function (k) {
        var row = componentRow(k.name, W.kit[k.name] || k.hint[LANG] || k.hint.en, k.version, k.repoUrl);
        rows.insertBefore(row.li, gls.li);
      });
    }).catch(function () { engine.status(T("nicht erreichbar", "not reachable"), "fail"); });
    return c;
  }
  // A row's end holds its status, then its button and number on one line, so on a narrow
  // card they move under the name together and a long status takes a line of its own above them.
  // Every (i) on the card reads as a sentence, so a hint without its closing mark gets a full stop.
  function componentRow(name, hint, ver, repo) {
    var li = el("li", "tt-ver-row"), nm = el("span", "tt-ver-name"), end = el("span", "tt-ver-end"), tail = el("span", "tt-ver-tail");
    var num = el("span", "tt-ver-num", "…");
    nm.appendChild(el("span", "tt-ver-part", name)); nm.appendChild(infoIcon(/\p{P}$/u.test(hint) ? hint : hint + "."));
    tail.appendChild(num); end.appendChild(tail);
    li.appendChild(nm); li.appendChild(end);
    function put(n) { tail.replaceChild(n, num); num = n; }
    if (ver) put(verNumber(ver, repo));
    return {
      li: li,
      number: function (v) { put(verNumber(v, repo)); },
      // stands in place of a number the part could not give
      status: function (text, tone) {
        var s = el("span", "tt-ver-status", text); s.setAttribute("data-tone", tone);
        end.insertBefore(s, tail); tail.textContent = "";
      }
    };
  }
  // The marks on the Info tab's README buttons: Buy Me a Coffee's own artwork, Discord, PayPal and
  // Bitcoin from Simple Icons (CC0), GitHub's Octicon (MIT) and GlimStone's bug glyph.
  var BRAND_MARKS = {
    coffee: '<svg viewBox="0 0 841.9 245.3"><path fill="var(--tt-mark-ink, var(--tt-brand-coffee))" d="M110.7,113.9c-4.4,1.9-9.4,4.2-15.9,4.2s-5.5-.4-8-1.2l4.5,47.9c.2,2,1.1,3.9,2.5,5.2,1.4,1.4,3.3,2.1,5.2,2.1,0,0,6.3.3,8.5.3s9.1-.3,9.1-.3c1.9,0,3.7-.7,5.2-2.1,1.4-1.4,2.4-3.2,2.5-5.2l4.8-53c-2.1-.7-4.3-1.3-6.7-1.3-4.2,0-7.6,1.5-11.6,3.2h0Z"/><path fill="var(--tt-mark-ink, var(--tt-brand-coffee))" d="M149.7,89.1l-.6-3.5c-.6-3.2-2-6.2-5.1-7.4-1-.3-2.1-.5-2.9-1.3s-1-1.9-1.2-3c-.3-2-.6-4.1-1-6-.3-1.7-.5-3.6-1.3-5.2-1-2.1-3.1-3.3-5.1-4.2-1.1-.4-2.1-.7-3.2-1.1-5.1-1.4-10.5-1.9-15.7-2.2-6.3-.3-12.6-.2-18.9.3-4.7.4-9.6,1-14.1,2.7-1.6.6-3.3,1.4-4.5,2.7-1.5,1.6-2,4.1-.9,6.1.7,1.4,2.1,2.5,3.5,3.1,1.8.9,3.7,1.5,5.8,1.9,5.5,1.3,11.2,1.7,16.8,1.9,6.2.2,12.5,0,18.6-.6,1.5-.2,3.1-.4,4.6-.6,1.8-.3,3-2.8,2.5-4.4-.6-2-2.4-2.8-4.3-2.6-.3,0-.5,0-.9.1h-.2c-.6.1-1.3.2-1.9.2-1.4.1-2.7.3-4.1.4-3,.2-6.1.3-9.1.3s-6,0-9-.3c-1.4,0-2.7-.2-4.1-.3-.6,0-1.3-.1-1.8-.2h-1.4c-1.3-.3-2.5-.5-3.7-.7-.1,0-.2,0-.3-.2s-.1-.2-.1-.3,0-.2.1-.3c0-.1.2-.2.3-.2h0c1.1-.2,2.1-.4,3.2-.6.3,0,.7-.1,1.1-.2h0c.6,0,1.4-.2,2-.2,5.8-.6,11.7-.9,17.6-.6,2.9,0,5.7.2,8.5.5.6,0,1.2.1,1.8.2h1.2c1.4.3,2.8.5,4.1.9,2,.4,4.6.6,5.5,2.9.3.7.4,1.5.5,2.2l.2,1h0c.4,2.2,1,4.6,1.4,6.8v.5c0,.2,0,.3-.2.4,0,.1-.2.2-.3.3s-.3.1-.4.2h-.6c-.9.1-1.8.2-2.7.3-1.8.2-3.5.4-5.4.5-3.5.3-7.2.5-10.7.6h-5.5c-7.3,0-14.4-.4-21.7-1.3-.7,0-1.6-.2-2.4-.3.6,0-.4,0-.6,0-.5,0-1-.1-1.5-.2-1.7-.2-3.3-.5-5-.9-2-.3-4-.2-5.8.9-1.5.9-2.7,2.1-3.4,3.7-.7,1.7-1,3.5-1.4,5.4s-.9,3.7-.6,5.6c.4,4,3.1,7.3,7.1,8,3.6.6,7.3,1.3,11,1.7,14.4,1.8,29,2,43.6.6,1.2-.1,2.4-.2,3.5-.4.3,0,.7,0,1.1.1s.6.3,1,.6.4.6.6,1,.2.7.1,1.2l-.3,3.7c-.7,7.5-1.5,15-2.2,22.5-.7,7.9-1.5,15.7-2.4,23.5-.2,2.2-.4,4.4-.6,6.6-.2,2.1-.2,4.4-.6,6.5-.6,3.4-2.9,5.5-6.1,6.2-3,.6-6,1.1-9,1.1s-6.7-.1-10.1-.1-7.9-.3-10.7-3.1c-2.5-2.5-2.8-6.2-3.1-9.5-.4-4.4-.9-8.7-1.3-13.1l-2.5-24.2-1.6-15.6v-.7c-.2-1.9-1.5-3.7-3.4-3.6-1.7,0-3.6,1.6-3.4,3.6l1.2,11.7,2.4,24.1c.6,6.8,1.4,13.7,2,20.4.1,1.3.2,2.7.4,4,.7,7.2,6,11,12.5,12.1,3.9.6,7.7.7,11.6.9,4.9,0,10,.3,14.8-.6,7.2-1.4,12.6-6.4,13.4-14.1.2-2.2.4-4.5.6-6.7.7-7.4,1.5-14.9,2.2-22.3l2.4-24.2,1.1-11.1c0-.5.3-1.1.6-1.5s.9-.6,1.4-.7c2-.4,4.1-1.2,5.5-2.8,2.4-2.6,2.8-6,1.9-9.4h0ZM72.2,91.6v.4-.4ZM72.5,93.2h.1c0,.1-.1,0-.1,0ZM72.6,93.4c0,.2,0,.1,0,0ZM73,93.7h0ZM142.1,93.3c-.7.7-1.8,1.1-3,1.3-12.4,1.9-24.9,2.9-37.4,2.5-8.9-.3-17.8-1.4-26.6-2.7-.9-.1-1.8-.3-2.4-1-1.2-1.3-.5-3.7-.3-5.4.2-1.4.7-3.2,2.4-3.4,2.5-.3,5.4.7,7.8,1.2,3,.4,5.9.9,8.9,1.1,12.7,1.2,25.6,1.1,38.2-.7,2.4-.3,4.6-.6,6.8-1.1,2-.4,4.3-1.1,5.6,1.1.9,1.5,1,3.5.9,5.1,0,.7-.3,1.4-.9,1.9h0Z"/><path fill="currentColor" fill-rule="evenodd" d="M237.6,134.4c-1,1.8-2.2,3.4-4,4.7-1.7,1.3-3.6,2.5-5.8,3.3-2.2.9-4.5,1.4-6.7,1.7s-4.4.2-6.5,0c-2.1-.3-4-1.1-5.4-2.1l1.7-17.3c1.5-.5,3.4-1.1,5.8-1.6s4.7-1,7.2-1.2,4.8-.2,7,0c2.2.3,4,1,5.2,2.1.6.6,1.3,1.3,1.7,2s.7,1.5.9,2.2c.2,2.2,0,4.3-1.1,6h0ZM213.4,97.6c1.1-.6,2.5-1.3,4-1.8,1.6-.5,3.1-.9,4.8-1.1,1.6-.2,3.2-.2,4.8,0,1.6.1,2.9.5,4.2,1.3,1.2.7,2,1.7,2.7,3.1s.7,3,.4,5.1c-.2,1.6-.9,3-1.9,4.2s-2.4,2-4,2.9c-1.6.7-3.2,1.4-4.9,1.8s-3.4.7-5,1c-1.6.2-3,.3-4.2.4h-2.4l1.6-16.7h0v-.2ZM246.2,123.3c-.9-1.8-2-3.4-3.4-4.8s-3.1-2.4-5-3c.9-.6,1.7-1.7,2.5-3.2s1.5-3.1,2.1-4.8c.5-1.7,1-3.5,1.2-5.2s.1-3.3-.2-4.5c-.9-3.2-2.4-5.7-4.3-7.4-1.9-1.8-4.2-3-6.7-3.7-2.6-.6-5.4-.9-8.5-.4s-6.2,1.2-9.5,2.4v-1.8c0-.7-.4-1.5-1.2-2s-1.7-1-2.8-1.1-2,.1-3,.6c-1,.5-1.6,1.6-2,3-.4,4.7-.9,9.6-1.3,14.8s-.9,10.3-1.4,15.5c-.4,5.2-1,10.4-1.4,15.5-.4,5.1-1,10.1-1.4,14.8.1,1.4.5,2.6,1.2,3.3.6.7,1.4,1.3,2.2,1.4s1.7,0,2.7-.4,1.7-1.2,2.5-2.4c2.1,1.2,4.5,1.9,7.2,2.2s5.4.3,8,0,5.5-1,8-1.9c2.7-1,5-2.1,7.2-3.5s4-3,5.5-4.8,2.5-3.7,2.9-5.9.6-4.3.4-6.4c-.2-2.1-.7-4.2-1.6-6h.2Z"/><path fill="currentColor" fill-rule="evenodd" d="M323.5,164.9c-.3,1.7-.6,3.5-1.2,5.5s-1.2,3.6-1.8,5.2c-.7,1.6-1.5,2.9-2.4,3.9-.9,1-1.8,1.4-2.8,1.2-.7-.1-1.3-.6-1.5-1.5-.2-.9-.2-2,0-3.3s.6-2.8,1.2-4.5c.6-1.6,1.4-3.3,2.2-4.9.9-1.6,1.8-3.2,3-4.7,1.1-1.5,2.2-2.8,3.5-3.7.2.3.4,1.1.3,2.4s-.2,2.8-.4,4.5h-.2ZM350.4,130.6c-.7-.7-1.6-1.3-2.7-1.3-1.1-.1-2,.4-3.1,1.7-.6,1.3-1.6,2.5-2.7,3.6-1.1,1.2-2.1,2.2-3.3,3.2s-2.2,1.7-3.2,2.5c-1.1.6-1.8,1.2-2.5,1.5-.2-1.7-.3-3.5-.3-5.5s0-4,.1-5.9c.1-2.9.5-5.7,1-8.6s1.2-5.8,2.1-8.6c0-1.5-.3-2.7-1.1-3.6-.6-1-1.5-1.5-2.5-1.7s-2-.1-3,.4-1.9,1.4-2.7,2.7c-.6,1.7-1.4,3.7-2.1,5.9-.9,2.1-1.7,4.4-2.8,6.6s-2.1,4.4-3.4,6.5-2.7,4-4.2,5.6-3.1,2.9-4.9,3.9c-1.8,1-3.6,1.3-5.8,1.2-1-.2-1.6-1-2-2.1s-.6-2.6-.7-4.4,0-3.6.2-5.8.5-4.2,1-6.2.9-4,1.3-5.9,1-3.4,1.4-4.7c.6-1.5.6-2.8,0-3.9s-1.5-1.7-2.6-2-2.2-.3-3.5,0c-1.2.3-2.1,1.2-2.6,2.5-.9,2.1-1.7,4.6-2.5,7.3s-1.3,5.5-1.8,8.3c-.4,2.9-.7,5.7-.7,8.6v.5c-1.2,3.1-2.2,5.4-3.3,7-1.4,2-2.9,2.9-4.6,2.6-.7-.3-1.2-1.1-1.5-2.2-.2-1.2-.3-2.6-.2-4.3,0-1.7.3-3.6.6-5.8.3-2.1.7-4.4,1.2-6.6.5-2.2,1-4.6,1.5-7s1-4.5,1.4-6.5c0-1.8-.6-3.2-1.6-4.3s-2.5-1.4-4.3-1.2c-1.3.5-2.2,1.2-2.8,2s-1.1,1.9-1.5,3.2c-.2.6-.5,2-1,4.1s-1,4.4-1.6,7.1-1.5,5.5-2.4,8.3c-.9,2.9-1.9,5.6-3,7.8-1.1,2.4-2.4,4.3-3.6,5.7s-2.8,2-4.3,1.7c-.9-.1-1.4-1.1-1.6-2.6s-.3-3.5-.1-5.9.4-4.8,1-7.6c.4-2.8,1-5.4,1.5-7.9.5-2.5,1-4.7,1.4-6.5.4-1.9.7-3.2.9-3.7,0-1.5-.3-2.8-1.1-3.6s-1.5-1.5-2.5-1.7-2-.1-3,.4c-1.1.5-1.9,1.4-2.7,2.7-.2,1.4-.6,3.1-1.1,4.9-.4,1.9-.9,3.7-1.2,5.8s-.7,3.9-1.1,5.8-.6,3.5-.7,4.9c-.1,1.1-.2,2.5-.3,4.1s-.2,3.3-.2,5.1.1,3.5.4,5.4c.2,1.7.7,3.4,1.4,4.8s1.6,2.7,2.9,3.6,2.8,1.5,4.7,1.6c1.9.1,3.6,0,5.1-.4s2.8-1.1,4-1.8c1.2-.9,2.2-1.8,3.2-3s1.9-2.5,2.9-3.7c.9,2,2,3.5,3.5,4.7,1.4,1.1,2.9,1.7,4.5,1.9s3.2,0,4.8-.6,3.1-1.8,4.4-3.3c.9-1,1.7-2,2.5-3.3.3.5.6,1.1,1.1,1.6,1.3,1.7,3.1,2.9,5.2,3.4,2.4.6,4.7.7,7,.3s4.4-1.2,6.5-2.2c2-1.1,4-2.5,5.8-4s3.3-3.2,4.6-4.8v7c-2.7,1.8-5.1,4.1-7.5,6.6s-4.4,5.4-6.2,8.2c-1.7,2.9-3.2,5.9-4.2,8.9s-1.5,5.8-1.5,8.5.6,4.9,1.8,6.8c1.2,1.9,3.2,3.3,6,4.2,2.9.9,5.4,1,7.5,0,2.1-.9,4.1-2.2,5.7-4.2,1.6-1.9,2.9-4.3,4-7.1s1.8-5.7,2.5-8.7c.6-3,1-6,1.2-8.9s.1-5.5,0-7.7c4.5-1.9,8.2-4.3,11.1-7.2,2.9-2.9,5.4-6,7.2-9.2.5-.7.7-1.7.6-2.9-.2-1.1-.6-2-1.4-2.9h0v.3Z"/><path fill="currentColor" fill-rule="evenodd" d="M450.4,125.6c.1-1.2.4-2.5.7-3.9s.7-2.7,1.2-3.9c.4-1.3,1.1-2.4,1.7-3.3s1.3-1.6,2-2,1.4-.3,2.1.1,1.3,1.5,1.5,3c.2,1.5,0,3.2-.5,4.9s-1.5,3.3-3,4.9c-1.4,1.5-3.3,2.6-5.8,3-.1-.7,0-1.7,0-2.9h0ZM477.9,128.8c-.9-.2-1.7-.3-2.5,0-.7.2-1.3.7-1.5,1.6-.4,1.7-1.1,3.4-2,5.1s-2,3.4-3.4,5c-1.4,1.6-2.9,3-4.6,4.2-1.7,1.2-3.4,2-5.4,2.6-1.8.5-3.4.6-4.6.2-1.2-.4-2.1-1.2-2.9-2.2s-1.2-2.4-1.5-3.9c-.3-1.5-.5-3.1-.5-4.7,3,.2,5.7-.3,8-1.6s4.4-3,6-5.1,2.9-4.5,3.7-7.2,1.3-5.4,1.4-7.9c0-2.5-.3-4.6-1.1-6.3s-1.8-3-3.2-4-2.9-1.5-4.6-1.6c-1.7-.1-3.5,0-5.4.7-2.1.7-4,1.9-5.5,3.6s-2.8,3.6-3.7,5.8-1.8,4.5-2.4,7.1-1,5-1.3,7.5c-.2,2.1-.3,4.3-.4,6.3-.1.2-.2.5-.3.7-.9,1.9-1.8,3.7-2.9,5.5s-2.2,3.3-3.6,4.5c-1.3,1.2-2.7,1.6-4.2,1.3-.9-.2-1.3-1.2-1.4-2.9,0-1.7,0-3.9.3-6.4.2-2.6.5-5.4,1-8.3.3-3,.5-5.9.5-8.6s-.4-4.6-1.4-6.8c-.9-2.1-2.1-4-3.6-5.5-1.6-1.5-3.3-2.4-5.5-2.9-2-.4-4.3-.1-6.6,1s-4.3,2.7-5.7,4.7-2.7,4.1-3.9,6.3c-.4-1.7-1.1-3.2-1.8-4.7-.9-1.5-1.8-2.7-3-3.7s-2.6-1.9-4-2.6-3-1-4.7-1-3.1.3-4.4,1c-1.4.6-2.6,1.4-3.7,2.4-1.1,1-2.1,2-3,3.2s-1.7,2.4-2.4,3.5c-.1-1.4-.2-2.6-.3-3.6s-.4-1.9-.7-2.6-.9-1.3-1.5-1.6-1.5-.5-2.7-.5-1.2.1-1.7.3-1.1.5-1.5,1-.7,1-1.1,1.5-.3,1.3-.2,2.1c0,.5.2,1.3.4,2.1.2.9.4,1.9.6,3.2s.4,2.9.5,4.8.2,4.2.1,6.8c0,2.7-.2,5.9-.6,9.5-.3,3.6-.9,7.8-1.6,12.6-.1,1.1.3,2,1.3,2.7s2,1.1,3.2,1.2,2.4-.1,3.4-.6,1.7-1.5,1.8-2.8c.1-2.5.4-5.1,1-7.9.4-2.8,1-5.6,1.7-8.3s1.4-5.4,2.2-7.8c.9-2.5,1.8-4.7,2.8-6.5,1.1-1.9,2.1-3.4,3.2-4.5,1.1-1.2,2.2-1.7,3.5-1.7s2.7.6,3.4,2c.9,1.4,1.4,3.1,1.7,5.1.3,2.1.5,4.4.4,7s-.1,4.9-.3,7.3c-.2,2.4-.4,4.4-.6,6.2s-.4,3.1-.5,3.7c0,1.2.4,2.1,1.4,2.9s1.9,1.2,3.1,1.3c1.2.1,2.2,0,3.2-.6s1.6-1.5,1.7-2.8c.5-3.7,1.3-7.6,2.1-11.5,1-3.9,2-7.3,3.2-10.3,1.2-3,2.5-5.5,4-7.4,1.5-1.9,3-2.9,4.6-2.9s1.5.5,1.9,1.7.6,2.8.6,4.7-.1,3-.3,4.5c-.2,1.6-.5,3.2-.9,4.8s-.6,3.3-.9,5.1-.3,3.5-.3,5.5.1,2.9.4,4.6.7,3.4,1.5,4.9c.7,1.6,1.7,2.9,3.1,4s3,1.6,4.9,1.6c3,0,5.7-.6,8-1.9s4.3-3,6-5c0-.1.1-.2.2-.3.1.3.2.6.4,1,1.2,2.4,2.7,4.1,4.6,5.4s4.3,1.9,7,2.1c2.7.1,5.6-.3,8.7-1.5,2.4-.9,4.4-1.9,6.1-3.2s3.2-2.8,4.6-4.6,2.7-3.9,3.7-6.3,2.2-5.1,3.4-8.1c.2-.9,0-1.6-.5-2.2-.6-.6-1.4-1.1-2.2-1.4h0v-.5Z"/><path fill="currentColor" fill-rule="evenodd" d="M521,120.1c-.2,1.6-.6,3.2-1.1,5.1s-1.1,3.9-1.7,5.8c-.6,2-1.5,3.9-2.6,5.5-1,1.6-2.1,2.9-3.4,3.9-1.3,1-2.8,1.3-4.5,1.2-.9-.1-1.5-.6-1.9-1.7s-.6-2.4-.7-4.1c0-1.6.1-3.4.4-5.4s.9-3.9,1.5-5.8,1.5-3.6,2.5-5.1c1-1.6,2-2.8,3.3-3.6s2.6-1.3,4.1-1.2c1.5,0,3.1.7,4.8,2.2-.1.6-.3,1.8-.5,3.3h-.1ZM549.2,126c-.9-.4-1.6-.5-2.6-.3-.9.2-1.5,1.1-1.8,2.4-.2,1.5-.6,3.2-1.4,5.2-.7,2-1.6,3.9-2.8,5.7-1.1,1.8-2.4,3.3-3.7,4.5-1.4,1.2-2.9,1.7-4.5,1.6-1.3-.1-2.2-.7-2.8-2s-.9-2.8-.9-4.7.1-4,.5-6.3.9-4.7,1.4-7,1.1-4.5,1.7-6.6c.5-2.1,1.1-4,1.4-5.5.4-1.3.3-2.5-.4-3.3-.6-1-1.5-1.6-2.6-1.9-1.1-.4-2-.5-3.1-.3s-1.7.7-2,1.7c-3.1-2.7-6.1-4.2-9-4.4s-5.6.4-7.9,1.9c-2.5,1.5-4.6,3.6-6.4,6.4-1.9,2.8-3.4,5.9-4.6,9.1s-1.9,6.6-2.1,10.1c-.3,3.4,0,6.5.6,9.4.7,2.8,2,5.1,4,7,1.9,1.8,4.4,2.7,7.6,2.7s2.8-.3,4.2-.9,2.6-1.3,3.6-2,2.1-1.6,2.9-2.5,1.5-1.6,2-2.1c.3,1.9,1,3.5,1.8,4.8s1.8,2.4,2.9,3.2,2.2,1.5,3.4,1.8c1.2.4,2.4.5,3.4.5,2.5,0,4.8-.9,7-2.6,2.1-1.7,4.1-3.7,5.8-6.2,1.7-2.5,3.1-5,4.3-7.7,1.1-2.7,1.8-5.1,2.2-7.3.3-.7.3-1.6-.2-2.5s-1.2-1.5-2-1.9h.1Z"/><path fill="currentColor" fill-rule="evenodd" d="M691.9,169.7c-.4,1.8-1.2,3.3-2.1,4.5-1,1.3-2.1,1.9-3.5,1.9s-1.6-.4-2-1.4c-.5-1-.9-2.2-1-3.9-.2-1.6-.2-3.3-.2-5.4s0-3.9.2-5.8c.1-1.9.3-3.6.5-5.4.2-1.6.3-2.9.4-3.7,1.8.2,3.3,1,4.5,2.4,1.2,1.3,2.1,2.9,2.8,4.8.6,1.8,1,3.9,1.1,6,0,2.1,0,4.1-.5,5.9h-.1ZM663.2,169.7c-.4,1.8-1.2,3.3-2.1,4.5-1,1.3-2.1,1.9-3.5,1.9s-1.6-.4-2-1.4c-.5-1-.9-2.2-1-3.9-.2-1.6-.2-3.3-.2-5.4s0-3.9.2-5.8c.1-1.9.3-3.6.5-5.4.2-1.6.3-2.9.4-3.7,1.8.2,3.3,1,4.5,2.4,1.2,1.3,2.1,2.9,2.8,4.8.6,1.8,1,3.9,1.1,6,0,2.1,0,4.1-.5,5.9h-.1ZM633.8,124.9c0,1.3-.2,2.4-.3,3.3-.2,1-.4,1.6-.7,1.8-.5-.3-1.3-1.2-2.1-2.5s-1.5-2.8-1.9-4.5-.6-3.3-.4-4.9c.2-1.6,1.1-2.9,2.5-3.7.5-.3,1.1-.2,1.5.3s.7,1.4,1.1,2.4c.2,1.1.4,2.2.5,3.6,0,1.4.1,2.7,0,4h0v.2ZM626.7,140.6c-.9.9-1.7,1.6-2.8,2.2s-2,1.1-3.1,1.4-2,.4-2.9.2c-2.4-.4-4.2-1.5-5.5-3.1s-2-3.4-2.5-5.6c-.3-2.1-.3-4.4.1-6.8.4-2.5,1.2-4.7,2.1-6.7s2.2-3.9,3.6-5.4,3-2.5,4.7-2.8c-.6,2.7-.9,5.5-.6,8.3.2,2.9.9,5.6,2,8.1.7,1.5,1.6,2.9,2.7,4.2s2.2,2.4,3.7,3.2c-.4.9-1.1,1.8-1.8,2.7h.1ZM714.5,125.6c.2-1.2.4-2.5.7-3.9.3-1.3.7-2.7,1.2-3.9.5-1.3,1.1-2.4,1.7-3.3s1.3-1.6,2-2,1.4-.3,2.1.1,1.3,1.5,1.5,3,0,3.2-.5,4.9-1.5,3.3-3,4.9-3.3,2.6-5.8,3v-2.9h0ZM746.4,125.6c.2-1.2.4-2.5.7-3.9.3-1.3.7-2.7,1.2-3.9.5-1.3,1.1-2.4,1.7-3.3s1.3-1.6,2-2,1.4-.3,2.1.1,1.3,1.5,1.5,3,0,3.2-.5,4.9-1.5,3.3-3,4.9c-1.4,1.5-3.3,2.6-5.8,3v-2.9h0ZM776.2,130.2c-.6-.6-1.4-1.1-2.2-1.4s-1.7-.3-2.5,0c-.7.2-1.3.7-1.5,1.6-.4,1.7-1.1,3.4-2,5.1s-2,3.4-3.4,5-2.9,3-4.6,4.2-3.4,2-5.4,2.6c-1.8.5-3.4.6-4.6.2-1.2-.4-2.1-1.2-2.9-2.2s-1.3-2.4-1.5-3.9c-.3-1.5-.5-3.1-.5-4.7,3,.2,5.7-.3,8-1.6s4.4-3,6-5.1,2.9-4.5,3.7-7.2,1.3-5.4,1.4-7.9c0-2.5-.3-4.6-1.1-6.3s-1.8-3-3.2-4-2.9-1.5-4.6-1.6-3.5,0-5.4.7c-2.1.7-4,1.9-5.6,3.6-1.5,1.6-2.8,3.6-3.7,5.8s-1.8,4.5-2.4,7.1-1,5-1.3,7.5c-.2,2.4-.4,4.6-.4,6.8-.2.4-.4.9-.6,1.3-1,1.7-2,3.4-3.4,5s-2.9,3-4.6,4.2-3.4,2-5.4,2.6c-1.8.5-3.4.6-4.6.2-1.2-.4-2.1-1.2-2.9-2.2s-1.3-2.4-1.5-3.9c-.3-1.5-.5-3.1-.5-4.7,3,.2,5.7-.3,8-1.6s4.4-3,6-5.1,2.9-4.5,3.7-7.2,1.3-5.4,1.4-7.9c0-2.5-.3-4.6-1.1-6.3s-1.8-3-3.2-4-2.9-1.5-4.6-1.6-3.5,0-5.4.7c-2.1.7-4,1.9-5.6,3.6-1.5,1.6-2.8,3.6-3.7,5.8s-1.8,4.5-2.4,7.1-1,5-1.3,7.5c-.1,1.4-.2,2.7-.3,4.1-.5.4-1,.9-1.5,1.3-1.8,1.5-3.7,2.8-5.8,4-2,1.2-4.1,2.1-6.2,2.9s-4.4,1.2-6.6,1.4l4.9-52.4c.3-1.1.2-2-.5-2.9s-1.5-1.4-2.5-1.7c-1-.3-2-.3-3.2,0-1.2.4-2,1.2-2.8,2.6-.3,2-.7,4.7-1.2,8.2s-.7,7.3-1.2,11.3-.7,8.3-1.2,12.7c-.4,4.4-.7,8.5-1.1,12.2v.5c-.4.4-.9.7-1.4,1.2-1.8,1.5-3.7,2.8-5.8,4-2,1.2-4.1,2.1-6.2,2.9s-4.4,1.2-6.6,1.4l4.9-52.4c.3-1.1.2-2-.5-2.9s-1.5-1.4-2.5-1.7c-1-.3-2-.3-3.2,0-1.2.4-2,1.2-2.8,2.6-.3,2-.7,4.7-1.2,8.2s-.7,7.3-1.2,11.3-.7,8.3-1.2,12.7c-.4,4.4-.7,8.5-1.1,12.2v.2c-.9.4-1.7.7-2.7,1-1,.3-2.1.4-3.4.5.2-1,.4-2,.5-3.2s.2-2.4.3-3.6v-3.7c0-1.3,0-2.5-.2-3.4-.2-2.2-.7-4.4-1.5-6.4s-1.7-3.7-2.9-5.1c-1.2-1.4-2.8-2.2-4.6-2.8-1.8-.4-4-.3-6.4.4-3.6-.4-6.8-.1-9.7,1-2.9,1.2-5.4,2.8-7.5,4.9s-3.9,4.7-5.1,7.6c-1.4,2.9-2.2,5.9-2.7,9-.2,1.3-.3,2.6-.3,3.9-.9,1.7-1.7,3.1-2.7,4.4-1.4,1.7-2.9,3.2-4.4,4.3-1.5,1.1-3,1.9-4.5,2.6-1.5.5-2.8,1-4,1.2-1.4.2-2.7.3-4,0-1.3-.2-2.5-.9-3.5-1.8-.9-.7-1.5-1.9-1.9-3.5-.4-1.6-.7-3.5-.7-5.6s0-4.3.2-6.5.6-4.4,1.3-6.4c.5-2,1.3-3.9,2.2-5.5.9-1.6,1.9-2.8,3.2-3.4.6.1,1.1.5,1.3,1.2s.2,1.6.1,2.6c0,1-.2,2-.3,3-.2,1.1-.2,1.9-.2,2.6.2,1.4.7,2.6,1.5,3.3s1.6,1.3,2.6,1.4c1,.1,1.9,0,2.8-.6,1-.5,1.7-1.5,2.2-2.8h.2l1.1-10.1c.3-1.4,0-2.6-.6-3.6-.7-1.1-1.7-1.6-2.9-1.8-1.5-2.2-3.6-3.4-6.2-3.5-2.7-.1-5.4.7-8,2.6-1.7,1.2-3.2,2.9-4.5,5s-2.4,4.5-3.2,7.1-1.4,5.4-1.7,8.2-.4,5.7-.2,8.5.7,5.4,1.5,7.7c.7,2.5,1.8,4.5,3.2,6.1,1.2,1.4,2.5,2.5,4,3.1,1.5.6,3,1.1,4.6,1.2s3.2,0,4.8-.2,3.1-.6,4.5-1.2c1.8-.6,3.7-1.6,5.7-2.6,1.9-1.1,3.9-2.4,5.7-3.7,1-.7,1.8-1.6,2.8-2.6.4,1,.9,1.9,1.4,2.9,1.4,2.4,3.3,4.3,5.8,5.8,2.5,1.5,5.5,2.1,9,2.1s7.3-1.1,10.5-2.9c3.2-1.9,5.9-4.6,7.9-8.2,3.1,0,6.1-.5,9.1-1.5v1c-.2,2.8-.3,4.7-.3,5.7,0,1.7-.2,3.9-.3,6.4-.2,2.6-.3,5.2-.3,8s0,5.7.3,8.6c.2,2.9.9,5.5,1.7,7.8s2,4.3,3.6,6c1.6,1.6,3.6,2.6,6.1,2.9,2.7.3,5-.1,7-1.4s3.5-3.1,4.8-5.5c1.2-2.2,2-4.9,2.6-7.9.5-3,.6-6,.4-9.1s-.7-5.9-1.7-8.6-2.1-4.9-3.7-6.6c1-.2,2.1-.7,3.4-1.5s2.7-1.6,4.1-2.5c.3-.2.6-.4,1.1-.6-.1,1.8-.2,3.2-.2,4,0,1.7-.2,3.9-.3,6.4-.2,2.6-.3,5.2-.3,8s0,5.7.3,8.6c.2,2.9.9,5.5,1.7,7.8s2,4.3,3.6,6c1.6,1.6,3.6,2.6,6.1,2.9,2.7.3,5-.1,7-1.4s3.5-3.1,4.8-5.5c1.2-2.2,2-4.9,2.6-7.9.5-3,.6-6,.4-9.1s-.7-5.9-1.7-8.6-2.1-4.9-3.7-6.6c1-.2,2.1-.7,3.4-1.5s2.7-1.6,4.1-2.5c.7-.5,1.5-1,2.1-1.5.3,2.6.9,4.8,1.8,6.7,1.2,2.4,2.7,4.1,4.6,5.4s4.3,1.9,6.8,2.1c2.7.1,5.6-.3,8.7-1.5,2.4-.9,4.4-1.9,6.1-3.2,1.7-1.3,3.2-2.8,4.6-4.6,0-.1.2-.2.2-.3.2.7.5,1.5.9,2.1,1.2,2.4,2.7,4.1,4.6,5.4s4.3,1.9,6.8,2.1c2.7.1,5.6-.3,8.7-1.5,2.4-.9,4.4-1.9,6.1-3.2,1.7-1.3,3.2-2.8,4.6-4.6s2.7-3.9,3.7-6.3c1.2-2.4,2.2-5.1,3.4-8.1.2-.9,0-1.6-.6-2.2h0v-.2Z"/></svg>',
    paypal: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z"/></svg>',
    bitcoin: '<svg viewBox="3.961 4.178 15.2 15.2" fill="currentColor"><path d="M17.288 10.291c.24-1.59-.974-2.45-2.64-3.03l.54-2.153-1.315-.33-.525 2.107c-.345-.087-.705-.167-1.064-.25l.526-2.127-1.32-.33-.54 2.165c-.285-.067-.565-.132-.84-.2l-1.815-.45-.35 1.407s.975.225.955.236c.535.136.63.486.615.766l-1.477 5.92c-.075.166-.24.406-.614.314.015.02-.96-.24-.96-.24l-.66 1.51 1.71.426.93.242-.54 2.19 1.32.327.54-2.17c.36.1.705.19 1.05.273l-.51 2.154 1.32.33.545-2.19c2.24.427 3.93.257 4.64-1.774.57-1.637-.03-2.58-1.217-3.196.854-.193 1.5-.76 1.68-1.93h.01zm-3.01 4.22c-.404 1.64-3.157.75-4.05.53l.72-2.9c.896.23 3.757.67 3.33 2.37zm.41-4.24c-.37 1.49-2.662.735-3.405.55l.654-2.64c.744.18 3.137.524 2.75 2.084v.006z"/></svg>',
    github: '<svg viewBox="0 0 20 20" fill="currentColor"><path transform="scale(1.25)" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
    bug: '<svg viewBox="0.05 0.05 13.9 13.9" fill="currentColor"><g><path fill="currentColor" fill-rule="evenodd" d="M10.1346 1.71069c0.0001 -0.41421 -0.33558 -0.750107 -0.74979 -0.750241 -0.41421 -0.000133 -0.75011 0.335541 -0.75024 0.749761 -0.00009 0.2881 -0.07634 0.57107 -0.22101 0.82022 -0.10982 0.18914 -0.25611 0.35369 -0.42966 0.48451 -0.31826 -0.06272 -0.64724 -0.0956 -0.98389 -0.0956 -0.33664 0 -0.6656 0.03288 -0.98385 0.09559 -0.17354 -0.13081 -0.31983 -0.29536 -0.42965 -0.4845 -0.14466 -0.24915 -0.22091 -0.53212 -0.221 -0.82022 -0.00013 -0.41422 -0.33603 -0.749894 -0.75024 -0.749761 -0.41422 0.000134 -0.74989 0.336031 -0.74976 0.750241 0.00018 0.5525 0.14639 1.09515 0.42382 1.57294 0.06078 0.10469 0.12739 0.20544 0.1994 0.30185 -0.47748 0.27348 -0.90612 0.62255 -1.26961 1.03089 -0.22639 -0.16753 -0.47029 -0.31148 -0.72801 -0.42907 -0.53139 -0.24246 -1.10894 -0.36711 -1.693029 -0.36541 -0.414212 0.0012 -0.7490202 0.33796 -0.7478154 0.75217 0.0012048 0.41422 0.3379664 0.74902 0.7521784 0.74782 0.367766 -0.00107 0.731426 0.07742 1.066006 0.23008 0.18909 0.08628 0.36637 0.19509 0.52815 0.32367 -0.18431 0.40261 -0.31734 0.83359 -0.39077 1.28459H0.800262c-0.414213 0 -0.7499995 0.33578 -0.7499995 0.75 0 0.41421 0.3357865 0.75 0.7499995 0.75H1.98524c0.06223 0.46278 0.18702 0.90575 0.36557 1.32009 -0.14925 0.11319 -0.31095 0.20989 -0.48236 0.28809 -0.33458 0.1527 -0.69824 0.2312 -1.066006 0.2301 -0.414212 -0.0012 -0.7509736 0.3336 -0.7521784 0.7478 -0.0012048 0.4142 0.3336034 0.751 0.7478154 0.7522 0.584089 0.0017 1.161639 -0.1229 1.693029 -0.3654 0.22985 -0.1049 0.44871 -0.2307 0.65395 -0.3756 0.92816 1.0905 2.31077 1.7822 3.85495 1.7822 1.54417 0 2.92679 -0.6917 3.85499 -1.7822 0.2052 0.1449 0.4241 0.2707 0.6539 0.3756 0.5314 0.2425 1.109 0.3671 1.6931 0.3654 0.4142 -0.0012 0.749 -0.338 0.7478 -0.7522 -0.0012 -0.4142 -0.338 -0.749 -0.7522 -0.7478 -0.3678 0.0011 -0.7314 -0.0774 -1.066 -0.2301 -0.1714 -0.0782 -0.3331 -0.1749 -0.4824 -0.2881 0.1786 -0.41434 0.3033 -0.8573 0.3656 -1.32008h1.185c0.4142 0 0.75 -0.33579 0.75 -0.75 0 -0.41422 -0.3358 -0.75 -0.75 -0.75h-1.2056c-0.0734 -0.45099 -0.2065 -0.88197 -0.3908 -1.28458 0.1618 -0.12859 0.3391 -0.2374 0.5282 -0.32368 0.3346 -0.15266 0.6982 -0.23115 1.066 -0.23008 0.4142 0.0012 0.751 -0.3336 0.7522 -0.74782 0.0012 -0.41421 -0.3336 -0.75097 -0.7478 -0.75217 -0.5841 -0.0017 -1.1617 0.12295 -1.6931 0.36541 -0.2577 0.11759 -0.5016 0.26155 -0.728 0.42908 -0.3635 -0.40833 -0.79211 -0.75739 -1.26958 -1.03087 0.07202 -0.09642 0.13864 -0.19718 0.19943 -0.30188 0.27743 -0.47779 0.42365 -1.02043 0.42385 -1.57294ZM7.00001 4.41934c1.42372 0 2.65224 0.83571 3.22179 2.04334H3.77821c0.56955 -1.20763 1.79808 -2.04334 3.2218 -2.04334Z" clip-rule="evenodd"></path></g></svg>'
  };
  // A button in the shape of the README's buttons (GlimStone, "The App tab"): the mark and the name
  // at rest, and under the pointer the brand's own colour, a second line and one sheen. A link
  // opens in a new tab, and a run button does its work on the page.
  function readmeBtn(o) {
    var unit = el("span", "tt-rbtn-unit tt-tile-" + o.brand), b;
    if (o.href) {
      b = el("a", "tt-rbtn");
      b.href = o.href;
      b.target = "_blank"; b.rel = "noopener noreferrer";
      if (o.open) {
        b.setAttribute("aria-haspopup", "dialog");
        b.addEventListener("click", function (e) {
          if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          // The window keeps the donor on the page, so Unraid's warning about leaving for an
          // outside site, delegated from <body>, has nothing to say.
          e.preventDefault(); e.stopPropagation();
          o.open(b);
        });
      }
    } else {
      b = actionBtn("", "tt-rbtn", o.run);
    }
    b.setAttribute("aria-label", o.sub ? o.name + " " + o.sub : o.name);
    if (o.art) {
      var art = el("span", "tt-rbtn-art"); art.innerHTML = o.art; b.appendChild(art);
    } else {
      var mk = el("span", "tt-rbtn-mark tt-" + o.brand + "-mark"); mk.innerHTML = o.mark; b.appendChild(mk);
      var tx = el("span", "tt-rbtn-text"); tx.appendChild(el("span", "tt-rbtn-name", o.name));
      if (o.sub) tx.appendChild(el("span", "tt-rbtn-sub", o.sub));
      b.appendChild(tx);
    }
    unit.appendChild(b); unit.appendChild(el("span", "tt-rbtn-sheen"));
    return unit;
  }
  // The bug report is a file the engine writes without passwords, keys or webhook addresses. It is
  // saved as a download, and then GitHub's bug form opens so the file can be attached there. The
  // form's tab opens before the request, inside the click, or a popup blocker would stop it.
  function downloadBugReport(unit) {
    var ctl = unit.querySelector(".tt-rbtn"), tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    fetch(PROXY + "?path=bugreport", { credentials: "same-origin" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
      .then(function (blob) {
        var d = new Date(), p = function (n) { return ("0" + n).slice(-2); };
        var a = el("a"); a.href = URL.createObjectURL(blob);
        a.download = "towertorch-bugreport-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + ".txt";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        var form = REPO + "/issues/new?template=bug_report.yml&version=" + encodeURIComponent(TT_VER);
        if (tab) tab.location.href = form; else window.open(form, "_blank", "noopener");
        if (window.TTTheme && window.TTTheme.toast) window.TTTheme.toast(T("Fehlerbericht gespeichert. Häng die Datei im GitHub-Formular an.", "Bug report saved. Attach the file in the GitHub form."));
      })
      .catch(function (e) {
        if (tab) tab.close();
        failed(ctl, T("Der Fehlerbericht ließ sich nicht erstellen: ", "Could not create the bug report: ") + ((e && e.message) || e));
      });
  }
  // Positive when version a is newer than b. A current version that is no release number, a dev
  // build, counts as older than any release.
  // Semantic versioning order: the numeric core decides, and a pre-release such as 1.0.0-rc1 sits
  // just below its own release and above everything before it. A build without a version (dev)
  // is older than any release.
  function verCmp(a, b) {
    function parts(v) {
      var m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(v || ""));
      return m ? { core: [+m[1], +m[2], +m[3]], pre: m[4] ? m[4].split(".") : [] } : null;
    }
    var pa = parts(a), pb = parts(b);
    if (!pa) return 0;
    if (!pb) return 1;
    for (var i = 0; i < 3; i++) if (pa.core[i] !== pb.core[i]) return pa.core[i] - pb.core[i];
    if (!pa.pre.length || !pb.pre.length) return pb.pre.length - pa.pre.length;
    for (var j = 0; j < Math.max(pa.pre.length, pb.pre.length); j++) {
      var x = pa.pre[j], y = pb.pre[j];
      if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
      if (x === y) continue;
      var nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
      if (nx && ny) return +x - +y;
      if (nx !== ny) return nx ? -1 : 1;
      return x < y ? -1 : 1;
    }
    return 0;
  }
  // A version's notes from GitHub's release API: the running one's, or a newer one's while it waits
  // in the Plugins tab. A dev build has no release of its own and shows the latest one.
  function notesSource(ver) {
    var v = String(ver || "").replace(/^v/, "");
    if (/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(v)) return { api: RELEASES_API + "/tags/v" + v, page: REPO + "/releases/tag/v" + v, ver: v };
    return { api: LATEST_API, page: REPO + "/releases", ver: "" };
  }
  function openReleaseNotes(opener, ver) {
    var C = window.TTTheme; if (!C || !C.modal) return;
    var src = notesSource(ver || TT_VER);
    var win = el("div", "tt-win tt-dlg tt-win-notes");
    var title = el("div", "tt-win-title", src.ver ? T("Neu in ", "New in ") + src.ver : T("Versionshinweise", "Release notes"));
    var card = el("div", "tt-win-card tt-notes");
    card.setAttribute("tabindex", "0");   // long notes scroll, and the keyboard needs a way in
    card.appendChild(el("p", "tt-win-text", T("Lade Versionshinweise …", "Loading the release notes …")));
    var act = el("div", "tt-win-act");
    var link = labelled(el("a", "tt-win-btn tt-win-link"), "Github", T("Auf GitHub ansehen", "View on GitHub"));
    link.href = src.page; link.target = "_blank"; link.rel = "noopener noreferrer";
    act.appendChild(link);
    win.appendChild(title); win.appendChild(card); win.appendChild(act);
    document.body.appendChild(win);
    C.paintWin(win);
    C.modal(win, { opener: opener, focus: card });
    function say(text) { card.textContent = ""; card.appendChild(el("p", "tt-win-text", text)); }
    fetch(src.api, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (r.status === 404) throw new Error("missing"); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var tag = String((j && j.tag_name) || "").replace(/^v/, "");
        if (!src.ver && tag) { title.textContent = T("Neu in ", "New in ") + tag; link.href = REPO + "/releases/tag/v" + tag; }
        if (!j || !String(j.body || "").trim()) { say(T("Zu dieser Version gibt es keine Versionshinweise.", "This version has no release notes.")); return; }
        card.textContent = "";
        notesDom(j.body, card);
      })
      .catch(function (e) {
        say(e && e.message === "missing"
          ? T("Zu dieser Version gibt es auf GitHub noch keine Versionshinweise.", "GitHub has no release notes for this version yet.")
          : T("Die Versionshinweise ließen sich nicht laden. Auf GitHub kannst du sie lesen.", "Could not load the release notes. You can read them on GitHub."));
      });
  }
  // A release body is GitHub Markdown. It is built from elements and text nodes, so nothing in it
  // is ever read as HTML, and a link becomes an anchor only when it leads to http or https.
  function notesInline(text, into) {
    var re = /\*\*(.+?)\*\*|\x60([^\x60]+)\x60|\[([^\]]+)\]\(([^)\s]+)\)|\*(\S(?:.*?\S)?)\*/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) into.appendChild(document.createTextNode(text.slice(last, m.index)));
      if (m[1] != null) { var b = el("strong"); notesInline(m[1], b); into.appendChild(b); }
      else if (m[2] != null) into.appendChild(el("code", null, m[2]));
      else if (m[3] != null) {
        if (/^https?:\/\//i.test(m[4])) { var a = el("a", null, m[3]); a.href = m[4]; a.target = "_blank"; a.rel = "noopener noreferrer"; into.appendChild(a); }
        else into.appendChild(document.createTextNode(m[3]));
      } else { var i = el("em"); notesInline(m[5], i); into.appendChild(i); }
      last = re.lastIndex;
    }
    if (last < text.length) into.appendChild(document.createTextNode(text.slice(last)));
  }
  function notesDom(md, into) {
    var blocks = [], cur = null, code = null;
    String(md || "").replace(/\r\n?/g, "\n").split("\n").forEach(function (ln) {
      if (code) { if (/^\s*\x60{3}/.test(ln)) code = null; else code.text += (code.text ? "\n" : "") + ln; return; }
      var m;
      if (/^\s*\x60{3}/.test(ln)) { code = { type: "pre", text: "" }; blocks.push(code); cur = null; }
      else if (!ln.trim() || /^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) cur = null;
      else if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(ln))) { blocks.push({ type: "h", text: m[2] }); cur = null; }
      else if ((m = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(ln))) {
        var kind = /\d/.test(m[1]) ? "ol" : "ul";
        if (!cur || cur.type !== kind) { cur = { type: kind, items: [] }; blocks.push(cur); }
        cur.items.push(m[2]);
      } else if (cur && (cur.type === "ul" || cur.type === "ol")) cur.items[cur.items.length - 1] += " " + ln.trim();
      else if (cur && cur.type === "p") cur.text += " " + ln.trim().replace(/^>\s?/, "");
      else { cur = { type: "p", text: ln.trim().replace(/^>\s?/, "") }; blocks.push(cur); }
    });
    blocks.forEach(function (b) {
      if (b.type === "pre") { var pre = el("pre"); pre.appendChild(el("code", null, b.text)); into.appendChild(pre); return; }
      if (b.type === "h") { var h = el("div", "tt-notes-h"); h.setAttribute("role", "heading"); h.setAttribute("aria-level", "3"); notesInline(b.text, h); into.appendChild(h); return; }
      if (b.type === "p") { var p = el("p"); notesInline(b.text, p); into.appendChild(p); return; }
      var list = el(b.type);
      b.items.forEach(function (t) { var li = el("li"); notesInline(t, li); list.appendChild(li); });
      into.appendChild(list);
    });
  }
  // What the settings search matches in a row: its text and the bubble texts on and inside it.
  function searchText(n) {
    var t = (n.textContent || "") + " " + (n.getAttribute("data-tip") || "");
    Array.prototype.forEach.call(n.querySelectorAll("[data-tip]"), function (x) { t += " " + x.getAttribute("data-tip"); });
    return t.toLowerCase();
  }
  // A span with the button role, since Unraid's global button CSS would bloat a real button.
  function actionBtn(text, cls, run) {
    var b = el("span", cls, text);
    b.setAttribute("role", "button"); b.setAttribute("tabindex", "0");
    b.addEventListener("click", run);
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
    return b;
  }
  // A dropdown of areas that runs an action on a pick. It has no <select> behind it, so the shared
  // wheel step in tt-theme.js passes it by and a turn of the wheel never adds an exception.
  function areaPicker(label, items, onPick) {
    var wrap = el("span", "tt-dsel"), trig = el("span", "tt-dsel-trigger", label), panel = el("div", "tt-dsel-panel");
    items.forEach(function (it) {
      var o = el("div", "tt-dsel-opt", it[2]);
      o.addEventListener("click", function (ev) { ev.stopPropagation(); wrap.classList.remove("tt-open"); onPick(it); });
      panel.appendChild(o);
    });
    trig.addEventListener("click", function (ev) { ev.stopPropagation(); if (wrap.classList.toggle("tt-open")) ttDselPosition(trig, panel); });
    wrap.appendChild(trig); wrap.appendChild(panel);
    return wrap;
  }
  // The Docker view, the same choice as the gear menu there: tt.view for this browser and the
  // organizer's ttViewMode, which docker.js prefers on load, so either place sets both. Folders
  // need the organizer, which shows an empty folder view with a tile for a first folder, and the
  // cards and folders need the theming.
  var VIEW_ORG_Q = "{ docker { organizer { views { id prefs flatEntries { type } } } } }";
  var VIEW_ORG_SAVE = "mutation($viewId: String, $prefs: JSON!) { updateDockerViewPreferences(viewId: $viewId, prefs: $prefs) { version } }";
  // A schematic of each view the selector offers, the chosen one lit in the colour of its
  // segment: rows for the list, tiles for the grid, and tiles grouped under folder heads, since
  // folders always show their containers as tiles.
  function viewSketch(kind) {
    var r = function (x, y, w, h, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5"' + (o ? ' opacity="' + o + '"' : "") + "/>"; };
    var s = "";
    if (kind === "list") [1.5, 10.5, 19.5, 28.5].forEach(function (y) { s += r(1, y, 58, 6, 0.18) + r(3, y + 1, 4, 4) + r(10, y + 2, 22, 2) + r(40, y + 2, 8, 2, 0.6) + r(50, y + 2, 7, 2, 0.6); });
    else if (kind === "grid") [1, 19].forEach(function (y) { [1, 21, 41].forEach(function (x) { s += r(x, y, 18, 16, 0.18) + r(x + 6, y + 3, 6, 6) + r(x + 3, y + 11.5, 12, 2, 0.6); }); });
    else [1, 19].forEach(function (y) { s += r(1, y, 6, 4) + r(9, y + 1, 16, 2) + r(1, y + 6, 58, 10, 0.18); [3, 17, 31, 45].forEach(function (x) { s += r(x, y + 7.5, 12, 7, 0.55); }); });
    return '<svg viewBox="0 0 60 36" fill="currentColor" aria-hidden="true">' + s + "</svg>";
  }
  // The preview shows the chosen view alone, since a sketch of every view beside the selector would
  // read as a second selector for the same choice.
  function viewPreview(opts, sketch) {
    var box = el("div", "tt-set-viewprev"), fig = el("div", "tt-set-vp tt-set-vp-on");
    box.appendChild(el("div", "tt-set-lbl", T("Vorschau", "Preview"))); box.appendChild(fig);
    // paintToggles() gives the sketch the colour of the chosen segment.
    function mark(v) {
      var o = opts.filter(function (x) { return x[0] === v; })[0] || opts[0];
      fig.innerHTML = (sketch || viewSketch)(o[0]);
      fig.appendChild(el("span", "tt-set-vp-lbl", o[1]));
      paintToggles();
    }
    return { el: box, mark: mark };
  }
  // tt.imagelogos, which docker.js reads on the Docker tab. With theming off that tab shows no
  // logos at all, so the row points to Theming instead.
  function imageLogosRow(c) {
    var label = T("Logos für Container ohne Icon", "Logos for containers without an icon");
    var help = T("Ein Container ohne eigenes Icon bekommt das Logo der App, die er ausführt. TowerTorch erkennt die App am Image und nur, wenn das nichts verrät, am Namen des Containers. Gefärbt wird das Logo wie jedes andere Icon. Das Template des Containers bleibt unverändert, es ändert sich nur die Anzeige.", "A container without an icon of its own gets the logo of the app it runs. TowerTorch knows the app by its image, and by the container's name only when the image gives nothing away. The logo is coloured like every other icon. The container's template stays as it is, only the display changes.");
    if (get("tt.theming", "1") === "0") {
      c.appendChild(lockRow(label, T("Folgt dem Theming, das aus ist", "Follows Theming, which is off"), T("Zum Theming", "Go to Theming"), function () { jumpTo("general", "Theming"); }, help));
      return;
    }
    c.appendChild(toggleRow(label, help, get("tt.imagelogos", "1") !== "0", function (v) { set("tt.imagelogos", v ? "1" : "0"); }));
  }
  function viewRow(c) {
    var label = T("Ansicht", "View");
    var help = T("Wie der Docker-Tab die Container zeigt, dieselbe Wahl wie im Zahnrad-Menü dort. Ordner lässt sich wählen, sobald Unraid Ordner für Docker anbietet; ohne Ordner zeigt die Ansicht die Container und eine Kachel „Neuer Ordner“.", "How the Docker tab shows the containers, the same choice as its gear menu. Folders can be picked once Unraid offers folders for Docker; with none yet, the view shows the containers and a “New folder” tile.");
    if (get("tt.theming", "1") === "0") {
      c.appendChild(lockRow(label, T("Liste, solange das Theming aus ist", "List while theming is off"), T("Zum Theming", "Go to Theming"), function () { jumpTo("general", "Theming"); }, help));
      return;
    }
    var slot = el("div", "tt-set-viewslot"), side = el("div");
    c.appendChild(slot); c.appendChild(side);
    function draw(org) {
      var opts = [["list", T("Liste", "List"), "IconViewList"], ["grid", T("Raster", "Grid"), "IconViewGrid"], ["folder", T("Ordner", "Folders"), "IconFolder", !org]];
      var cur = (org && org.prefs && org.prefs.ttViewMode) || get("tt.view", "list");
      if (!opts.some(function (o) { return o[0] === cur && !o[3]; })) cur = "list";
      slot.innerHTML = ""; side.innerHTML = "";
      var prev = viewPreview(opts);
      slot.appendChild(dropRow(label, opts, cur, function (v) {
        set("tt.view", v);
        prev.mark(v);
        if (!org || !window.ttGql) return;
        var prefs = {}, was = org.prefs && typeof org.prefs === "object" ? org.prefs : {};
        Object.keys(was).forEach(function (k) { prefs[k] = was[k]; });
        prefs.ttViewMode = v;
        window.ttGql(VIEW_ORG_SAVE, { viewId: org.id, prefs: prefs }).then(function (r) { return r.json(); })
          .then(function (j) { if (j && !j.errors) org.prefs = prefs; }).catch(function () {});
      }, help));
      side.appendChild(prev.el);
      prev.mark(cur);
    }
    draw(null);
    if (window.ttGql) window.ttGql(VIEW_ORG_Q).then(function (r) { return r.json(); }).then(function (j) {
      var v = j && j.data && j.data.docker && j.data.docker.organizer && j.data.docker.organizer.views;
      if (v && v[0]) draw(v[0]);
    }).catch(function () {});
  }
  // The disk view on /Main, the same choice as the switch above each section there. A pick here
  // clears the sections' own picks, so every section follows it.
  function diskSketch(kind) {
    if (kind === "list") return viewSketch("list");
    var r = function (x, y, w, h, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5"' + (o ? ' opacity="' + o + '"' : "") + "/>"; };
    var s = "";
    [1, 21, 41].forEach(function (x) { s += r(x, 1, 18, 34, 0.18) + r(x + 2, 3, 14, 13, 0.3) + '<circle cx="' + (x + 8) + '" cy="9.5" r="4.5"/>' + r(x + 3, 20, 12, 2.5) + r(x + 3, 26, 12, 2, 0.6) + r(x + 3, 30, 7, 2, 0.6); });
    return '<svg viewBox="0 0 60 36" fill="currentColor" aria-hidden="true">' + s + "</svg>";
  }
  function diskViewRow(c) {
    var label = T("Datenträger", "Disks");
    var help = T("Wie der Tab Start die Datenträger zeigt: als Liste wie in Unraid oder als Kacheln mit einem Bild von jedem Laufwerk. Der Schalter oben im Tab Start stellt dasselbe um.", "How the Main tab shows the disks: as Unraid's list or as tiles with a picture of each drive. The switch at the top of the Main tab changes the same setting.");
    if (get("tt.theming", "1") === "0") {
      c.appendChild(lockRow(label, T("Liste, solange das Theming aus ist", "List while theming is off"), T("Zum Theming", "Go to Theming"), function () { jumpTo("general", "Theming"); }, help));
      return;
    }
    var opts = [["list", T("Liste", "List"), "IconViewList"], ["tiles", T("Kacheln", "Tiles"), "IconViewGrid"]];
    var cur = get("tt.diskview", "tiles") === "list" ? "list" : "tiles";
    var prev = viewPreview(opts, diskSketch), slot = el("div", "tt-set-viewslot tt-set-diskview");
    slot.appendChild(dropRow(label, opts, cur, function (v) {
      set("tt.diskview", v);
      prev.mark(v);
    }, help));
    c.appendChild(slot); c.appendChild(prev.el);
    prev.mark(cur);
  }
  // The share view on /Shares, the same choice as the switch in its tab bar, for the user and the
  // disk shares alike.
  function shareSketch(kind) {
    if (kind === "list") return viewSketch("list");
    var r = function (x, y, w, h, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5"' + (o ? ' opacity="' + o + '"' : "") + "/>"; };
    var s = "";
    [1, 19].forEach(function (y) { [1, 21, 41].forEach(function (x) { s += r(x, y, 18, 16, 0.18) + r(x + 2, y + 2, 9, 3.5) + r(x + 2, y + 7, 5, 2.5, 0.6) + r(x + 8, y + 7, 5, 2.5, 0.6) + r(x + 2, y + 11.5, 14, 2, 0.45); }); });
    return '<svg viewBox="0 0 60 36" fill="currentColor" aria-hidden="true">' + s + "</svg>";
  }
  function shareViewRow(c) {
    var label = T("Freigaben", "Shares");
    var help = T("Wie der Tab Freigaben die Benutzer- und Datenträgerfreigaben zeigt: als Liste wie in Unraid oder als Kacheln mit Export, Speicher und Größe je Freigabe. Der Schalter oben im Tab Freigaben stellt dasselbe um.", "How the Shares tab shows the user and disk shares: as Unraid's list or as tiles with the export, storage and size of each share. The switch at the top of the Shares tab changes the same setting.");
    if (get("tt.theming", "1") === "0") {
      c.appendChild(lockRow(label, T("Liste, solange das Theming aus ist", "List while theming is off"), T("Zum Theming", "Go to Theming"), function () { jumpTo("general", "Theming"); }, help));
      return;
    }
    var opts = [["list", T("Liste", "List"), "IconViewList"], ["tiles", T("Kacheln", "Tiles"), "IconViewGrid"]];
    var cur = get("tt.shareview", "tiles") === "list" ? "list" : "tiles";
    var prev = viewPreview(opts, shareSketch), slot = el("div", "tt-set-viewslot tt-set-shareview");
    slot.appendChild(dropRow(label, opts, cur, function (v) {
      set("tt.shareview", v);
      prev.mark(v);
    }, help));
    c.appendChild(slot); c.appendChild(prev.el);
    prev.mark(cur);
  }
  // The plugin view on /Plugins, the same choice as the switch beside its Check button.
  function pluginViewRow(c) {
    var label = T("Plugins", "Plugins");
    var help = T("Wie der Tab Plugins die installierten Plugins zeigt: als Liste wie in Unraid oder als Kacheln mit Logo, Version, Status und Aktionen je Plugin. Der Schalter oben im Tab Plugins stellt dasselbe um.", "How the Plugins tab shows the installed plugins: as Unraid's list or as tiles with the logo, version, status and actions of each plugin. The switch at the top of the Plugins tab changes the same setting.");
    if (get("tt.theming", "1") === "0") {
      c.appendChild(lockRow(label, T("Liste, solange das Theming aus ist", "List while theming is off"), T("Zum Theming", "Go to Theming"), function () { jumpTo("general", "Theming"); }, help));
      return;
    }
    var opts = [["list", T("Liste", "List"), "IconViewList"], ["tiles", T("Kacheln", "Tiles"), "IconViewGrid"]];
    var cur = get("tt.pluginview", "tiles") === "list" ? "list" : "tiles";
    var prev = viewPreview(opts, function (kind) { return viewSketch(kind === "list" ? "list" : "grid"); }), slot = el("div", "tt-set-viewslot tt-set-pluginview");
    slot.appendChild(dropRow(label, opts, cur, function (v) {
      set("tt.pluginview", v);
      prev.mark(v);
    }, help));
    c.appendChild(slot); c.appendChild(prev.el);
    prev.mark(cur);
  }
  // A selector of presets with Eigene as the last choice, which shows a field for a value of
  // one's own beside it. Both land in o.key as a plain number that the readers take as it is, and
  // onChange runs after each write.
  function ownValueValid(v, min, max) { return /^\d{1,3}$/.test(String(v).trim()) && +v >= min && +v <= max; }
  function ownValueRow(o, onChange) {
    var stored = function () { return get(o.key, o.def); };
    var isPreset = function (v) { return o.presets.some(function (p) { return p[0] === v; }); };
    var field = el("span", "tt-set-numwrap"), num = el("input", "tt-set-txt tt-set-num");
    num.type = "text"; num.inputMode = "numeric"; num.maxLength = 3; num.spellcheck = false;
    num.setAttribute("aria-label", o.aria);
    field.appendChild(num); field.appendChild(el("span", "tt-set-unit", o.unit));
    field.hidden = isPreset(stored());
    num.value = stored();
    // a long list is a dropdown, whose third entry would be read as a font face
    var own = ["custom", T("Eigene", "Custom")];
    if (o.presets.length < SEG_MAX) own.push("IconCustomValue");
    var row = dropRow(o.label, o.presets.concat([own]), field.hidden ? stored() : "custom", function (v) {
      field.hidden = v !== "custom";
      if (v === "custom") { num.value = stored(); num.focus(); num.select(); return; }
      set(o.key, v); onChange();
    }, o.help + " " + T("Eigene: ein Wert von " + o.min + " bis " + o.max + " " + o.unit + ".", "Custom: a value from " + o.min + " to " + o.max + " " + o.unit + "."));
    num.addEventListener("input", function () {
      var ok = ownValueValid(num.value, o.min, o.max);
      num.setAttribute("aria-invalid", ok ? "false" : "true");
      if (ok) { set(o.key, String(+num.value)); onChange(); }
    });
    // A value outside the range is never stored, and leaving the field puts the stored one back.
    num.addEventListener("change", function () {
      if (ownValueValid(num.value, o.min, o.max)) return;
      failed(num, T("Bitte einen Wert von " + o.min + " bis " + o.max + " " + o.unit + ".", "Please enter a value from " + o.min + " to " + o.max + " " + o.unit + "."));
      num.value = stored(); num.setAttribute("aria-invalid", "false");
    });
    // GlimStone: the selector keeps the row's end and the free value stands at the end of a line
    // of its own under it.
    field.classList.add("tt-set-ownline");
    row.classList.add("tt-set-ownrow");
    row.appendChild(field);
    return row;
  }
  function tempWarnRow(onChange) {
    var presets = [["50", "50 °C", "IconTempLow"], ["60", "60 °C", "IconTempMid"], ["70", "70 °C", "IconTempHigh"]];
    return ownValueRow({
      key: "tt.tempwarn", def: "60", min: 30, max: 110, unit: "°C", presets: presets,
      label: T("Temperatur-Warnschwelle", "Temperature warning threshold"),
      aria: T("Eigene Warnschwelle in °C", "Own warning threshold in °C"),
      help: T("Ab dieser Temperatur wird ein Wert in der Status-Insel orange, 15 °C darüber rot.", "From this temperature a reading in the status island turns orange, and red 15 °C above it.")
    }, onChange);
  }
  function segRow(labelText, opts, cur, onChange, help) {
    return dropRow(labelText, opts, cur, onChange, help);
  }
  // A setting with up to six choices is GlimStone's horizontal selector at the end of its row,
  // where an option is [value, label, glyph]. A longer list stays a dropdown, a native select
  // dressed as a TowerTorch control, where an option is [value, label, face] and the font list previews
  // each face.
  var SEG_MAX = 6;
  function dropRow(labelText, opts, cur, onChange, help) {
    if (opts.length <= SEG_MAX) {
      var srow = el("div", "tt-set-row tt-set-inline"), lw = el("span", "tt-set-lblwrap");
      lw.appendChild(el("span", null, labelText)); if (help) lw.appendChild(infoIcon(help));
      srow.appendChild(lw); srow.appendChild(segPicker(opts, cur, onChange));
      return srow;
    }
    var row = el("div", "tt-set-row"); var rl = el("span", "tt-set-rl", labelText); if (help) rl.appendChild(infoIcon(help)); row.appendChild(rl);
    var sel = el("select", "tt-set-sel");
    opts.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; if (o[0] === cur) op.selected = true; if (o[2]) op.style.fontFamily = o[2]; sel.appendChild(op); });
    sel.addEventListener("change", function () { onChange(sel.value); });
    row.appendChild(ttDsel(sel)); return row;
  }
  // GlimStone's colour rows, AccentChoice and ToneChoice: a radio group of fixed choices and a
  // swatch of one's own after it. A preset is an example, so a click chooses it and nothing paints
  // over it. The own swatch opens the picker on start() and chooses the colour on Apply, then
  // wears it and names it by its hex while no preset is checked; until then it wears the palette.
  // A choice is [value, name], and the empty value is the tone row's accent, drawn as a ring.
  function hueChoice(label, choices, value, start, onChange) {
    var box = el("span", "tt-hue-choice"), group = el("span", "tt-hue-group"), own = el("span", "tt-set-sw tt-hue-own"), cur = value;
    group.setAttribute("role", "radiogroup"); group.setAttribute("aria-label", label);
    var discs = choices.map(function (c, i) {
      var d = el("span", "tt-set-sw" + (c[0] ? "" : " tt-hue-follow"));
      d.setAttribute("role", "radio"); d.setAttribute("aria-label", c[1]); d.setAttribute("data-tip", c[1]);
      if (c[0]) { d.style.background = c[0]; d.dataset.c = c[0]; }
      d.addEventListener("click", function () { choose(i); });
      return group.appendChild(d);
    });
    function checked() { for (var i = 0; i < choices.length; i++) if (choices[i][0].toLowerCase() === cur) return i; return -1; }
    function paint() {
      var on = checked(), mixed = on < 0 ? cur : "";
      discs.forEach(function (d, i) {
        d.setAttribute("aria-checked", i === on ? "true" : "false");
        d.tabIndex = i === Math.max(on, 0) ? 0 : -1;
        // The ring's tick stands on the card, which stays dark on every theme, so it takes the card's ink.
        swMark(d, i === on, choices[i][0] || "#000000");
      });
      var pal = window.TTTheme.palette();
      own.style.background = mixed || "conic-gradient(" + pal.concat(pal[0]).join(", ") + ")";
      own.setAttribute("aria-pressed", mixed ? "true" : "false");
      own.setAttribute("aria-label", mixed ? HUE_TEXT.own + " " + mixed : HUE_TEXT.own);
      own.setAttribute("data-tip", mixed ? HUE_TEXT.own + " " + mixed : HUE_TEXT.ownHint);
      swMark(own, !!mixed, mixed);
    }
    function choose(i) { cur = choices[i][0].toLowerCase(); paint(); onChange(cur); }
    group.addEventListener("keydown", function (e) {
      var at = discs.indexOf(document.activeElement);
      if (at < 0) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(at); return; }
      var rtl = getComputedStyle(group).direction === "rtl";
      var by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      var to = (at + by + discs.length) % discs.length;
      choose(to); discs[to].focus();
    });
    window.TTTheme.pressable(own);
    own.setAttribute("aria-haspopup", "dialog"); own.setAttribute("aria-expanded", "false");
    own.addEventListener("click", function () {
      window.TTTheme.colorPop(own, start(), function (hex) { cur = hex.toLowerCase(); paint(); onChange(cur); }, label);
    });
    box.appendChild(group); box.appendChild(own);
    paint();
    return box;
  }
  function presetChoices() { return PRESETS.map(function (c, i) { return [c, HUE_TEXT.names[i]]; }); }
  function toneStrength(v) { return v === "neutral" || v === "strong" ? v : "soft"; }
  // Stamps the ground tone on <html> at once, as header.js does on every page and before the first
  // paint; the engine's mirror carries the keys to every other browser.
  function stampTone() {
    var r = document.documentElement, tone = normHex(get("tt.tone", ""));
    if (tone) r.style.setProperty("--tt-tone", tone); else r.style.removeProperty("--tt-tone");
    r.setAttribute("data-tt-tone", toneStrength(get("tt.tonestrength", "soft")));
  }
  // The dropdowns use the same widget the Docker network dropdown does, rather than a native
  // select, whose opened list the browser draws in its own colours. As in docker.js, the native
  // select stays hidden as the source of truth, so its change event still runs the live effects,
  // and a trigger with a floating panel of chips renders on top of it.
  function ttDsel(sel) {
    var wrap = el("span", "tt-dsel"); sel.style.display = "none"; wrap.appendChild(sel);
    // The trigger takes the focus on a click and from Tab, which lets the wheel step the value
    // (GlimStone rule 14), and Enter or Space opens it.
    var trig = el("span", "tt-dsel-trigger"); wrap.appendChild(trig);
    if (window.TTTheme && window.TTTheme.pressable) window.TTTheme.pressable(trig);
    trig.setAttribute("aria-haspopup", "listbox");
    var panel = el("div", "tt-dsel-panel"); wrap.appendChild(panel);
    // Wide enough for the longest entry, the padding and the caret, so no choice is cut short.
    var longest = 0;
    for (var n = 0; n < sel.options.length; n++) longest = Math.max(longest, sel.options[n].text.length);
    wrap.style.setProperty("--tt-dsel-w", "min(calc(" + longest + "ch + 52px), 340px)");
    for (var k = 0; k < sel.options.length; k++) {
      var o = sel.options[k];
      var chip = el("div", "tt-dsel-opt", o.text); chip.setAttribute("data-i", k);
      if (o.style.fontFamily) chip.style.fontFamily = o.style.fontFamily;   // in the font picker a chip previews its own face
      chip.addEventListener("click", (function (idx) {
        return function (ev) {
          ev.stopPropagation();
          if (sel.options[idx].disabled) { if (window.TTTheme && window.TTTheme.deny) window.TTTheme.deny(ev.currentTarget); return; }
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          ttDselSync(sel); wrap.classList.remove("tt-open"); trig.focus();
        };
      })(k));
      panel.appendChild(chip);
    }
    trig.addEventListener("click", function (ev) {
      ev.stopPropagation();
      ttDselSync(sel);
      var open = wrap.classList.toggle("tt-open");
      if (open) { var o2 = document.querySelectorAll("#tt-settings .tt-dsel.tt-open"); for (var j = 0; j < o2.length; j++) if (o2[j] !== wrap) o2[j].classList.remove("tt-open"); ttDselPosition(trig, panel); }
    });
    if (window.TTTheme && window.TTTheme.listKeys) window.TTTheme.listKeys(sel, wrap, trig, panel, ".tt-dsel-opt");
    ttDselSync(sel); return wrap;
  }
  function ttDselSync(sel) {
    var w = sel.parentNode; if (!w || !w.classList || !w.classList.contains("tt-dsel")) return;
    var t2 = w.querySelector(".tt-dsel-trigger"), c = w.querySelectorAll(".tt-dsel-opt");
    var label = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : "";
    if (t2 && t2.textContent !== label) t2.textContent = label;   // written only on a change, so nothing churns
    for (var k = 0; k < c.length; k++) { var o = sel.options[+c[k].getAttribute("data-i")]; if (!o) continue; c[k].classList.toggle("is-selected", o.selected); c[k].classList.toggle("is-disabled", !!o.disabled); }
  }
  // The wheel handler for a closed field lives in tt-theme.js; this page builds its own widgets,
  // so it hands over its own repaint. docker.js registers the same shape for its copy, the two
  // never load on one page, and each sync is a no-op on a wrapper that is not its own.
  try { if (window.TTTheme && window.TTTheme.registerSelectSync) window.TTTheme.registerSelectSync(function (sel, wrap) { if (!wrap || !wrap.classList || !wrap.classList.contains("tt-dsel")) return false; ttDselSync(sel); return true; }); } catch (e) {}
  // The panel is fixed on open, so the page's overflow cannot clip a long list, and it flips up
  // where there is more room above. No transform-ancestor maths, since this page has no dialog.
  function ttDselPosition(trig, panel) {
    try {
      var r = trig.getBoundingClientRect(), gap = 4, edge = 14;
      var below = window.innerHeight - r.bottom - edge, above = r.top - edge;
      panel.style.position = "fixed"; panel.style.boxSizing = "border-box";
      panel.style.left = Math.round(r.left) + "px"; panel.style.minWidth = Math.round(r.width) + "px"; panel.style.maxWidth = "min(92vw, 420px)";
      if (below >= 200 || below >= above) { panel.style.top = Math.round(r.bottom + gap) + "px"; panel.style.bottom = "auto"; panel.style.maxHeight = Math.max(140, below - gap) + "px"; }
      else { panel.style.bottom = Math.round(window.innerHeight - r.top + gap) + "px"; panel.style.top = "auto"; panel.style.maxHeight = Math.max(140, above - gap) + "px"; }
    } catch (e) {}
  }
  if (!window.__ttSetDsel) {   // one document-level close handler for the page's lifetime
    window.__ttSetDsel = true;
    document.addEventListener("click", function () { var o = document.querySelectorAll("#tt-settings .tt-dsel.tt-open"); for (var i = 0; i < o.length; i++) o[i].classList.remove("tt-open"); });
    window.addEventListener("scroll", function (e) { var tgt = e && e.target; if (tgt && tgt.closest && tgt.closest(".tt-dsel-panel")) return; var o = document.querySelectorAll("#tt-settings .tt-dsel.tt-open"); for (var i = 0; i < o.length; i++) o[i].classList.remove("tt-open"); }, true);
  }
  // Indents the whole panel, tab strip and cards alike, so it starts at the first main-menu
  // tab; header.js stamps the offset. Padding the root is safe to repeat, since the root's border
  // edge does not move with its own padding.
  function alignSetTabs() {
    try {
      var al = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tt-align-left")) || 15;
      var rr = root.getBoundingClientRect();
      var need = al - rr.left;
      if (need > 0 && need < 60) root.style.paddingLeft = need + "px"; else root.style.paddingLeft = "";
      // Unraid's #displaybox is a few pixels wider than the viewport, so the panel would spill past
      // the edge. The right is padded to mirror the left inset, which brings it back inside.
      var padR = Math.round(rr.right - (document.documentElement.clientWidth - al));
      if (padR > 0 && padR < 80) root.style.paddingRight = padR + "px"; else root.style.paddingRight = "";
    } catch (e) {}
  }
  var alignT = null; // one resize listener for the page's lifetime
  window.addEventListener("resize", function () { clearTimeout(alignT); alignT = setTimeout(alignSetTabs, 150); });

  // The sub-tabs re-sort when the main menu order changes, whether by a drag or by an auto-mount.
  // A menu mutation re-runs render(), which re-reads the live order and rebuilds the strip while
  // tt.settab preserves the active tab. Gated on the order string itself, so an unrelated menu
  // mutation such as a badge stamp never triggers a rebuild. The order the first render() reads is
  // the starting point, or the first stamp after load would rebuild the page a third time.
  if (!window.__ttSetNavObs) {
    window.__ttSetNavObs = true;
    var menuEl9 = document.getElementById("menu");
    if (menuEl9 && window.MutationObserver) {
      var menuOrder = function () { return Array.prototype.map.call(document.querySelectorAll("#menu .nav-tile .nav-item:not(.util) > a[href]"), function (a9) { return a9.getAttribute("href"); }).join("|"); };
      var navT9 = null, lastOrd9 = menuOrder();
      new MutationObserver(function () {
        clearTimeout(navT9);
        navT9 = setTimeout(function () {
          try {
            var ord9 = menuOrder();
            if (ord9 && ord9 !== lastOrd9) { lastOrd9 = ord9; render(); }
          } catch (e9o) {}
        }, 200);
      }).observe(menuEl9, { childList: true, subtree: true });
    }
  }

  render();
  loadNotifyHub();
  // Pulls the engine config so the page shows what is saved, then re-renders. With the engine
  // down the defaults stay. An edit made during the round trip is kept rather than overwritten.
  var bootBusy = uiUnsynced();
  apiRead("config").then(function (c) {
    if (!c || typeof c !== "object") return;
    fullConfig = { schedules: c.schedules || [], watchdogs: c.watchdogs || [], bandwidths: c.bandwidths || [], notify: c.notify || { unraid: false, webhook: "" }, shape_iface: c.shape_iface || "", ui_settings: c.ui_settings || undefined };
    adoptUISettings(c.ui_settings, bootBusy); // render() below shows the adopted values
    // header.js stamped the look on <html> from this browser's copy, which the adopt may have
    // changed, and render() reads it, the section column's layout above all.
    try { if (typeof window.ttHeaderApply === "function") window.ttHeaderApply(); } catch (e9) {}
    // The palette migration cleaned the incoming map in place, so it is written back; otherwise
    // the next load's adopt would restore the old key from the mirror.
    if (adoptUISettings._migrated) { try { api("PUT", "config", c); } catch (e8) {} }
    if (!c.ui_settings || !Object.keys(c.ui_settings).length) { var seed9 = collectUISettings(); if (Object.keys(seed9).length) { Object.keys(seed9).forEach(function (k9) { uiPending[k9] = 1; }); pushUISettings(); } } // seed the mirror
    // An edit already in progress stays; otherwise the loaded values apply.
    if (!shapeDirty) shapeIface = fullConfig.shape_iface || "";
    render();
  }).catch(function () {});
})();
