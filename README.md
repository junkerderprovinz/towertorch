<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/towertorch-banner-dark.png">
    <img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/towertorch-banner.png" alt="TowerTorch" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/junkerderprovinz/towertorch/actions/workflows/build.yml"><img src="https://img.shields.io/github/actions/workflow/status/junkerderprovinz/towertorch/build.yml?branch=main&label=Build&style=for-the-badge&logo=githubactions&logoColor=white" alt="Build" height="36"></a>&nbsp;
  <a href="https://github.com/junkerderprovinz/towertorch/actions/workflows/lint.yml"><img src="https://img.shields.io/github/actions/workflow/status/junkerderprovinz/towertorch/lint.yml?branch=main&label=Lint&style=for-the-badge&logo=githubactions&logoColor=white" alt="Lint" height="36"></a>&nbsp;
  <a href="https://github.com/junkerderprovinz/towertorch/releases/latest"><img src="https://img.shields.io/github/v/release/junkerderprovinz/towertorch?style=for-the-badge&logo=github&logoColor=white&label=Release&color=1d99f3" alt="Release" height="36"></a>&nbsp;
  <a href="https://github.com/junkerderprovinz/towertorch/releases"><img src="https://img.shields.io/github/downloads/junkerderprovinz/towertorch/total?style=for-the-badge&logo=github&logoColor=white&label=Downloads&color=1d99f3" alt="Downloads" height="36"></a>&nbsp;
  <a href="https://developer.mozilla.org/docs/Web/JavaScript"><img src="https://img.shields.io/badge/Language-JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=white" alt="JavaScript" height="36"></a>&nbsp;
  <a href="https://ca.unraid.net/apps/towertorch-1n16wmh0i6n37p"><img src="https://img.shields.io/badge/Unraid-Plugin-f15a2c?style=for-the-badge&logo=unraid&logoColor=white" alt="Unraid Plugin" height="36"></a>&nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-blue?style=for-the-badge&logo=gnu&logoColor=white" alt="License: AGPL-3.0" height="36"></a>
</p>

<br>

<p align="center">
TowerTorch upgrades Unraid's Docker tab into a full container command post:
dependency-aware, health-gated start orchestration, live CPU/RAM/bandwidth limits
with built-in proof diagnostics, one-click actions, and clean, themeable badges,
all injected right into the native page. A small Go engine does the work; nothing
leaves your server.
</p>

<br>

<p><a id="table-of-contents" href="#table-of-contents"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/table-of-contents-dark.svg"><img src=".github/assets/sections/table-of-contents.svg" alt="Table of Contents" width="100%"></picture></a></p>

