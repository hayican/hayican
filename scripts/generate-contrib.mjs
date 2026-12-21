#!/usr/bin/env node
/**
 * Fetches live GitHub contribution calendar for @hayican via GitHub GraphQL API
 * and regenerates:
 *   - assets/rpg-h-contrib.svg
 *   - assets/rpg-contrib.svg (Minecraft #C6C6C6 Iron GUI + TNT Explosion + 1s Auto-Respawn)
 *   - Cache-bust query params in README.md for both SVGs
 *
 * Zero external dependencies (requires Node 18+ with built-in fetch).
 */

import fs from 'node:fs';
import path from 'node:path';

const USERNAME = process.env.GITHUB_USERNAME || 'hayican';
const TOKEN = process.env.GITHUB_TOKEN || '';
const DRY_RUN = process.argv.includes('--dry-run');

const LEVEL_COLORS = {
  NONE: '#181818',
  FIRST_QUARTILE: '#14532d',
  SECOND_QUARTILE: '#15803d',
  THIRD_QUARTILE: '#22c55e',
  FOURTH_QUARTILE: '#4ade80',
};

async function fetchContributions() {
  if (DRY_RUN) {
    const weeks = [];
    for (let w = 0; w < 36; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const h = (w * 37 + d * 17 + w * d * 7 + 13) % 100;
        let level = 'NONE';
        if (w >= 30) level = h > 12 ? 'FOURTH_QUARTILE' : 'THIRD_QUARTILE';
        else if (w >= 20) level = h > 65 ? 'FOURTH_QUARTILE' : h > 35 ? 'SECOND_QUARTILE' : 'NONE';
        else level = h > 70 ? 'SECOND_QUARTILE' : h > 45 ? 'FIRST_QUARTILE' : 'NONE';
        days.push({ contributionCount: level === 'NONE' ? 0 : 3, contributionLevel: level });
      }
      weeks.push({ contributionDays: days });
    }
    return { totalContributions: 702, weeks };
  }

  if (!TOKEN) {
    throw new Error('GITHUB_TOKEN is required to query GitHub GraphQL API.');
  }

  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                contributionLevel
                date
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'hayican-profile-contrib-sync',
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }

  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal || !Array.isArray(cal.weeks)) {
    throw new Error('Unexpected GraphQL response structure.');
  }
  return cal;
}

function buildHeaderSvg(total) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 52" width="900" height="52" role="img" aria-label="Section: Contribution Log">
  <style>.px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 1px; }</style>
  <g shape-rendering="crispEdges">
    <!-- Authentic Minecraft #C6C6C6 3D-Beveled Iron Plate -->
    <rect x="4" y="0" width="892" height="52" fill="#000000"/>
    <rect x="0" y="4" width="900" height="44" fill="#000000"/>
    <rect x="4" y="4" width="892" height="44" fill="#c6c6c6"/>
    <rect x="4" y="4" width="888" height="4" fill="#ffffff"/>
    <rect x="4" y="4" width="4" height="40" fill="#ffffff"/>
    <rect x="8" y="44" width="888" height="4" fill="#555555"/>
    <rect x="892" y="8" width="4" height="40" fill="#555555"/>
    <rect x="8" y="8" width="884" height="36" fill="#373737"/>
    <rect x="10" y="42" width="882" height="2" fill="#ffffff"/>
    <rect x="890" y="10" width="2" height="34" fill="#ffffff"/>
    <rect x="10" y="10" width="880" height="32" fill="#2b2b2b"/>
    <!-- Pixel Minecraft TNT Icon -->
    <rect x="24" y="14" width="24" height="24" fill="#dc2626"/>
    <rect x="24" y="14" width="8" height="6" fill="#b91c1c"/>
    <rect x="40" y="32" width="8" height="6" fill="#b91c1c"/>
    <rect x="24" y="21" width="24" height="10" fill="#f8fafc"/>
    <rect x="27" y="24" width="4" height="4" fill="#18181b"/>
    <rect x="34" y="24" width="4" height="4" fill="#18181b"/>
    <rect x="41" y="24" width="4" height="4" fill="#18181b"/>
  </g>
  <text x="62" y="33" class="px" font-size="17" font-weight="700" fill="#111114">CONTRIBUTION LOG</text>
  <text x="60" y="31" class="px" font-size="17" font-weight="700" fill="#22c55e">CONTRIBUTION LOG</text>
  <text x="874" y="31" text-anchor="end" class="px" font-size="12.5" font-weight="700" fill="#facc15">[${total} BLOCKS]</text>
