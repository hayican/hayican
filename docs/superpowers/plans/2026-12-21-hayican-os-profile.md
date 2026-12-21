# `hayicanOS` GitHub Profile README Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the volcano GitHub profile README on `main` (after archiving it on `archive/volcano`) with the professional, interactive, easter-egg-rich `hayicanOS v2.0` profile featuring hybrid coding stats.

**Architecture:** All visual components are standalone, CSS-only animated SVGs under `assets/os-*.svg` sharing one dark-slate/cyan/emerald OS window design language, composed inside `README.md` using GitHub-native `<picture>` (Dark/Light mode swap) and nested `<details><summary>` interactive drawers. A lightweight PowerShell verification script validates XML well-formedness, GitHub SVG safety (no `<script>` or inline event handlers), `prefers-reduced-motion`, asset references, balanced HTML tags, and live stats endpoint health.

**Tech Stack:** GitHub Flavored Markdown + sanitized HTML (`<picture>`, `<details>`, `<summary>`), standalone SVG + CSS `@keyframes`, `skillicons.dev`, live GitHub stats widget (with verified fallback), PowerShell 5.1 verification script.

**Spec:** `docs/superpowers/specs/2026-12-21-hayican-os-profile-design.md`

## Global Constraints

- Preserve the existing volcano profile intact on git branch `archive/volcano` before removing old volcano assets from `main`.
- Zero JavaScript, zero `<form>`, zero `<script>`, and zero inline `on*=` attributes inside SVGs (GitHub Camo strips/rejects them).
- Every animated SVG must include `@media (prefers-reduced-motion: reduce)` disabling animations cleanly.
- Palette: surface `#0d1117` / `#161b22`, border `#30363d`, traffic-light dots `#ff5f56` / `#ffbd2e` / `#27c93f`, primary accents `#38bdf8` (cyan) & `#34d399` (emerald), secondary warning accents `#fbbf24` (amber) & `#fb7185` (coral).
- Width budget: full-width SVGs `900px`, 2-column project cards `420px`, contact dock buttons `200px`; all local `assets/os-*.svg` links in `README.md` include `?v=<tag>` cache-busting query params.
- No GitHub Actions, no external serverless backend, and never ship a broken/rate-limited external widget image.

## Review Focus

- **SVG XML parse failure under Camo:** An unescaped `&` or malformed tag breaks the entire image on GitHub — pinned by strict `[xml]` parsing of every `assets/os-*.svg` in `scripts/verify-profile.ps1` (Tasks 1–5).
- **Light Mode illegibility / missing identity:** Switching GitHub to Light Mode must trigger the Flashbang hero easter egg while still clearly showing `hayican` / `Fatih Abrisam Utomo` — pinned by Light Hero content & `<picture>` media-query checks (Tasks 2 & 5).
- **Broken or skewed live GitHub stats widget:** Public `github-readme-stats` mirrors can rate-limit or show skewed/empty Top Languages for `@hayican` — pinned by live HTTP + SVG-error check and explicit fallback priority in Task 5.
- **Unbalanced nested `<details>` tags:** A missing closing `</details>` in the 5-layer `Trash` trap breaks the rest of the README layout — pinned by tag-balance verification in Task 5.
- **Accidental loss of volcano version or broken asset paths:** Removing old volcano SVGs from `main` must not delete `archive/volcano`, and every `assets/os-*.svg` path referenced in `README.md` must exist on disk — pinned by branch and file-reference checks in Tasks 1 & 5.

---

## File Structure

