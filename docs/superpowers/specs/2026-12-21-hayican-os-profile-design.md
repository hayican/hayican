# Design Spec: `hayicanOS` GitHub Profile README

**Date:** 2026-12-21
**Owner:** Fatih Abrisam Utomo (`hayican`)
**Repo:** `https://github.com/hayican/hayican`

---

## 1. Intent & Why

Fatih wants to replace the current volcano-themed GitHub profile README (which he doesn't like, though it should be preserved safely) with a new **interactive, funny, easter-egg-rich** GitHub profile that **remains clean and professional**.

Because Fatih is an IT student who builds web and mobile apps mostly as a collaborator in hackathon and competition teams—meaning most of his commits live in teammates' repositories—the profile needs to:
1. Immediately communicate his engineering identity, tech stack, coding activity, and featured team projects cleanly to recruiters and collaborators.
2. Reward curious visitors with clever, developer-relatable humor and interactive easter eggs that actually work inside GitHub's strict Markdown renderer.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Preserve the volcano version** safely before replacing `main` (archived in a dedicated git branch `archive/volcano`, leaving `main` clean).
- **Professional first impression:** Crisp, cohesive dark-mode-first retro-modern OS aesthetic (`hayicanOS v2.0`), scannable layout, legible typography, and clear links to projects and contacts.
- **Show tech stack & coding statistics (Hybrid):**
  - Display full tech stack icons (`TypeScript, JavaScript, PHP, HTML, CSS, React, Next.js, Svelte, Laravel, Docker` + `Expo / React Native`).
  - Display **Hybrid coding stats**: live GitHub stats & top languages widgets for `@hayican` paired with a custom **`hayicanOS System Monitor` SVG** highlighting the stacks he works with most across both personal and hackathon team repositories.
- **Genuinely interactive & packed with easter eggs** using 100% GitHub-native mechanisms (zero maintenance, no backend/Actions required):
  - Light/Dark mode `<picture>` easter egg ("3 AM Dev Desktop" vs. "MY EYES!! FLASHBANG!").
  - Interactive `<details><summary>` folders (`My_Own_Repos/`, `Trash (Do Not Open)` multi-layer sarcastic trap).
  - Hidden raw-source HTML comment easter egg for people inspecting `README.md`.

### Non-Goals
- No GitHub Actions workflows, bots, or external serverless backends (keep maintenance at zero).
- No WakaTime integration (user selected Hybrid without WakaTime).
- No heavy/slow raster GIFs or unoptimized megabyte assets.

### Anti-Goals
- **Cluttered or cringey meme spam:** Humor must feel like a sharp senior-dev easter egg, never noisy or distracting from the portfolio.
- **Broken widgets or unreadable Light Mode:** If external GitHub stats services are slow or a visitor uses Light Mode, every SVG and section must remain legible and intentional.
- **Repeating the cartoon-volcano vibe:** Avoid busy cartoon illustrations; use clean, crisp OS window chrome, monospace terminal touches, and subtle CSS-only SVG animations.

---

## 3. Technical Constraints (GitHub Profile README)

- **No JavaScript, no forms, no SVG pointer/hover interactivity:** GitHub sanitizes HTML and serves SVGs via `<img>` through Camo proxy, stripping JS and blocking `:hover` inside SVGs.
- **Allowed interactivity:**
  - `<details><summary>` (including nested trees) for click-to-reveal interactions.
  - `<picture>` with `<source media="(prefers-color-scheme: dark)">` and `<source media="(prefers-color-scheme: light)">` for theme-reactive SVGs.
  - CSS `@keyframes` animations inside standalone SVGs (must respect `@media (prefers-reduced-motion: reduce)`).
  - Standard clickable `<a href="..."><img></a>` cards.
- **Cache busting:** GitHub Camo caches SVGs aggressively; append `?v=<short-hash-or-tag>` to local `assets/*.svg` URLs in `README.md` (matching existing repo practice).
- **Width budget:** GitHub profile README container is ~896px–900px wide on desktop. Full-width banners/headers use `width="900"` (or `860`–`900`), and 2-column project cards use `width="410"`–`420` so two cards sit cleanly side-by-side.

---

## 4. Approaches Considered

1. **Rencana 1 — `hayicanOS` (Interactive Retro-Modern Dev Desktop) [SELECTED]**
   - *Idea:* Profile styled as a clean developer OS (`hayicanOS v2.0`) with animated OS hero window, Light/Dark Flashbang easter egg, crisp window-styled sections, Hybrid System Monitor + Live GitHub Stats, and clickable `<details>` easter-egg folders (`My_Own_Repos/`, `Trash`).
   - *Trade-off:* 100% static, zero maintenance, highest balance of professionalism + interactive fun.
2. **Rencana 2 — `Hackathon RPG` (Choose-Your-Own-Adventure + Boss Fight)**
   - *Idea:* RPG character sheet with branching `<details>` combat menus and optional GitHub Actions coffee counter.
   - *Trade-off:* Very playful, slightly less immediately "professional portfolio" for recruiters; optional live Actions adds workflow maintenance.
3. **Rencana 3 — `CASE #404-HAYICAN` (Classified Dossier / Redacted Files)**
   - *Idea:* Intelligence dossier where `[REDACTED]` blocks open via `<details>` and Light Mode acts as UV blacklight.
   - *Trade-off:* Distinct aesthetic, but hiding core portfolio info behind redacted folds can slow down skimming recruiters.

**Coding Stats Approach (Hybrid — Selected):**
- Combine **live GitHub stats cards** (`github-readme-stats` for `@hayican` Stats + Top Languages, themed to match `hayicanOS`) with a **custom `hayicanOS System Monitor` SVG** showing Fatih's primary working stacks across all projects (including teammates' repos). This solves the GitHub limitation where teammate-owned repos don't show up in `@hayican`'s own language stats.