</svg>
`;
}

function buildContribSvg(total, allWeeks) {
  const weeks = allWeeks.slice(-36);
  const cols = 36;
  const rows = 7;
  const cellW = 18;
  const cellH = 14;
  const gapX = 4;
  const gapY = 4;
  const startX = 56;
  const startY = 66;

  const baseSlots = [];
  const activeCells = [];

  for (let c = 0; c < cols; c++) {
    const week = weeks[c] || { contributionDays: [] };
    for (let r = 0; r < rows; r++) {
      const x = startX + c * (cellW + gapX);
      const y = startY + r * (cellH + gapY);
      baseSlots.push(`      <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="#181818"/>`);

      const day = week.contributionDays[r];
      const level = day?.contributionLevel || 'NONE';
      if (level !== 'NONE') {
        const fill = LEVEL_COLORS[level] || '#22c55e';
        const dist = Math.abs(c - 17.5) + Math.abs(r - 3);
        const cls = dist < 7 ? 'g1' : dist < 13 ? 'g2' : 'g3';
        activeCells.push(`      <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${fill}" class="${cls}"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 236" width="900" height="236" role="img" aria-label="Minecraft Contribution Grid: ${total} live contributions with TNT explosion and 1 second auto-respawn">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 0.8px; }
    .px-tight { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; }

    /* 9s total cycle:
       0-36%  : Contributions intact
       36-54% : TNT drops and primes (white/red flash)
       54-61% : BOOM! Explosion cloud expands
       61-72% : WIPED OUT (~1.0s empty grid!)
       72-76% : Respawn flash! All blocks return
       76-100%: Restored and stable */

    .g1 { animation: wipe1 9s linear infinite; }
    .g2 { animation: wipe2 9s linear infinite; }
    .g3 { animation: wipe3 9s linear infinite; }
    .tnt-wrap { animation: tntDrop 9s steps(1) infinite; opacity: 0; }
    .tnt-flash { animation: tntBlink 0.24s steps(1) infinite; }
    .boom { animation: boomAnim 9s ease-out infinite; opacity: 0; transform-box: fill-box; transform-origin: center; }
    .respawn-flash { animation: respawnAnim 9s ease-out infinite; opacity: 0; }

    .st-normal { animation: stNormal 9s steps(1) infinite; }
    .st-prime  { animation: stPrime  9s steps(1) infinite; opacity: 0; }
    .st-boom   { animation: stBoom   9s steps(1) infinite; opacity: 0; }
    .st-saved  { animation: stSaved  9s steps(1) infinite; opacity: 0; }

    @keyframes wipe1 {
      0%, 56% { opacity: 1; }
      57%, 72% { opacity: 0; }
      74%, 100% { opacity: 1; }
    }
    @keyframes wipe2 {
      0%, 58% { opacity: 1; }
      59%, 73% { opacity: 0; }
      75%, 100% { opacity: 1; }
    }
    @keyframes wipe3 {
      0%, 60% { opacity: 1; }
      61%, 74% { opacity: 0; }
      76%, 100% { opacity: 1; }
    }
    @keyframes tntDrop {
      0%, 35% { opacity: 0; }
      36%, 55% { opacity: 1; }
      56%, 100% { opacity: 0; }
    }
    @keyframes tntBlink {
      0%, 49% { opacity: 0; }
      50%, 100% { opacity: 0.92; }
    }
    @keyframes boomAnim {
      0%, 54% { opacity: 0; transform: scale(0.3); }
      56% { opacity: 1; transform: scale(1.05); }
      61% { opacity: 0.85; transform: scale(1.45); }
      65%, 100% { opacity: 0; transform: scale(1.65); }
    }
    @keyframes respawnAnim {
      0%, 71% { opacity: 0; }
      73% { opacity: 0.32; }
      78%, 100% { opacity: 0; }
    }

    @keyframes stNormal { 0%, 35% { opacity: 1; } 36%, 100% { opacity: 0; } }
    @keyframes stPrime  { 0%, 35% { opacity: 0; } 36%, 55% { opacity: 1; } 56%, 100% { opacity: 0; } }
    @keyframes stBoom   { 0%, 55% { opacity: 0; } 56%, 73% { opacity: 1; } 74%, 100% { opacity: 0; } }
    @keyframes stSaved  { 0%, 73% { opacity: 0; } 74%, 100% { opacity: 1; } }

    @media (prefers-reduced-motion: reduce) {
      .g1, .g2, .g3, .tnt-wrap, .tnt-flash, .boom, .respawn-flash, .st-normal, .st-prime, .st-boom, .st-saved {
        animation: none !important;
      }
      .g1, .g2, .g3, .st-normal { opacity: 1 !important; }
      .tnt-wrap, .boom, .respawn-flash, .st-prime, .st-boom, .st-saved { opacity: 0 !important; }
    }
  </style>

  <g shape-rendering="crispEdges">
    <!-- Authentic Minecraft #C6C6C6 3D-Beveled Iron Plate -->
    <rect x="4" y="0" width="892" height="236" fill="#000000"/>
    <rect x="0" y="4" width="900" height="228" fill="#000000"/>
    <rect x="4" y="4" width="892" height="228" fill="#c6c6c6"/>
    <rect x="4" y="4" width="888" height="4" fill="#ffffff"/>
    <rect x="4" y="4" width="4" height="220" fill="#ffffff"/>
    <rect x="8" y="228" width="888" height="4" fill="#555555"/>
    <rect x="892" y="8" width="4" height="220" fill="#555555"/>
    <rect x="12" y="12" width="876" height="212" fill="#373737"/>
    <rect x="14" y="222" width="874" height="2" fill="#ffffff"/>
    <rect x="886" y="14" width="2" height="210" fill="#ffffff"/>
    <rect x="14" y="14" width="872" height="208" fill="#2b2b2b"/>

    <!-- Top status bar inside screen -->
    <rect x="20" y="18" width="860" height="28" fill="#3b3b3b"/>
    <rect x="20" y="46" width="860" height="2" fill="#6b6b6b"/>

    <!-- Legend swatches (top right) -->
    <rect x="752" y="27" width="10" height="10" fill="#181818"/>
    <rect x="766" y="27" width="10" height="10" fill="#14532d"/>
    <rect x="780" y="27" width="10" height="10" fill="#15803d"/>
    <rect x="794" y="27" width="10" height="10" fill="#22c55e"/>
    <rect x="808" y="27" width="10" height="10" fill="#4ade80"/>

    <!-- Recessed Grid Container -->
    <rect x="48" y="58" width="804" height="138" fill="#1f1f1f"/>
    <rect x="48" y="58" width="804" height="2" fill="#111111"/>
    <rect x="48" y="194" width="804" height="2" fill="#4a4a4a"/>

    <!-- Empty Base Slots -->