- `archive/volcano` (git branch) — Frozen snapshot of commit `a153338` (original volcano README + assets).
- `scripts/verify-profile.ps1` — Zero-dependency PowerShell 5.1 validator for SVGs, `README.md` links/tags, and `archive/volcano` integrity.
- `assets/os-hero-dark.svg` (900×320) — Dark Mode `hayicanOS v2.0` desktop hero with terminal `whoami`, animated toast, and Light Mode hint.
- `assets/os-hero-light.svg` (900×320) — Light Mode **FLASHBANG** alert easter egg hero retaining Fatih's name & role.
- `assets/os-footer.svg` (900×44) — Minimal OS taskbar status footer.
- `assets/os-h-about.svg`, `assets/os-h-stack.svg`, `assets/os-h-stats.svg`, `assets/os-h-work.svg`, `assets/os-h-contact.svg` (900×48 each) — Window-tab section headers.
- `assets/os-monitor.svg` (900×240) — Custom `hayicanOS System Monitor` (`htop`-style primary stack usage + witty `sleep.service` row).
- `assets/os-p-oriena.svg`, `assets/os-p-xpact.svg`, `assets/os-p-tanisync.svg`, `assets/os-p-laporpak.svg` (420×190 each) — 2×2 OS-window project cards.
- `assets/os-c-portfolio.svg`, `assets/os-c-linkedin.svg`, `assets/os-c-instagram.svg` (200×52 each) — Contact dock buttons.
- `README.md` — Final `hayicanOS v2.0` profile assembling all assets, Hybrid stats, interactive `<details>` explorer, and raw HTML comment easter egg.

---

### Task 1: Archive Volcano Profile & Create Verification Script

**Files:**
- Branch: `archive/volcano` (created from `a153338`)
- Create: `scripts/verify-profile.ps1`

**Interfaces:**
- Produces: `scripts/verify-profile.ps1` accepting `-Mode SvgOnly | Full` and `-SvgPaths <string[]>`, exiting `0` on pass and non-zero with exact failure reasons on fail.

- [ ] **Step 1: Create `archive/volcano` branch at the pre-change volcano commit**

Run: `git branch archive/volcano a153338; git show --stat archive/volcano:README.md`
Expected: Branch `archive/volcano` exists and `archive/volcano:README.md` references `assets/volcano.svg`.

- [ ] **Step 2: Write `scripts/verify-profile.ps1`**

Implement PowerShell 5.1 script with parameters `[ValidateSet('SvgOnly','Full')][string]$Mode = 'Full'` and `[string[]]$SvgPaths = @()`:
- In `SvgOnly` (or `Full` over all `assets/os-*.svg`):
  - Parse each SVG with `[xml](Get-Content -Raw $path)` (fails on malformed XML).
  - Verify `<svg>` has `viewBox`, `width`, `height`, and `role="img"`.
  - Fail if SVG contains `<script` or `\son[a-z]+\s*=` (GitHub Camo safety).
  - If SVG contains `@keyframes`, verify it also contains `prefers-reduced-motion`.
- In `Full`:
  - Verify `archive/volcano` branch exists and contains `assets/volcano.svg`.
  - Verify `README.md` has matching counts of `<details` and `</details>`, matching `<summary` and `</summary>`, `<picture>` with both `prefers-color-scheme: dark` and `prefers-color-scheme: light`, and an HTML comment `<!--`.
  - Extract every `assets/os-*.svg` path from `README.md`, verify the file exists on disk, and verify each carries a `?v=` cache-bust query parameter.

- [ ] **Step 3: Run verification script in `SvgOnly` mode against an intentionally missing check to confirm it fails cleanly, then verify `archive/volcano` check passes**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode SvgOnly -SvgPaths assets/nonexistent.svg`
Expected: Non-zero exit code reporting missing file.

- [ ] **Step 4: Commit design doc, plan, and verification script**

Run: `git add docs/superpowers/ scripts/verify-profile.ps1; git commit -m "chore: archive volcano branch and add hayicanOS spec, plan, and verifier"`
Expected: Clean commit on `main`; `archive/volcano` remains untouched at `a153338`.

---

### Task 2: Build Hero Banners (Dark + Light Flashbang) & OS Footer

**Files:**
- Create: `assets/os-hero-dark.svg`
- Create: `assets/os-hero-light.svg`
- Create: `assets/os-footer.svg`

**Interfaces:**
- Consumes: `scripts/verify-profile.ps1` (`-Mode SvgOnly`)
- Produces:
  - `assets/os-hero-dark.svg` (`viewBox="0 0 900 320"`, `width="900"`, `height="320"`)
  - `assets/os-hero-light.svg` (`viewBox="0 0 900 320"`, `width="900"`, `height="320"`)
  - `assets/os-footer.svg` (`viewBox="0 0 900 44"`, `width="900"`, `height="44"`)

- [ ] **Step 1: Verify target SVGs do not exist yet**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode SvgOnly -SvgPaths assets/os-hero-dark.svg,assets/os-hero-light.svg,assets/os-footer.svg`
Expected: FAIL (files missing).