---

## 5. Architecture & Content Design

### 5.1 Archiving Strategy (Our Call)
- Before modifying `main`, create branch `archive/volcano` pointing to the current `HEAD` (preserving the volcano README and all volcano assets intact).
- On `main`, replace the volcano assets in `assets/` with the new `hayicanOS` assets (`assets/os-*.svg`), keeping the repository tidy. *(Note: `assets/blueprint.svg` is also preserved in git history / `archive/volcano`.)*

### 5.2 Visual System (`hayicanOS v2.0`)
- **Aesthetic:** Clean, modern-retro developer OS (inspired by sleek macOS/Linux tiling terminals + subtle CRT/grid polish — *not* messy Windows 95 clutter).
- **Palette:**
  - Window surface: Deep slate/obsidian (`#0d1117` / `#161b22`) with subtle border (`#30363d`) so it integrates seamlessly into GitHub Dark Mode and pops cleanly as a framed window in Light Mode.
  - Window traffic-light dots: `#ff5f56`, `#ffbd2e`, `#27c93f`.
  - Primary accent: Electric cyan (`#38bdf8`) & terminal emerald (`#34d399`).
  - Secondary warning/accent (for witty notifications / easter eggs): Amber (`#fbbf24`) & coral (`#fb7185`).
  - Typography: Clean monospace (`'JetBrains Mono','SFMono-Regular',Consolas,'Courier New',monospace`) for OS chrome/headers/metrics, and crisp sans-serif (`'Segoe UI',Helvetica,Arial,sans-serif`) for project descriptions.

### 5.3 Page Layout & Component Breakdown (`README.md`)