${baseSlots.join('\n')}

    <!-- Active Green Contribution Blocks (Live GitHub Data) -->
${activeCells.join('\n')}

    <!-- Emerald Respawn Flash Overlay -->
    <rect x="48" y="58" width="804" height="138" fill="#4ade80" class="respawn-flash"/>

    <!-- Primed Minecraft TNT Block -->
    <g class="tnt-wrap" transform="translate(422, 99)">
      <rect x="24" y="-12" width="8" height="12" fill="#78350f"/>
      <rect x="22" y="-18" width="12" height="8" fill="#facc15"/>
      <rect x="25" y="-16" width="6" height="4" fill="#ffffff"/>
      <rect x="0" y="0" width="56" height="56" fill="#000000"/>
      <rect x="4" y="4" width="48" height="48" fill="#dc2626"/>
      <rect x="4" y="4" width="14" height="12" fill="#b91c1c"/>
      <rect x="36" y="4" width="16" height="12" fill="#ef4444"/>
      <rect x="16" y="40" width="16" height="12" fill="#b91c1c"/>
      <rect x="4" y="18" width="48" height="20" fill="#f8fafc"/>
      <rect x="8" y="22" width="10" height="3" fill="#111114"/>
      <rect x="12" y="25" width="3" height="9" fill="#111114"/>
      <rect x="22" y="22" width="3" height="12" fill="#111114"/>
      <rect x="25" y="25" width="3" height="4" fill="#111114"/>
      <rect x="28" y="29" width="3" height="5" fill="#111114"/>
      <rect x="31" y="22" width="3" height="12" fill="#111114"/>
      <rect x="38" y="22" width="10" height="3" fill="#111114"/>
      <rect x="42" y="25" width="3" height="9" fill="#111114"/>
      <rect x="4" y="4" width="48" height="48" fill="#ffffff" class="tnt-flash"/>
    </g>

    <!-- Pixel Explosion Cloud (BOOM!) -->
    <g class="boom">
      <rect x="330" y="68" width="240" height="118" fill="#71717a"/>
      <rect x="360" y="58" width="180" height="138" fill="#a1a1aa"/>
      <rect x="366" y="76" width="168" height="102" fill="#f97316"/>
      <rect x="394" y="66" width="112" height="122" fill="#fb923c"/>
      <rect x="396" y="88" width="108" height="78" fill="#facc15"/>
      <rect x="420" y="102" width="60" height="50" fill="#ffffff"/>
      <rect x="288" y="78" width="14" height="14" fill="#f97316"/>
      <rect x="598" y="84" width="14" height="14" fill="#facc15"/>
      <rect x="304" y="164" width="12" height="12" fill="#a1a1aa"/>
      <rect x="584" y="160" width="12" height="12" fill="#f97316"/>
    </g>

    <!-- Bottom footer strip inside screen -->
    <rect x="20" y="200" width="860" height="20" fill="#1f1f1f"/>
  </g>

  <!-- Dynamic status messages synced with TNT loop -->
  <text x="32" y="36" class="px st-normal" font-size="12" font-weight="700" fill="#facc15">OVERWORLD CONTRIBUTION GRID — ${total} BLOCKS BUILT</text>
  <text x="32" y="36" class="px st-prime"  font-size="12" font-weight="700" fill="#ef4444">! WARNING: TNT PRIMED ON CONTRIBUTION GRID !</text>
  <text x="32" y="36" class="px st-boom"   font-size="12" font-weight="700" fill="#f97316">BOOM! CONTRIBUTIONS CLEARED... RESPAWNING IN 1s</text>
  <text x="32" y="36" class="px st-saved"  font-size="12" font-weight="700" fill="#22c55e">CHUNK RESTORED! ALL ${total} BLOCKS RECOVERED</text>

  <text x="744" y="36" text-anchor="end" class="px-tight" font-size="10.5" fill="#cbd5e1">Less</text>
  <text x="826" y="36" class="px-tight" font-size="10.5" fill="#cbd5e1">More</text>

  <text x="32" y="214" class="px-tight" font-size="10.5" fill="#94a3b8">LIVE SYNC: ${total} CONTRIBUTIONS (LAST YEAR)</text>
  <text x="868" y="214" text-anchor="end" class="px-tight" font-size="10.5" fill="#4ade80">AUTO-RESPAWN SHIELD: ACTIVE (1.0s)</text>