- [ ] **Step 2: Create `assets/os-hero-dark.svg`**

900×320 dark-slate (`#0d1117` / `#161b22`, `#30363d` border) OS desktop window:
- Top bar: traffic-light dots (`#ff5f56`, `#ffbd2e`, `#27c93f`), title `hayicanOS v2.0 — ~/fatih-abrisam-utomo`, status `03:14 AM · ☕ 94%`.
- Terminal pane (left): `$ whoami` → `Fatih Abrisam Utomo (hayican)` in `#38bdf8`, role `IT Student · Web & Mobile Developer · Hackathon Collaborator`, blinking terminal cursor (`@keyframes`).
- Notification toast card (right): subtle animated fade/pulse showing `[INFO] git push --force: blocked by common sense` and `[STATUS] Shipping web & mobile apps with teams`.
- Bottom status strip: `Hint: switch GitHub to Light Mode (at your own risk)`.
- Include `@media (prefers-reduced-motion: reduce)`.

- [ ] **Step 3: Create `assets/os-hero-light.svg`**

900×320 Light Mode **FLASHBANG** alert window:
- Bright crisp OS alert chrome (`#ffffff` / `#f8fafc` window, `#fbbf24` / `#fb7185` warning bar, dark `#0f172a` text for high legibility).
- Headline: `FLASHBANG DETECTED — MY EYES!!` with subtle pulsing warning icon.
- Subtext: `"You actually switched to Light Mode. Respect. Secret badge unlocked: [SOLAR SURVIVOR]"`
- Clear professional identity footer inside the window: `hayican // Fatih Abrisam Utomo — IT Student · Web & Mobile Developer`.
- Include `@media (prefers-reduced-motion: reduce)`.

- [ ] **Step 4: Create `assets/os-footer.svg`**

900×44 minimal OS taskbar/status bar (`#0d1117`, `#30363d` border) with green status dot `#34d399` and monospace text: `hayicanOS v2.0 · Ready · UTF-8 · LF · Built with zero JS`.

- [ ] **Step 5: Validate Hero & Footer SVGs**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode SvgOnly -SvgPaths assets/os-hero-dark.svg,assets/os-hero-light.svg,assets/os-footer.svg`
Expected: PASS (0 errors).

- [ ] **Step 6: Commit Hero & Footer SVGs**

Run: `git add assets/os-hero-dark.svg assets/os-hero-light.svg assets/os-footer.svg; git commit -m "feat: add hayicanOS dark/light hero banners and footer SVGs"`

---

### Task 3: Build Section Headers & `hayicanOS System Monitor` SVG

**Files:**
- Create: `assets/os-h-about.svg`
- Create: `assets/os-h-stack.svg`
- Create: `assets/os-h-stats.svg`
- Create: `assets/os-h-work.svg`
- Create: `assets/os-h-contact.svg`
- Create: `assets/os-monitor.svg`

**Interfaces:**
- Consumes: `scripts/verify-profile.ps1` (`-Mode SvgOnly`)
- Produces:
  - 5 section headers (`viewBox="0 0 900 48"`, `width="900"`, `height="48"`)
  - `assets/os-monitor.svg` (`viewBox="0 0 900 240"`, `width="900"`, `height="240"`)

- [ ] **Step 1: Create the 5 OS window-tab section headers (`os-h-*.svg`)**

Each 900×48 with matching dark window header chrome, traffic-light dots, and clean monospace command/path title:
- `assets/os-h-about.svg`: `~/about.md` (`cat about.md`)
- `assets/os-h-stack.svg`: `~/tech-stack` (`ls -la ./stack`)
- `assets/os-h-stats.svg`: `~/system-monitor` (`./htop --stack`)
- `assets/os-h-work.svg`: `~/projects` (`open ./selected-work`)
- `assets/os-h-contact.svg`: `~/contact` (`ping hayican`)

- [ ] **Step 2: Create `assets/os-monitor.svg`**

900×240 `htop` / Activity Monitor OS window:
- Title bar: `hayicanOS System Monitor — Primary Stack Load (Personal + Hackathon Teams)`.
- 5 horizontal progress bars with smooth CSS load-in animation (`prefers-reduced-motion` supported):
  1. `TypeScript / JavaScript` — Web & Mobile Core (`92%`, `#38bdf8`)
  2. `React / Next.js / Svelte` — Frontend Web (`88%`, `#34d399`)
  3. `React Native / Expo` — Cross-Platform Mobile (`80%`, `#38bdf8`)
  4. `PHP / Laravel` — Backend & Full-Stack (`74%`, `#fbbf24`)
  5. `Docker / DevOps` — Containers & Shipping (`65%`, `#a78bfa`)