1. **Hero Banner (`<picture>` Light/Dark Mode Easter Egg)**
   - **Dark Mode (`assets/os-hero-dark.svg`, 900×320):**
     - `hayicanOS v2.0` desktop window with top menu bar (`● ● ●  hayicanOS v2.0 — ~/fatih-abrisam-utomo`, live-looking blinking cursor, `03:14 AM` clock, `☕ 94%`).
     - Left/center: Clean terminal greeting (`whoami` → `Fatih Abrisam Utomo (hayican)`, role: `IT Student · Web & Mobile Developer · Hackathon Collaborator`).
     - Right side: Subtle animated toast notification sliding/blinking in (`[INFO] git push --force: blocked by common sense`, `[STATUS] Building with teams & shipping fast`).
     - Small subtle hint in the bottom status bar: `Hint: try switching GitHub to Light Mode (at your own risk)`.
   - **Light Mode (`assets/os-hero-light.svg`, 900×320):**
     - **FLASHBANG Easter Egg!** High-contrast bright alert window styled like an OS critical dialog: `⚠️ FLASHBANG DETECTED — MY EYES!!` with a funny developer reaction (`"You actually switched to Light Mode. Respect. Here's your secret badge: [SOLAR SURVIVOR]"`), while still cleanly displaying Fatih's name (`hayican // Fatih Abrisam Utomo`) so Light Mode recruiters still know whose profile they are viewing!

2. **Section 1: `about.md` (`assets/os-h-about.svg`, 900×48)**
   - Crisp window-tab section header (`~/about.md`).
   - Concise, professional bio (preserved & polished from current README):
     - *"I'm an IT student who builds web and mobile apps, mostly with teams for competitions and hackathons. I usually join as a collaborator, so most of my work lives in my teammates' repositories."*

3. **Section 2: `tech-stack` (`assets/os-h-stack.svg`, 900×48)**
   - Crisp window-tab section header (`~/tech-stack`).
   - Existing `skillicons.dev` strip (`ts,js,php,html,css,react,nextjs,svelte,laravel,docker&theme=dark`) plus clean badges/note for `Expo / React Native` (and Vite / Tailwind).