</svg>
`;
}

async function main() {
  const cal = await fetchContributions();
  const total = cal.totalContributions;

  const headerSvg = buildHeaderSvg(total);
  const contribSvg = buildContribSvg(total, cal.weeks);

  const root = process.cwd();
  const headerPath = path.join(root, 'assets', 'rpg-h-contrib.svg');
  const contribPath = path.join(root, 'assets', 'rpg-contrib.svg');
  const readmePath = path.join(root, 'README.md');

  const prevHeader = fs.existsSync(headerPath) ? fs.readFileSync(headerPath, 'utf8') : '';
  const prevContrib = fs.existsSync(contribPath) ? fs.readFileSync(contribPath, 'utf8') : '';

  if (prevHeader === headerSvg && prevContrib === contribSvg) {
    console.log(`No contribution changes detected (${total} contributions).`);
    return;
  }

  fs.writeFileSync(headerPath, headerSvg, 'utf8');
  fs.writeFileSync(contribPath, contribSvg, 'utf8');

  // Bump cache-bust token in README.md so GitHub Camo refreshes immediately
  if (!DRY_RUN && fs.existsSync(readmePath)) {
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
    let readme = fs.readFileSync(readmePath, 'utf8');
    readme = readme.replace(/assets\/rpg-h-contrib\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-h-contrib.svg?v=${stamp}`);
    readme = readme.replace(/assets\/rpg-contrib\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-contrib.svg?v=${stamp}`);
    fs.writeFileSync(readmePath, readme, 'utf8');
  }

  console.log(`Updated live contribution SVGs for @${USERNAME}: ${total} contributions (${cal.weeks.slice(-36).length} weeks).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