1. [Support](#1-support)
2. [What is this?](#2-what-is-this)
3. [Screenshots](#3-screenshots)
4. [Features](#4-features)
5. [Installation](#5-installation)
6. [The Docker tab](#6-the-docker-tab)
7. [The settings page](#7-the-settings-page)
8. [How it works](#8-how-it-works)
9. [Safety notes](#9-safety-notes)
10. [Uninstall](#10-uninstall)
11. [Development](#11-development)
12. [License](#12-license)
13. [How AI is used here](#13-how-ai-is-used-here)

<br>

<p><a id="1-support" href="#1-support"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/1-support-dark.svg"><img src=".github/assets/sections/1-support.svg" alt="1. Support" width="100%"></picture></a></p>

<p align="center">
A one-knight job: I build it, keep it running, work through the issues and add what people ask for, until nothing is missing. It is free, with no accounts, no telemetry, no ads and no paid tier. No asterisk anywhere. Nothing readable ever leaves your own walls. Forged on evenings and weekends, with heart and stubbornness.
</p>

<p align="center">
If it has earned a place on your server or computer, toss a coin to your knight: it helps cover the costs and keeps the project alive. It also makes this knight's heart beat a little faster. Three ways below, whichever suits you.
</p>

<br>

<p align="center">
  <a href="https://buymeacoffee.com/junkerderprovinz"><img src="https://raw.githubusercontent.com/junkerderprovinz/junkerderprovinz/main/donate/buttons/give.svg#svgView(viewBox(-23.082,-20.153,888.064,285.606))" alt="Buy me a coffee" width="168.773" height="54.278"></a>
  <a href="https://www.paypal.com/donate/?hosted_button_id=76FVV52TKXTUS"><img src="https://raw.githubusercontent.com/junkerderprovinz/junkerderprovinz/main/donate/buttons/give.svg#svgView(viewBox(890.818,-20.153,888.064,285.606))" alt="PayPal" width="168.773" height="54.278"></a>
  <a href="https://junkerderprovinz.github.io/junkerderprovinz/"><img src="https://raw.githubusercontent.com/junkerderprovinz/junkerderprovinz/main/donate/buttons/give.svg#svgView(viewBox(1804.718,-20.153,888.064,285.606))" alt="Donate with crypto" width="168.773" height="54.278"></a>
</p>

<br>

<p><a id="2-what-is-this" href="#2-what-is-this"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/2-what-is-this-dark.svg"><img src=".github/assets/sections/2-what-is-this.svg" alt="2. What is this?" width="100%"></picture></a></p>

TowerTorch gives Unraid's native **Docker, Plugins and VM tabs** both muscle
and a makeover, without replacing a single page. Everything is enhanced in place.

On the **Docker tab** it replaces start-order guesswork with a **start plan**:
containers declare what they depend on, and the engine starts them in dependency
order, releasing the next stage only when a container is actually **ready** (not
merely "running"). It adds per-container **CPU, RAM and bandwidth limits**, a
compact **actions column**, and a badge-based UI that shows live state at a glance.
The **Plugins tab** gets the same styling (uniform logos and badges for author,
version, status and changelog), and the **VM tab** picks up matching icon theming.

Accent or rainbow colours, a configurable badge shape and a floating action bar tie
it all together, and TowerTorch can extend the same theme to Unraid's **main
menu bar** (opt-in) and turn the **Settings page** category icons into large square
badges. A **Bereiche** (Areas) tab in the settings lets you turn each area (menu bar,
Docker, Plugins, VMs, Settings) on or off independently, each with its own style tab.

**Your server's UI on fire. Your disks stay cool.**

<br>

<p><a id="3-screenshots" href="#3-screenshots"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/3-screenshots-dark.svg"><img src=".github/assets/sections/3-screenshots.svg" alt="3. Screenshots" width="100%"></picture></a></p>

Every picture uses a different accent colour. The server and its apps, shares and addresses are made up.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-1.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-1-light.png" alt="The Docker tab in TowerTorch&#x27;s default gold with nine containers as cards, each with its load, a start plan button and an autostart switch" width="100%"></picture></p>

### Your containers, lined up or laid out

See your Docker tab as cards or as a list, with live load and the start plan on every container.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-2.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-2-light.png" alt="The Main page in blue with the array, the parity disk and four data disks as tiles" width="100%"></picture></p>

### Every disk, temperature included

The Main page shows your disks as tiles or as a table. Fill level and temperature are easy to spot on each one.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-3.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-3-light.png" alt="The Shares page in green with twelve user shares as a list, each with its storage and free space" width="100%"></picture></p>

### Every share and its free space

Storage, protection and free space sit on badges, in a list or on tiles.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-4.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-4-light.png" alt="The Plugins page in violet with twelve installed plugins as tiles" width="100%"></picture></p>

### Your plugins, finally in uniform

Every plugin gets the same logo tile and the same badges for author, version and status.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-5.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-5-light.png" alt="The VMs page in pink with Home Assistant OS, Windows 11, Ubuntu Server and Debian as a list" width="100%"></picture></p>

### Your VMs, one click from booting

Cores, memory, disks and graphics of every VM at a glance, as a list or as tiles.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-6.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-6-light.png" alt="The start plan window in teal with a chain from MariaDB and Redis to Nextcloud, over the dimmed Docker list" width="100%"></picture></p>

### Start order, by who needs whom

Each container waits until the ones it depends on are ready. The plan draws it as a chain.

<br>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-7.png"><img src="https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/.github/assets/screenshots/towertorch-7-light.png" alt="Unraid&#x27;s login page in TowerTorch&#x27;s dark look with an orange login button" width="100%"></picture></p>

### Even the login fits the look

Your accent, your shape and your logo are on Unraid's login page too, dark or light.

<br>

<p><a id="4-features" href="#4-features"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/4-features-dark.svg"><img src=".github/assets/sections/4-features.svg" alt="4. Features" width="100%"></picture></a></p>

**Orchestration**
- Start plan with dependencies ("start the app after its database"), computed
  into parallel start stages.
- Readiness probes per container: running (with grace), TCP port, HTTP check,
  log-line match, or a command inside the container.
- Failure policies per node: abort dependents, continue, or degrade.
- Dependencies on containers **outside** the plan just work: the engine resolves
  them implicitly, nothing is written into your plan.
- Watchdog (auto-restart on crash or unhealthy, rate-capped per hour) and time
  schedules (start/stop/restart at fixed times, per weekday). When a container
  the watchdog gave up on runs again, an alert says so, also on a channel that
  only takes problems.
- Per-container restart policy (no, unless-stopped, always, on-failure) set from
  the plan editor, applied live with a Docker update and mirrored into the
  template so it survives Apply.
- Idle auto-stop (ContainerNursery-style): stop a container after it stays idle
  (low CPU **and** low network) for a set number of minutes. A busy container is
  never stopped, and a host/container-network container (whose per-container idle
  can't be measured) is skipped. TowerTorch does not wake it back up: a schedule, the
  plan, or Unraid's autostart does.

**Maintenance plan and the fortress**
- A maintenance plan beside the start plan: back up, update, check and restart
  the server in that order, by hand or on a schedule. BombVault takes the
  backups, ShipLog the updates and FireSquire checks the server first, and a
  NO-GO keeps it running. A step whose app is missing is skipped and named in
  the report, and the summary goes out to your notification channels.
- TowerTorch joins your fortress with its twelve-word phrase, keeps only its own
  keys and follows a phrase change by itself. The other apps of the fortress can
  read how it is doing: a start in order that is running, containers that did
  not come up and why, and the watchdog's restarts. At home they reach
  TowerTorch directly, relay or not, on a port that lets in fortress members
  and nobody else.
- TowerTorch can step out of the fortress from its card and come back with
  Rejoin, without the phrase. While it is out, the other apps don't see it, and
  it stays out after a restart.
- When a TollRoll in your fortress takes over the notifications of your apps,
  TowerTorch hands its alerts and the plan's summary to it, so TollRoll's quiet
  hours, daily summary and limits hold for them as well. The Notifications card
  says so while it does. Without TollRoll, or with that switch off there,
  TowerTorch sends to its own channels.

**Resource limits**
- Live CPU limit, CPU pinning (topology-aware, with P/E-core detection on Intel
  hybrid CPUs) and RAM limit via Docker update, no container restart.
- Upload limit (tbf shaper) and download limit (pure netfilter policing, never
  a tc ingress qdisc) per container, applied inside the container's own network
  namespace. Works for bridge, ipvlan and macvlan networks alike.
- Built-in proof: the bandwidth editor reads the LIVE rule from the container and
  shows either the applied state or the exact failure: a silent no-op is
  impossible.

<details>
<summary><b>UI</b></summary>

- Actions column, in three rows that line up with the badges next to them:
  WebUI, log, edit; restart, pause, stop/start; console, update, remove and a
  "…" menu with the container's project/support/donate links, harvested from
  Unraid's own page data.
- Pick several containers by their logo tile (Ctrl or Shift and a click, Space
  from the keyboard, or a plain click in multi-select) to start, stop or remove
  them together.
- Clean badges for state, network, IPs (click to copy), ports, volumes, update
  status; live CPU/RAM/bandwidth values with their limit editors attached.
- Header status island: at-a-glance array fill, CPU, RAM, temperatures, running
  containers and a live network throughput chip (down/up, click to switch between
  bits and bytes); each chip is toggleable and re-arrangeable.
- List view, a card (grid) view, and a Folder view (grouped by Unraid's own
  organizer). In the folder view every container is a tile of the same size:
  icon, name and IP, an update badge when one is ready, live CPU and RAM bars
  while it runs, and WebUI, start or stop and restart. A folder's head shows
  how many of its containers run, their combined CPU and RAM, and their logos
  while it is folded. Folders collapse and expand, can hide their stopped
  containers, and start, stop, restart or update everything in them. The
  pencil edits a folder's name, colour, icon and members, a tile at the end
  creates a new one, and a container dragged onto a folder moves into it. The
  live search opens any folder with a match, and the scroll position is kept
  across every folder action. Folders from another folder plugin can be taken
  over from the gear menu: a preview shows which containers land in which
  folder, and folders that already exist stay as they are.
- Theming: one accent colour for everything, or rainbow mode with an editable
  palette; icon colours toggleable; settings sync across origins (IP, hostname,
  domain) via the engine, and they survive cleared browser data. **State colours
  off** gives badges, state dots, usage bars and header chips the accent instead of
  green, orange and red, also in plugins that take TowerTorch's colours.
- Icon pipeline: each logo gets the treatment it can actually take. A logo whose
  visible pixels are already one tone is flattened to clean ink; for a known app a
  real monochrome glyph is fetched and flattened instead; anything else is tinted so
  the drawing inside the image survives. The two icon sets used are
  [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0-1.0, the glyph)
  and [dashboard-icons](https://github.com/homarr-labs/dashboard-icons) (Apache-2.0,
  the colour artwork); the engine fetches and caches them on the flash in the
  background, so the browser never waits on a CDN and a box with no internet simply
  keeps the icons it shipped with. A container icon you set yourself, one that differs
  from the icon its template ships, is never swapped for a curated one, only coloured.
  A container without an icon of its own shows the logo of the app it runs, known by
  its image and by its name only when the image gives nothing away. About seventy of
  these logos ship with the plugin (from dashboard-icons, listed in
  `container-app-marks/README.md`), so they show without internet too, and the
  **App logos** card on the Docker tab of the settings turns them off.
  Choose the treatment globally under **Logos & Icons**, or pin it per container / VM /
  plugin in that item's own window. That card
  previews the choice on real Docker, VM and Plugin icons from this box, through the
  same pipeline the tabs themselves run.
- Dropdowns take the scroll wheel: hover a **closed** selection field and the wheel
  steps through its values without opening the panel, the way a native `<select>`
  does. It clamps at the first and last entry; an open panel keeps its own scrolling.
- Master theming switch: one toggle turns **all** visual theming off and keeps
  only the orchestration functions (start plan, limits, bandwidth, watchdog,
  schedules, idle-stop), leaving a native-looking Docker tab.
- Areas: the Docker, Plugins, VM and **Favorites** tabs, plus (opt-in) the main menu
  bar, the **Start (Main)** tab and the Settings-page category icons (large square
  badges), each toggleable under **Bereiche** (Areas) with its own style tab. The VM
  tab is styled to match the Docker tab exactly (logo badge, state/CPU/RAM/IP badges,
  autostart switch); the Favorites tab reuses the category-icon badges.
- Tab view: on every tab with sub-tabs (Shares detail, Start/Main, Plugins, VMs)
  choose per tab whether the sub-tabs render as stacked TowerTorch sections or as native
  Unraid sub-tabs (native by default).
- VM tab: full Docker-tab parity, logo badge, state/CPU/RAM/IP badges, an actions
  column, per-VM CPU/RAM/bandwidth limit gears (a graphical P/E-aware CPU core-picker,
  a CPU cap, RAM and up/down caps, a live bandwidth rate) and a live vDisk grow, the
  accent autostart switch, a list/grid (card) view and rainbow mode.
- Logo background (per area, in the View card): put the container / plugin / VM /
  category logo on a coloured accent badge and recolour it monochrome black or white
  for contrast, or leave it natural.
- Tile views beyond Docker: the disks on **Start (Main)**, the shares on **Shares**,
  the plugins and the VMs can each be shown as tiles. On Start, array, pools, boot,
  Unassigned Devices and the array operations sit in cards of their own, and a disk
  tile only mentions SMART, errors and rates when there is something to say.
- Small animated pictures where something happens: the array's fill level is a
  vessel that sloshes, a disk's platter turns while it reads or writes, data flows
  through SSD, NVMe and USB drives, the mover sends packets from the pools into the
  array, and a running parity check shows a progress ring. The start plan window
  draws the container's own dependency chain lighting up in start order. All of it
  follows the motion setting and rests when your system asks for reduced motion.
- Unraid's own settings pages, share pages, the container form and the VM editor
  are laid out as cards with switches instead of checkboxes, keeping Unraid's field
  order, and every field gets an (i) that explains it.

</details>

<br>

<p><a id="5-installation" href="#5-installation"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/5-installation-dark.svg"><img src=".github/assets/sections/5-installation.svg" alt="5. Installation" width="100%"></picture></a></p>

Unraid → **Plugins → Install Plugin** → paste:

```
https://raw.githubusercontent.com/junkerderprovinz/towertorch/main/plugin/towertorch.plg
```

The plugin installs the UI pages and starts the engine (a single Go daemon
listening on a local unix socket). Updates install the same way; the daemon is
restarted automatically.

<br>

<p><a id="6-the-docker-tab" href="#6-the-docker-tab"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/6-the-docker-tab-dark.svg"><img src=".github/assets/sections/6-the-docker-tab.svg" alt="6. The Docker tab" width="100%"></picture></a></p>

- Every row gets its badges, the actions column, and the resource lines
  (CPU / RAM / BW) with a gear each. The gear is filled in your accent colour
  when a limit is set.
- The **plan badge** opens the per-container editor: manage-in-plan toggle,
  dependencies, readiness probe, start delay, failure policy, watchdog and
  schedules. One save button stores it all.
- The **bandwidth gear** opens the up/down limit editor. After saving, the popup
  stays open and verifies the applied rule live inside the container.
- The gear in the table header opens the global menu: list/grid/folder view
  (Folder view adds its own detailed/grid/list content-density switch),
  basic/advanced view, rainbow and icon-colour toggles, filter, badge selection,
  and the running UI + engine versions.

<br>

<p><a id="7-the-settings-page" href="#7-the-settings-page"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/7-the-settings-page-dark.svg"><img src=".github/assets/sections/7-the-settings-page.svg" alt="7. The settings page" width="100%"></picture></a></p>

**Settings → Utilities → TowerTorch** holds the appearance settings (accent
colour with an embedded picker, rainbow palette, shape, motion, density, column
defaults), one tab per area, the list of containers pinned to their original logo,
the bandwidth interface (blank = auto-detected from the container's default route)
and notifications. Every row has an (i) that explains it, and rows that depend on a
switch stay locked while it is off. Settings are mirrored into the engine config, so
every browser and origin sees the same configuration, and only what changed is sent.
The one exception is OLED, which puts the dark look on true black and stays on the
device it was switched on, since it belongs to the screen. The **Info** tab shows the
installed version and where its updates stand, as Unraid's plugin manager sees them,
and lists the engine and GlimStone under **Components**.

<br>

<p><a id="8-how-it-works" href="#8-how-it-works"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/8-how-it-works-dark.svg"><img src=".github/assets/sections/8-how-it-works.svg" alt="8. How it works" width="100%"></picture></a></p>

| Piece | What it does |
| --- | --- |
| `towertorch` daemon (Go) | Talks to the Docker socket (list/start/stop/update only), computes start stages, runs probes, applies limits, persists plan + config on the flash |
| Unix socket + PHP proxy | The UI talks to `/api/*` through a same-origin proxy with a strict path allowlist; writes carry Unraid's csrf token |
| Page scripts | Enhance the native Docker tab in place (badges, actions, editors); a settings page under Utilities |

The daemon exposes proof endpoints (`/api/limitlog`, `/api/bwstatus`) so the UI
can always show what REALLY happened: values read back from Docker, live tc and
netfilter state from the container's netns, and the monitor's last apply attempt.

<br>

<p><a id="9-safety-notes" href="#9-safety-notes"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/9-safety-notes-dark.svg"><img src=".github/assets/sections/9-safety-notes.svg" alt="9. Safety notes" width="100%"></picture></a></p>

- **No tc ingress qdisc, ever.** Download limiting is pure netfilter policing on
  the container's INPUT chain; the `sch_ingress` module (which can freeze some
  Unraid kernels) is never touched: a unit test enforces that the download path
  cannot even emit a tc command.
- Quirk compensation is built in and CI-proven: legacy iptables (≥ 1.8.12)
  applies byte rates as bits, detected and compensated ×8; hashlimit minimum
  burst honoured; every build measures real throughput through the rule in a
  live container netns.
- Shaping is skipped for host-network / shared-netns containers (it would shape
  the host or another container).
- The proxy never passes raw Docker create/exec/build; only read + lifecycle
  verbs are exposed.

<br>

<p><a id="10-uninstall" href="#10-uninstall"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/10-uninstall-dark.svg"><img src=".github/assets/sections/10-uninstall.svg" alt="10. Uninstall" width="100%"></picture></a></p>

**Plugins → Remove**. The daemon is stopped by PID and all program files are
removed. The start plan and config on the flash are kept, so a reinstall picks up
where you left off; delete `/boot/config/plugins/towertorch/` if you want
a truly clean slate.

<br>

<p><a id="11-development" href="#11-development"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/11-development-dark.svg"><img src=".github/assets/sections/11-development.svg" alt="11. Development" width="100%"></picture></a></p>

```bash
go build ./...          # engine
go test ./internal/...  # unit tests (incl. the qdisc-free download guard)
bash plugin/pkg_build.sh <version>   # build the .txz package (Linux/CI)
```

CI builds the package, lints, and runs three hardware-truth proofs on every push:
real `docker update` limit assertions against dockerd, the netfilter policing
rule applied and verified inside a live container netns, and a real throughput
measurement through the rule.

<br>

<p><a id="12-license" href="#12-license"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/12-license-dark.svg"><img src=".github/assets/sections/12-license.svg" alt="12. License" width="100%"></picture></a></p>

**Copyright (C) 2026 Junker der Provinz.**

TowerTorch is free software under the **GNU Affero General Public License v3.0** (AGPL-3.0); see [LICENSE](LICENSE). You may run, study, share and modify it. If you distribute it, or run a modified version as a network service, you must release your source under the same AGPL-3.0 terms and keep the existing copyright and attribution notices intact.

**Name and branding are not licensed.** The AGPL covers the source code only. "TowerTorch", its logo and its branding remain reserved: a fork or derivative must use its own distinct name and branding, and may not present itself as TowerTorch. This keeps it unambiguous which project is the original.

<br>

<p><a id="13-how-ai-is-used-here" href="#13-how-ai-is-used-here"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/sections/13-how-ai-is-used-here-dark.svg"><img src=".github/assets/sections/13-how-ai-is-used-here.svg" alt="13. How AI is used here" width="100%"></picture></a></p>

One knight builds this, and AI is one of the tools I work with, the same way I work with an editor or a compiler. It helps me write code and documentation and it checks my work, and that saves me a good many evenings. It does not make the decisions, though. I read and understand everything before it ships, and if something here breaks, that is on me and not on the tool.

You do not have to take my word for it. The code is open and every release note is written by hand. The issue tracker shows how problems actually get handled, including the ones I got wrong the first time. If you find something that is not right, open an issue and I will look at it.

<br>

Questions, bugs, ideas or feature requests? Please [open a GitHub issue](https://github.com/junkerderprovinz/towertorch/issues).