4. **Section 3: `system-monitor` — Coding Stats & Most-Used Stack (`assets/os-h-stats.svg`, 900×48)**
   - **Part A — Custom `hayicanOS System Monitor` (`assets/os-monitor.svg`, 900×240):**
     - Styled like a sleek `htop` / Activity Monitor OS window (`hayicanOS System Monitor — Primary Stack Load`).
     - Shows horizontal animated progress bars for the stacks Fatih works with most across personal + hackathon team projects:
       - `TypeScript / JavaScript` (Web & Mobile core)
       - `React / Next.js / Svelte` (Frontend web)
       - `React Native / Expo` (Mobile apps)
       - `PHP / Laravel` (Backend & full-stack)
       - `Docker / DevOps` (Containerization & deployment)
     - Includes a witty bottom process line in the `htop` table (subtle humor, stays professional): e.g. `PID 404 | sleep.service | 0.0% CPU | status: deferred until after demo`.
   - **Part B — Live GitHub Stats (`github-readme-stats`):**
     - Two side-by-side live cards for `username=hayican` (GitHub Stats card + Top Languages card with `exclude_repo=hayican` so the profile repo's own SVGs/Markdown don't skew language percentages, compact layout, matching dark slate/cyan palette `bg_color=0d1117&border_color=30363d&title_color=38bdf8&text_color=c9d1d9&icon_color=34d399`), with a brief one-line footnote explaining that team hackathon commits live in collaborator repos.
     - **Fallback Priority (Our Call — resolves live-widget vs. no-broken-widget tension):** During implementation, verify each external live widget URL returns a valid non-error SVG for `hayican`:
       1. Primary: Live GitHub Stats + Top Languages (`exclude_repo=hayican`) on a working public `github-readme-stats` instance.
       2. If Top Languages is empty (because repos live on teammates' accounts) or returns an error SVG: drop Top Languages and pair the working Stats card with `github-readme-streak-stats` (or keep Stats card solo beside `assets/os-monitor.svg`).
       3. Never ship a broken/rate-limited error image — if all public `github-readme-stats` mirrors fail, substitute a working zero-setup live stats provider (e.g., `github-readme-streak-stats` / `github-profile-summary-cards`) or rely cleanly on `assets/os-monitor.svg` until a live mirror is healthy.

5. **Section 4: `projects/` (`assets/os-h-work.svg`, 900×48)**
   - 2×2 grid of OS-window-styled clickable project cards (`420×190` each, rendered at `width="420"`):
     - **`assets/os-p-oriena.svg`** → `https://github.com/AryaKhaslana/ISCI-OrienaWeb` — *OrienaWeb*: E-commerce frontend for an artisan bakery, with a hamper builder and taste matcher. (`React`, `Vite`, `Tailwind`, `Framer Motion`)
     - **`assets/os-p-xpact.svg`** → `https://github.com/AryaKhaslana/FICTPACTCUP-Fsociety` — *XPact*: Gamified quest platform connecting vocational students with local SMEs. (`JavaScript`)
     - **`assets/os-p-tanisync.svg`** → `https://github.com/AryaKhaslana/mage12-mobile` — *TaniSync*: Urban farming assistant with weather-based automation, Gemini AI and a community feed. (`React Native`, `TypeScript`)
     - **`assets/os-p-laporpak.svg`** → `https://github.com/Rejaacoding/laporpak-techcomfest2027` — *LaporPak*: Two-way public infrastructure reporting and audit platform for Surabaya-Sidoarjo (SDG 16). (`TypeScript`)

6. **Section 5: `contact/` (`assets/os-h-contact.svg`, 900×48)**
   - 3 clean OS dock/button SVGs (`200×52` each):
     - **`assets/os-c-portfolio.svg`** → `https://f4tihh-portfolio.vercel.app`
     - **`assets/os-c-linkedin.svg`** → `https://www.linkedin.com/in/fatih-abrisam-utomo-982ab3411`
     - **`assets/os-c-instagram.svg`** → `https://www.instagram.com/fatihabrisamm/`

7. **Section 6: Interactive File Explorer & Easter Eggs (`<details><summary>`)**
   - Placed neatly below the main professional sections (like a bottom OS drawer/dock) so recruiters get a clean portfolio first, while explorers have a playground:
   - **`📁 ./My_Own_Repos/`** — Clicking reveals: `0 items found here. (Plot twist: I'm usually the hackathon collaborator — check ./projects above to see the actual repos living on my teammates' accounts!)` with direct quick links to all 4 team repos.
   - **`🗑️ ./Trash/ (Do Not Open)`** — A 4-to-5-layer nested `<details>` sarcastic trap (`"Are you sure?"` → `"Seriously, there's nothing in here"` → `"Okay fine, you're persistent..."` → reveals a funny **"Certified Snooper"** ASCII/terminal achievement badge + a secret note & link to Fatih's portfolio).
   - **`⚙️ ./system.log (nerd stats)`** — Optional quick `<details>` showing `neofetch`-style developer specs (OS: `hayicanOS`, Focus: `Web & Mobile`, Fuel: `Coffee`, Bugs: `Features in disguise`).
   - **Raw-source HTML Comment Easter Egg (`<!-- ... -->`)**: A witty ASCII greeting at the top/bottom of `README.md` for anyone viewing raw source or inspecting the repo.

8. **Footer (`assets/os-footer.svg`, 900×44)**
   - Minimal OS taskbar/status bar footer (`hayicanOS v2.0 · Ready · UTF-8 · LF · Built with zero JS`).

---

## 6. What's Left to the Builder

- Exact SVG path geometry, animation timings, and subtle decorative details (window icons, blinking cursor cadence, progress bar fill animations) within the palette and dimensions above.
- Exact percentage/load bar distribution in `assets/os-monitor.svg` (should honestly reflect Fatih's listed stack: highest weight on TypeScript/JavaScript & React/Next.js, followed by React Native/Expo, PHP/Laravel, and Docker).
- Exact copywriting polish for the nested `Trash` easter egg and raw HTML comment (keep it witty, concise, and professional-safe).
- Choosing a reliable mirror/URL parameters for `github-readme-stats` and verifying all SVGs render cleanly without syntax errors.
