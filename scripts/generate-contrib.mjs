#!/usr/bin/env node
/**
 * Fetches live GitHub contribution calendar for @hayican via GitHub GraphQL API
 * and regenerates:
 *   - assets/rpg-h-contrib.svg (Minecraft #C6C6C6 Iron GUI + Diamond Pickaxe icon)
 *   - assets/rpg-contrib.svg   (Live Contribution Grid mined block-by-block by a
 *                               Minecraft Diamond Pickaxe, then respawns 1s later)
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
    return { totalContributions: 340, weeks };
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
    <!-- Pixel Minecraft Diamond Pickaxe Icon -->
    <rect x="28" y="14" width="14" height="4" fill="#38bdf8"/>
    <rect x="38" y="18" width="6" height="10" fill="#38bdf8"/>
    <rect x="34" y="14" width="4" height="4" fill="#e0f2fe"/>
    <rect x="34" y="18" width="4" height="4" fill="#0284c7"/>
    <rect x="30" y="22" width="4" height="4" fill="#92400e"/>
    <rect x="26" y="26" width="4" height="4" fill="#92400e"/>
    <rect x="22" y="30" width="4" height="4" fill="#78350f"/>
    <rect x="18" y="34" width="4" height="4" fill="#78350f"/>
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
  const activeBlocks = [];

  // Collect base slots + active blocks in smooth snake-column order (down even cols, up odd cols)
  for (let c = 0; c < cols; c++) {
    const week = weeks[c] || { contributionDays: [] };
    for (let r = 0; r < rows; r++) {
      const x = startX + c * (cellW + gapX);
      const y = startY + r * (cellH + gapY);
      baseSlots.push(`      <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="#181818"/>`);
    }

    const rowOrder = c % 2 === 0 ? [0, 1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1, 0];
    for (const r of rowOrder) {
      const day = week.contributionDays[r];
      const level = day?.contributionLevel || 'NONE';
      if (level !== 'NONE') {
        const x = startX + c * (cellW + gapX);
        const y = startY + r * (cellH + gapY);
        const fill = LEVEL_COLORS[level] || '#22c55e';
        activeBlocks.push({ x, y, fill });
      }
    }
  }

  // Animation timeline (12s total cycle):
  //   0%  - 10% : Intact grid (1.2s)
  //  10%  - 76% : Diamond Pickaxe mines every active block one by one (7.9s)
  //  76%  - 85% : All blocks mined / empty grid (~1.08s, ~1 second!)
  //  85%  - 89% : Emerald respawn flash -> all blocks pop back
  //  89%  - 100%: Restored & stable (1.3s)
  const durationSec = 12;
  const mineStart = 10;
  const mineEnd = 76;
  const respawnAt = 85.5;
  const count = activeBlocks.length;

  const blockCss = [];
  const blockRects = [];
  const pickaxeStops = [];

  if (count > 0) {
    const first = activeBlocks[0];
    const last = activeBlocks[count - 1];

    pickaxeStops.push(`      0%, ${(mineStart - 1).toFixed(2)}% { transform: translate(${first.x}px, ${first.y - 12}px); opacity: 0; }`);
    pickaxeStops.push(`      ${mineStart.toFixed(2)}% { transform: translate(${first.x}px, ${first.y - 12}px); opacity: 1; }`);

    // Sample up to 60 smooth waypoints for the pickaxe path so CSS stays compact & buttery
    const stepStride = Math.max(1, Math.ceil(count / 60));

    for (let i = 0; i < count; i++) {
      const b = activeBlocks[i];
      const pct = mineStart + ((i + 0.5) / count) * (mineEnd - mineStart);
      const before = Math.max(mineStart, pct - 0.15).toFixed(2);
      const hit = pct.toFixed(2);

      blockCss.push(
        `    .b${i} { animation: m${i} ${durationSec}s linear infinite; }\n` +
        `    @keyframes m${i} { 0%, ${before}% { opacity: 1; } ${hit}%, ${respawnAt}% { opacity: 0; } ${(respawnAt + 1.5).toFixed(1)}%, 100% { opacity: 1; } }`
      );
      blockRects.push(`      <rect x="${b.x}" y="${b.y}" width="${cellW}" height="${cellH}" fill="${b.fill}" class="b${i}"/>`);

      if (i % stepStride === 0 || i === count - 1) {
        pickaxeStops.push(`      ${pct.toFixed(2)}% { transform: translate(${b.x}px, ${b.y - 12}px); opacity: 1; }`);
      }
    }

    pickaxeStops.push(`      ${(mineEnd + 1).toFixed(2)}%, 100% { transform: translate(${last.x}px, ${last.y - 12}px); opacity: 0; }`);
  } else {
    pickaxeStops.push(`      0%, 100% { transform: translate(420px, 110px); opacity: 0; }`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 236" width="900" height="236" role="img" aria-label="Minecraft Contribution Grid: ${total} live contributions mined by a Diamond Pickaxe and restored 1 second later">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 0.8px; }
    .px-tight { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; }

    .pickaxe-pos { animation: pickaxePath ${durationSec}s linear infinite; opacity: 0; }
    .pickaxe-swing { transform-box: fill-box; transform-origin: 4px 26px; animation: swing 0.28s steps(2) infinite; }
    .respawn-flash { animation: respawnAnim ${durationSec}s ease-out infinite; opacity: 0; }

    .st-normal { animation: stNormal ${durationSec}s steps(1) infinite; }
    .st-mining { animation: stMining ${durationSec}s steps(1) infinite; opacity: 0; }
    .st-empty  { animation: stEmpty  ${durationSec}s steps(1) infinite; opacity: 0; }
    .st-saved  { animation: stSaved  ${durationSec}s steps(1) infinite; opacity: 0; }

    @keyframes pickaxePath {
${pickaxeStops.join('\n')}
    }
    @keyframes swing {
      0%   { transform: rotate(-18deg); }
      100% { transform: rotate(22deg); }
    }
    @keyframes respawnAnim {
      0%, 84% { opacity: 0; }
      86% { opacity: 0.35; }
      91%, 100% { opacity: 0; }
    }

    @keyframes stNormal { 0%, 9.9%  { opacity: 1; } 10%, 100% { opacity: 0; } }
    @keyframes stMining { 0%, 9.9%  { opacity: 0; } 10%, 75.9% { opacity: 1; } 76%, 100% { opacity: 0; } }
    @keyframes stEmpty  { 0%, 75.9% { opacity: 0; } 76%, 85.4% { opacity: 1; } 85.5%, 100% { opacity: 0; } }
    @keyframes stSaved  { 0%, 85.4% { opacity: 0; } 85.5%, 100% { opacity: 1; } }

${blockCss.join('\n')}

    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
      .pickaxe-pos, .respawn-flash, .st-mining, .st-empty, .st-saved { opacity: 0 !important; }
      .st-normal { opacity: 1 !important; }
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
${blockRects.join('\n')}

    <!-- Emerald Respawn Flash Overlay -->
    <rect x="48" y="58" width="804" height="138" fill="#4ade80" class="respawn-flash"/>

    <!-- Animated Minecraft Diamond Pickaxe Sprite -->
    <g class="pickaxe-pos">
      <g class="pickaxe-swing">
        <!-- Diamond Head -->
        <rect x="8" y="0" width="16" height="4" fill="#38bdf8"/>
        <rect x="12" y="0" width="8" height="4" fill="#e0f2fe"/>
        <rect x="20" y="4" width="8" height="4" fill="#38bdf8"/>
        <rect x="24" y="8" width="4" height="10" fill="#38bdf8"/>
        <rect x="20" y="8" width="4" height="4" fill="#0284c7"/>
        <!-- Wood Handle -->
        <rect x="16" y="8" width="4" height="4" fill="#92400e"/>
        <rect x="12" y="12" width="4" height="4" fill="#92400e"/>
        <rect x="8" y="16" width="4" height="4" fill="#78350f"/>
        <rect x="4" y="20" width="4" height="4" fill="#78350f"/>
        <rect x="0" y="24" width="4" height="4" fill="#5c2808"/>
      </g>
    </g>

    <!-- Bottom footer strip inside screen -->
    <rect x="20" y="200" width="860" height="20" fill="#1f1f1f"/>
  </g>

  <!-- Dynamic status messages synced with Diamond Pickaxe mining loop -->
  <text x="32" y="36" class="px st-normal" font-size="12" font-weight="700" fill="#facc15">OVERWORLD CONTRIBUTION GRID — ${total} PUBLIC BLOCKS</text>
  <text x="32" y="36" class="px st-mining" font-size="12" font-weight="700" fill="#38bdf8">DIAMOND PICKAXE MINING CONTRIBUTIONS...</text>
  <text x="32" y="36" class="px st-empty"  font-size="12" font-weight="700" fill="#f97316">ALL BLOCKS MINED! RESPAWNING IN 1s...</text>
  <text x="32" y="36" class="px st-saved"  font-size="12" font-weight="700" fill="#22c55e">CHUNK RESTORED! ALL ${total} BLOCKS RECOVERED</text>

  <text x="744" y="36" text-anchor="end" class="px-tight" font-size="10.5" fill="#cbd5e1">Less</text>
  <text x="826" y="36" class="px-tight" font-size="10.5" fill="#cbd5e1">More</text>

  <text x="32" y="214" class="px-tight" font-size="10.5" fill="#94a3b8">LIVE SYNC: ${total} PUBLIC CONTRIBUTIONS (LAST YEAR)</text>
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

  console.log(`Updated live Diamond Pickaxe contribution SVGs for @${USERNAME}: ${total} contributions (${cal.weeks.slice(-36).length} weeks).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