- Bottom process table divider + witty line: `PID 404   sleep.service        0.0% CPU   status: deferred until after demo`.

- [ ] **Step 3: Validate all 6 SVGs**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode SvgOnly -SvgPaths assets/os-h-about.svg,assets/os-h-stack.svg,assets/os-h-stats.svg,assets/os-h-work.svg,assets/os-h-contact.svg,assets/os-monitor.svg`
Expected: PASS (0 errors).

- [ ] **Step 4: Commit Section Headers & System Monitor**

Run: `git add assets/os-h-*.svg assets/os-monitor.svg; git commit -m "feat: add hayicanOS section headers and System Monitor SVG"`

---

### Task 4: Build 4 Project Window Cards & 3 Contact Dock Buttons

**Files:**
- Create: `assets/os-p-oriena.svg`
- Create: `assets/os-p-xpact.svg`
- Create: `assets/os-p-tanisync.svg`
- Create: `assets/os-p-laporpak.svg`
- Create: `assets/os-c-portfolio.svg`
- Create: `assets/os-c-linkedin.svg`
- Create: `assets/os-c-instagram.svg`

**Interfaces:**
- Consumes: `scripts/verify-profile.ps1` (`-Mode SvgOnly`)
- Produces:
  - 4 project cards (`viewBox="0 0 420 190"`, `width="420"`, `height="190"`)
  - 3 contact dock buttons (`viewBox="0 0 200 52"`, `width="200"`, `height="52"`)

- [ ] **Step 1: Create the 4 OS-window project cards (`assets/os-p-*.svg`)**

Each 420×190 with mini window chrome (3 dots + filename tab), crisp project title, 2-line description, and clean tech pills:
- `assets/os-p-oriena.svg` (`oriena.app`): **OrienaWeb** — `E-commerce frontend for an artisan bakery, with a hamper builder and taste matcher.` — pills: `React`, `Vite`, `Tailwind`, `Framer Motion`.
- `assets/os-p-xpact.svg` (`xpact.app`): **XPact** — `Gamified quest platform connecting vocational students with local SMEs.` — pills: `JavaScript`.
- `assets/os-p-tanisync.svg` (`tanisync.mobile`): **TaniSync** — `Urban farming assistant with weather-based automation, Gemini AI and a community feed.` — pills: `React Native`, `TypeScript`.
- `assets/os-p-laporpak.svg` (`laporpak.civic`): **LaporPak** — `Two-way public infrastructure reporting and audit platform for Surabaya-Sidoarjo (SDG 16).` — pills: `TypeScript`.

- [ ] **Step 2: Create the 3 OS contact dock buttons (`assets/os-c-*.svg`)**

Each 200×52 with dark-slate pill/window button style, crisp accent icon, and clear label:
- `assets/os-c-portfolio.svg`: `Portfolio` (`#38bdf8` accent)
- `assets/os-c-linkedin.svg`: `LinkedIn` (`#34d399` accent)
- `assets/os-c-instagram.svg`: `Instagram` (`#fb7185` accent)

