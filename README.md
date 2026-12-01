<div align="center">

<img src="assets/dllusion-hero.svg" alt="SaveThePlan by Studio DLLusion and .keng" width="100%" />

<br /><br />

<a href="https://www.dllusion.com"><img src="assets/nav-website.svg" alt="Studio DLLusion Official Website" height="34" /></a>
&nbsp;
<a href="https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg"><img src="assets/nav-youtube.svg" alt="Official YouTube Channel .keng" height="34" /></a>
&nbsp;
<a href="#download"><img src="assets/nav-download.svg" alt="Download Windows Installer" height="34" /></a>
&nbsp;
<a href="#architecture"><img src="assets/nav-architecture.svg" alt="System Architecture" height="34" /></a>
&nbsp;
<a href="#security"><img src="assets/nav-security.svg" alt="Security Model" height="34" /></a>
&nbsp;
<a href="#build"><img src="assets/nav-build.svg" alt="Build From Source" height="34" /></a>
&nbsp;
<a href="LICENSE"><img src="assets/nav-license.svg" alt="PolyForm Noncommercial 1.0.0" height="34" /></a>

<br /><br />

<a href="https://www.dllusion.com"><img src="assets/dllusion-badge.svg" alt="Studio DLLusion www.dllusion.com .keng" height="32" /></a>

</div>

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

# SaveThePlan

