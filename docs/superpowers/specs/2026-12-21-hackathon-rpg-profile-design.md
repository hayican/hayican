# Design Spec: `Hackathon RPG` Retro Pixel GitHub Profile README

**Date:** 2026-12-21
**Owner:** Fatih Abrisam Utomo (`hayican`)
**Repo:** `https://github.com/hayican/hayican`

## 1. Intent & Why
Replace `hayicanOS` (which felt too modern/terminal-like; archived safely on `archive/hayican-os`) with a **true 8-bit/16-bit Retro Pixel RPG** profile (`Hackathon RPG`) that is unmistakably retro, interactive, funny, and full of easter eggs—while remaining clean, readable, and professional for recruiters and collaborators.

## 2. Visual System (Authentic 8-bit/16-bit Pixel RPG)
- **Zero modern rounded UI:** All windows, bars, buttons, and cards use sharp stepped pixel borders (`shape-rendering="crispEdges"`), classic RPG double-frame borders (crisp white outer pixel border + deep inner border + gold pixel corner rivets), hard pixel drop-shadows (`+2px, +2px`, zero blur), and handcrafted pixel-art sprites.
- **Palette:**
  - Dungeon dialog navy: `#121026` / `#1b1738`
  - Pixel border white: `#f8fafc`, inner border: `#3b336b`
  - Gold accent: `#facc15` / `#eab308`
  - HP Crimson: `#ef4444`, MP Mana Blue: `#38bdf8`, EXP Emerald: `#22c55e`, Magic Purple: `#c084fc`
  - Light Mode (Flashbang Debuff): Parchment `#fefce8` / `#fffbeb`, amber `#f59e0b`, dark ink `#0f172a` (high WCAG AA+ contrast).

## 3. Architecture & Assets (`assets/rpg-*.svg`)
1. **Hero Battle Encounter (`<picture>`):**
   - `assets/rpg-hero-dark.svg` (900×340): Dungeon battle scene with pixel-art `hayican` coder-knight sprite (bouncing idle animation), HP/MP/Class HUD, classic bottom RPG dialogue box (`A WILD HAYICAN APPEARED!`), blinking `▼` prompt, and subtle Light Mode hint.
   - `assets/rpg-hero-light.svg` (900×340): `[DEBUFF: BLINDED!] WHO CAST FLASHBANG IN THE DUNGEON?!` with dizzy pixel sprite, `[SUNLIGHT SURVIVOR]` relic badge, and crisp dark RPG nameplate (`HAYICAN // FATIH ABRISAM UTOMO`).
2. **5 Pixel-RPG Section Banners (900×52):** `rpg-h-about.svg` (`CHARACTER SHEET`), `rpg-h-stack.svg` (`EQUIPPED GEAR`), `rpg-h-stats.svg` (`SKILL TREE & STATS`), `rpg-h-work.svg` (`QUEST LOG & LOOT`), `rpg-h-contact.svg` (`GUILD & TAVERN`).
3. **Hybrid Coding Stats:**
   - Custom `assets/rpg-stats.svg` (900×260): Chunky pixel-block EXP bars (`TS/JS LV.92`, `React/Next/Svelte LV.88`, `React Native/Expo LV.80`, `PHP/Laravel LV.74`, `Docker/DevOps LV.65`) + funny bottom row (`SLEEP: LV.00 | OWN REPO RATE: 12%`).
   - Live `github-readme-stats` Stats + Top Languages (`exclude_repo=hayican`) themed in `#121026` / `#facc15` / `#22c55e`.
4. **4 RPG Quest Cards (420×196):** `rpg-p-oriena.svg`, `rpg-p-xpact.svg`, `rpg-p-tanisync.svg`, `rpg-p-laporpak.svg` with pixel rank badges, pixel icons, descriptions, and pixel-bordered tech loot tags.
5. **3 Guild Contact Buttons (200×54):** `rpg-c-portfolio.svg`, `rpg-c-linkedin.svg`, `rpg-c-instagram.svg` with chunky 3D pixel bevels and `▸` RPG cursors.
6. **Interactive Choose-Your-Own-Adventure (`<details>`):**
   - `⚔️ [> FIGHT HAYICAN]` (3 funny branching attacks with unique RPG endings)
   - `🎒 [> INSPECT INVENTORY & PERSONAL REPOS]` (0 main quests joke + links to all 4 team repos)
   - `🤝 [> RECRUIT FOR HACKATHON]` (party join card + contact links)
   - `🚪 [> ??? HIDDEN DUNGEON DOOR]` (4-layer secret path → Secret Developer Room + `[DUNGEON EXPLORER]` badge)
   - Raw HTML comment easter egg (`[VIEW-SOURCE MAGE]`).
7. **Footer (`assets/rpg-footer.svg`, 900×48):** Classic RPG Save Point bar.