- [ ] **Step 3: Validate all 7 SVGs**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode SvgOnly -SvgPaths assets/os-p-oriena.svg,assets/os-p-xpact.svg,assets/os-p-tanisync.svg,assets/os-p-laporpak.svg,assets/os-c-portfolio.svg,assets/os-c-linkedin.svg,assets/os-c-instagram.svg`
Expected: PASS (0 errors).

- [ ] **Step 4: Commit Project Cards & Contact Buttons**

Run: `git add assets/os-p-*.svg assets/os-c-*.svg; git commit -m "feat: add hayicanOS project cards and contact dock SVGs"`

---

### Task 5: Verify Live Stats, Assemble `README.md`, Clean Old Assets & Full Verification

**Files:**
- Modify: `README.md`
- Delete (on `main` only; preserved in `archive/volcano`): `assets/volcano.svg`, `assets/blueprint.svg`, `assets/h-*.svg`, `assets/p-*.svg`, `assets/c-*.svg`, `assets/footer.svg`

**Interfaces:**
- Consumes: All 16 `assets/os-*.svg` files from Tasks 2–4, `scripts/verify-profile.ps1` (`-Mode Full`).
- Produces: Complete `README.md` with verified live stats and zero broken assets.

- [ ] **Step 1: Probe live GitHub stats endpoints for `hayican` and apply fallback priority**

Run a PowerShell `Invoke-WebRequest` check on:
1. `https://github-readme-stats.vercel.app/api?username=hayican&show_icons=true&bg_color=0d1117&border_color=30363d&title_color=38bdf8&text_color=c9d1d9&icon_color=34d399`
2. `https://github-readme-stats.vercel.app/api/top-langs/?username=hayican&layout=compact&exclude_repo=hayican&bg_color=0d1117&border_color=30363d&title_color=38bdf8&text_color=c9d1d9`
3. Fallback candidate: `https://streak-stats.demolab.com?user=hayican&background=0D1117&border=30363D&ring=38BDF8&fire=34D399&currStreakLabel=38BDF8&sideLabels=C9D1D9&dates=8B949E`

Apply spec fallback priority:
- Keep any URL returning HTTP 200 with a valid `<svg` that does NOT contain `"Something went wrong"` or empty languages.
- Never include a broken/error widget URL in `README.md`.

- [ ] **Step 2: Write the new `README.md`**

Assemble all sections cleanly in `README.md` using `?v=os2` cache-busting on every local `assets/os-*.svg`:
1. Raw HTML comment easter egg (`<!-- ... -->`) at top of file.
2. Centered `<picture>` Hero (`os-hero-dark.svg` for dark, `os-hero-light.svg` for light, `os-hero-dark.svg` fallback `<img>`).
3. `os-h-about.svg` + concise professional bio.
4. `os-h-stack.svg` + `skillicons.dev` strip + `Expo / React Native · Vite · Tailwind CSS` line.
5. `os-h-stats.svg` + `os-monitor.svg` + verified live GitHub stats card(s) + 1-line note about teammate repos.
6. `os-h-work.svg` + 2×2 clickable `os-p-*.svg` cards (`width="420"`).
7. `os-h-contact.svg` + 3 clickable `os-c-*.svg` dock buttons (`width="200"`).
8. Interactive File Explorer drawer (`<details>`):
   - `📁 ./My_Own_Repos/` (0 items found joke + direct links to the 4 team repos)
   - `🗑️ ./Trash/ (Do Not Open)` (5-layer nested sarcastic `<details>` ending with a `Certified Snooper` terminal achievement + portfolio link)
   - `⚙️ ./system.log (neofetch)` (`neofetch`-style dev specs)
9. `os-footer.svg`.

- [ ] **Step 3: Remove old volcano assets from `main` (already safe on `archive/volcano`)**

Run: `git rm assets/volcano.svg assets/blueprint.svg assets/h-about.svg assets/h-contact.svg assets/h-stack.svg assets/h-work.svg assets/p-laporpak.svg assets/p-oriena.svg assets/p-tanisync.svg assets/p-xpact.svg assets/c-instagram.svg assets/c-linkedin.svg assets/c-portfolio.svg assets/footer.svg`
Expected: Only `assets/os-*.svg` remain in `assets/` on `main`; `archive/volcano` still has all original files.

- [ ] **Step 4: Run full automated verification**

Run: `powershell -ExecutionPolicy Bypass -File scripts/verify-profile.ps1 -Mode Full`
Expected: PASS — all 16 SVGs valid XML, safe for Camo, `prefers-reduced-motion` present, all `README.md` asset links resolve with `?v=`, `<details>`/`<summary>` balanced, `<picture>` dark/light present, `archive/volcano` verified.

- [ ] **Step 5: Commit final `README.md` and cleanup**

Run: `git add README.md; git commit -m "feat: launch hayicanOS v2.0 interactive GitHub profile README"`
Expected: Clean `git status`, all changes committed on `main`.