Built by **Studio DLLusion** ([www.dllusion.com](https://www.dllusion.com), founded by **.keng**) · free for all people, never for sale or corporate profit.

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

## About SaveThePlan

**SaveThePlan** is a **100% offline local workspace vault, stream note manager, and Kanban project planner** for Windows, engineered solo by **.keng** at **Studio DLLusion** ([www.dllusion.com](https://www.dllusion.com)). The mission is simple: deliver high craft desktop software with zero paywalls, zero cloud lock in, zero telemetry, and zero corporate control.

<p align="center">
  <img src="assets/dllusion-bento.svg" alt="SaveThePlan Six Core Architectural Pillars" width="100%" />
</p>

* **100% Offline & Local First**: Zero cloud accounts, zero telemetry, and a strict Content Security Policy blocking all outbound network traffic. All notes and tasks live as plain local files synchronized with an embedded SQLite index.
* **Stream Channels, `[[Backlinks]]` & `#Topics`**: Organize projects into collapsible groups and channels with automatic `[[Category Backlinks]]`, `#hashtags`, per-channel contexts and entry types (starting empty by default), pinned items, auto-trimmed message endings, an auto-growing paste composer, and BLAKE3 verified local attachments.
* **Multi Window Kanban Planner**: Customizable columns, drag and drop task cards, priority levels, completion columns, and an optional live secondary `Project Plan` window.
* **Instant Full Text Search (SQLite FTS5)**: Sub millisecond offline global search (`Ctrl + K`) and unified timeline history across all projects, stream entries, and Kanban tasks.
* **Incremental Multi Path Backups**: Automated and manual incremental snapshots across multiple local drives with full **BLAKE3 manifest verification** and safe portable vault relocation.
* **Appearance Studio & UI Zoom**: 34 handcrafted eye-friendly Dark and OLED presets (including 13 deep OLED themes, zero light modes) with configurable UI density, corner geometry, typography scaling, and global `Ctrl + +` / `Ctrl + -` / `Ctrl + 0` zoom.

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

<a id="download"></a>

## Download & Install (Windows)

Download and run the Windows setup installer directly from this repository:

* **[Download SaveThePlan-Setup.exe (v1.3.0)](https://github.com/OpenforEveryone-Fu-The-Corpos/SaveThePlan/raw/main/SaveThePlan-Setup.exe)** (`2.05 MB` · [`SaveThePlan-Setup.exe`](SaveThePlan-Setup.exe))
* **Platform**: Windows 10 / 11 (64-bit) with Microsoft Edge WebView2 Runtime (preinstalled on Windows 11 and most Windows 10 systems).
* **No Admin Privileges Required**: Installs per-user into `%LOCALAPPDATA%\Programs\SaveThePlan` with Start Menu and optional Desktop shortcuts plus a clean Windows Uninstaller. Local vaults in `%LOCALAPPDATA%\SaveThePlan` are never deleted on upgrade or uninstall.
* **Windows SmartScreen Note**: Because this is a free, unsigned community release, Windows Defender SmartScreen may show a prompt on first launch — click **More info** -> **Run anyway**, verify the SHA-256 hash below, or [build directly from source](#build).
* **SHA-256 (`SaveThePlan-Setup.exe`)**: `4674A296881004BCB2E81214F3BDA9367BC4E7389AF55F4B3F86541ECA855C84`

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

## Visual Tour

<p align="center">
  <img src="assets/screenshots/01-stream-workspace.png" alt="SaveThePlan Stream Channels, 1-Click Project Plan Status Pills, and Colored Context/Type Composer" width="100%" />
</p>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/02-project-plan.png" alt="Per-Server Project Plan Kanban Board" width="100%" /><br />
      <strong>Per-Server Project Plan (Kanban)</strong><br />
      <sub>Custom columns, priority pills, inline task creation and editing, and optional second window</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/03-context-colors.png" alt="Per-Channel Context and Type Custom Color Picker" width="100%" /><br />
      <strong>Custom Context &amp; Type Colors per Channel</strong><br />
      <sub>Pick preset swatches or any custom hex color isolated per text channel with empty defaults</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/04-project-overview.png" alt="Project Overview Metrics, Markdown Notes, and Recent Activity" width="100%" /><br />
      <strong>Project Overview &amp; Live Metrics</strong><br />
      <sub>Atomic <code>overview.md</code> notes, task counters, and cross-channel activity feed</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/05-appearance-studio.png" alt="Appearance Studio with 34 Eye-Friendly Dark and OLED Presets" width="100%" /><br />
      <strong>Appearance Studio (34 Dark &amp; OLED Presets)</strong><br />
      <sub>Per-server or global dark and OLED themes tuned for all-day eye comfort</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

<a id="architecture"></a>

## System Architecture

<p align="center">
  <img src="assets/dllusion-architecture.svg" alt="SaveThePlan Five Layer Technical Architecture" width="100%" />
</p>

### Project Layout

<table>
  <thead>
    <tr>
      <th align="left">Path</th>
      <th align="left">Layer</th>
      <th align="left">Responsibility</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>backend/src/</code></td>
      <td>Rust Domain Core &amp; Tauri v2</td>
      <td>Workspace state engine, typed IPC commands, atomic storage, SQLite FTS5 index, and BLAKE3 snapshot backups</td>
    </tr>
    <tr>
      <td><code>backend/crates/win32_security/</code></td>
      <td>Isolated Win32 Security Crate</td>
      <td>Native <code>SetWindowDisplayAffinity</code> screen capture shield with zero direct vault filesystem access</td>
    </tr>
    <tr>
      <td><code>backend/crates/ambient_sentinel/</code></td>
      <td>Isolated Decoy Crate</td>
      <td>Synthetic decoy workspace generator cleanly separated from real user vault directories</td>
    </tr>
    <tr>
      <td><code>frontend/src/</code></td>
      <td>React &amp; TypeScript UI</td>
      <td>Zustand stores, Stream Channels, Multi Window Kanban Board, Global Search, Security Center, and Appearance Studio</td>
    </tr>
    <tr>
      <td><code>scripts/</code></td>
      <td>Offline Build Pipeline</td>
      <td>Reproducible production bundle and <code>savetheplan.exe</code> build orchestration with path scrubbing</td>
    </tr>
    <tr>
      <td><code>assets/</code></td>
      <td>Studio Visual System</td>
      <td>DLLusion Obsidian &amp; Crimson Signature vector assets</td>
    </tr>
  </tbody>
</table>

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

<a id="security"></a>

## Security Model & Privacy Controls

SaveThePlan enforces strict local boundaries and communicates security properties honestly:

* **Strict Offline Air Gap**: The Tauri v2 Content Security Policy blocks external network requests and telemetry by design.
* **Salted Argon2id Workspace Lock**: Optional app password lock with rate limiting to protect workspace access on unlocked sessions. Because vault files are stored as plain local files for portability and durability, SaveThePlan transparently recommends Windows BitLocker or EFS for full disk encryption.
* **Native Win32 Screen Capture Protection**: Isolated `win32_security` crate invoking `SetWindowDisplayAffinity` to shield windows from unauthorized screen capture.
* **Cryptographic Integrity**: Local file attachments and multi path backup snapshots are verified end to end using **BLAKE3** manifests.
* **Synthetic Decoy Generator**: Isolated `ambient_sentinel` crate generates realistic decoy files without touching real user vaults.

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

<a id="build"></a>

## Clone & Build From Source

Clone the official repository directly from GitHub:

```bash
git clone https://github.com/OpenforEveryone-Fu-The-Corpos/SaveThePlan.git
cd SaveThePlan
```

### Prerequisites

* **Node.js** 18+ (including `npm`)
* **Rust Toolchain** (`rustup`, Rust 1.77.2+ with MSVC target on Windows)
* **Windows 10 / 11** with Microsoft Edge WebView2 Runtime installed

### Build & Test Commands

```bash
# 1. Install frontend dependencies
cd frontend && npm ci && cd ..

# 2. Typecheck & build production frontend bundle
npm run frontend:build

# 3. Check Rust workspace & run all offline unit tests
npm run backend:check
npm run backend:test

# 4. Build standalone portable Windows executable (./savetheplan.exe)
npm run build:exe

# 5. Build Windows NSIS setup installer (./SaveThePlan-Setup.exe)
npm run build:installer
```

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

## Studio Attribution & Credits

<table>
  <thead>
    <tr>
      <th align="left">Role</th>
      <th align="left">Identity</th>
      <th align="left">Official Link</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Studio</strong></td>
      <td><strong>DLLusion</strong></td>
      <td><a href="https://www.dllusion.com">https://www.dllusion.com</a></td>
    </tr>
    <tr>
      <td><strong>Founder &amp; Lead Developer</strong></td>
      <td><strong>.keng</strong></td>
      <td><a href="https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg">Official YouTube Channel (.keng / DLLusion)</a></td>
    </tr>
    <tr>
      <td><strong>Official Repository</strong></td>
      <td><strong>OpenforEveryone-Fu-The-Corpos</strong></td>
      <td><a href="https://github.com/OpenforEveryone-Fu-The-Corpos/SaveThePlan">SaveThePlan on GitHub</a></td>
    </tr>
    <tr>
      <td><strong>Community</strong></td>
      <td>All Contributors</td>
      <td><a href="https://github.com/OpenforEveryone-Fu-The-Corpos/SaveThePlan/graphs/contributors">GitHub Contributors</a></td>
    </tr>
  </tbody>
</table>

> **Required Notice:**
> `Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)`
>
> In every copy, fork, redistribution, or derivative work, the studio **DLLusion**, the official website **https://www.dllusion.com**, the author name **.keng**, and the [official YouTube channel](https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg) must remain intact and unaltered in accordance with [LICENSE](LICENSE) and [NOTICE](NOTICE).

<p align="center">
  <img src="assets/dllusion-divider.svg" alt="Section divider" width="100%" />
</p>

## Contributing & License

* **Contributing**: Read [CONTRIBUTING.md](CONTRIBUTING.md) to learn how to report issues and submit pull requests.
* **License**: Governed by the **PolyForm Noncommercial License 1.0.0** (`PolyForm-Noncommercial-1.0.0`). See [LICENSE](LICENSE) and [NOTICE](NOTICE) for full legal terms and mandatory attribution rules.

<br />

<p align="center">
  <img src="assets/dllusion-footer.svg" alt="The DLLusion Pledge" width="100%" />
</p>
