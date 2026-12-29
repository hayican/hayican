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
    return {
      cal: { totalContributions: 340, weeks },
      stats: { commits: 340, prs: 24, issues: 8, contributedTo: 12, publicRepos: 18 },
      langs: [
        { name: 'TypeScript', color: '#3178c6', pct: 38.4 },
        { name: 'JavaScript', color: '#f1e05a', pct: 29.1 },
        { name: 'PHP', color: '#4F5D95', pct: 14.2 },
        { name: 'CSS', color: '#563d7c', pct: 9.8 },
        { name: 'HTML', color: '#e34c26', pct: 5.5 },
        { name: 'Blade', color: '#f7523f', pct: 3.0 },
      ],
    };
  }

  if (!TOKEN) {
    throw new Error('GITHUB_TOKEN is required to query GitHub GraphQL API.');
  }

  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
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
        pullRequests(first: 1) {
          totalCount
        }
        issues(first: 1) {
          totalCount
        }
        repositoriesContributedTo(first: 1, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) {
          totalCount
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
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

  const user = json?.data?.user;
  const cal = user?.contributionsCollection?.contributionCalendar;
  if (!cal || !Array.isArray(cal.weeks)) {
    throw new Error('Unexpected GraphQL response structure.');
  }

  const commits =
    (user.contributionsCollection.totalCommitContributions || 0) +
    (user.contributionsCollection.restrictedContributionsCount || 0);
  const stats = {
    commits: Math.max(commits, cal.totalContributions || 0),
    prs: user.pullRequests?.totalCount || 0,
    issues: user.issues?.totalCount || 0,
    contributedTo: user.repositoriesContributedTo?.totalCount || 0,
    publicRepos: user.repositories?.totalCount || 0,
  };

  const langTotals = new Map();
  for (const repo of user.repositories?.nodes || []) {
    if (!repo || repo.name.toLowerCase() === USERNAME.toLowerCase()) continue;
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const color = edge?.node?.color || '#94a3b8';
      const size = edge?.size || 0;
      if (!name || size <= 0) continue;
      const cur = langTotals.get(name) || { name, color, size: 0 };
      cur.size += size;
      langTotals.set(name, cur);
    }
  }
  const sortedLangs = [...langTotals.values()].sort((a, b) => b.size - a.size).slice(0, 6);
  const sumSize = sortedLangs.reduce((acc, l) => acc + l.size, 0) || 1;
  const langs = sortedLangs.map((l) => ({
    name: l.name,
    color: l.color,
    pct: Number(((l.size / sumSize) * 100).toFixed(1)),
  }));

  return { cal, stats, langs };
}

function buildHeaderSvg(total) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 52" width="900" height="52" role="img" aria-label="Section: Contribution Log">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 1px; }
    .icon-bob { animation: bob 1.2s ease-in-out infinite; }
    .tag-pulse { animation: pulse 1.8s ease-in-out infinite; }
    .glint { animation: sweep 4.2s ease-in-out 1.6s infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
    @keyframes sweep { 0%, 60% { transform: translateX(0); opacity: 0; } 70% { opacity: 1; } 95% { transform: translateX(1060px); opacity: 1; } 100% { transform: translateX(1060px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .icon-bob, .tag-pulse, .glint { animation: none !important; transform: none !important; opacity: 1 !important; } .glint { opacity: 0 !important; } }
  </style>
  <defs><clipPath id="bar-clip"><rect x="10" y="10" width="880" height="32"/></clipPath></defs>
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
    <g clip-path="url(#bar-clip)"><rect class="glint" x="-140" y="10" width="120" height="32" fill="#22c55e" fill-opacity="0.11"/></g>
    <!-- Pixel Minecraft Diamond Pickaxe Icon -->
    <g class="icon-bob">
      <rect x="28" y="14" width="14" height="4" fill="#38bdf8"/>
      <rect x="38" y="18" width="6" height="10" fill="#38bdf8"/>
      <rect x="34" y="14" width="4" height="4" fill="#e0f2fe"/>
      <rect x="34" y="18" width="4" height="4" fill="#0284c7"/>
      <rect x="30" y="22" width="4" height="4" fill="#92400e"/>
      <rect x="26" y="26" width="4" height="4" fill="#92400e"/>
      <rect x="22" y="30" width="4" height="4" fill="#78350f"/>
      <rect x="18" y="34" width="4" height="4" fill="#78350f"/>
    </g>
  </g>
  <text x="62" y="33" class="px" font-size="17" font-weight="700" fill="#111114">CONTRIBUTION LOG</text>
  <text x="60" y="31" class="px" font-size="17" font-weight="700" fill="#22c55e">CONTRIBUTION LOG</text>
  <text x="874" y="31" text-anchor="end" class="px tag-pulse" font-size="12.5" font-weight="700" fill="#facc15">[${total} BLOCKS]</text>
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

  // Continuous per-block mining & 1.0s per-block respawn timeline (10s cycle):
  //   2%  - 86% : Diamond Pickaxe mines each active block one by one
  //   Each block stays empty for EXACTLY 1.0s (10% of 10s), then pops back up!
  //   Last block hit at 86% -> respawns at 96% -> seamless loop at 100%.
  const durationSec = 10;
  const mineStart = 2;
  const mineEnd = 86;
  const respawnDelayPct = 10; // 10% of 10s = 1.0 second per block!
  const count = activeBlocks.length;

  const blockCss = [];
  const blockRects = [];
  const pickaxeStops = [];

  if (count > 0) {
    const first = activeBlocks[0];
    const last = activeBlocks[count - 1];

    pickaxeStops.push(`      0%, ${(mineStart - 0.5).toFixed(2)}% { transform: translate(${first.x}px, ${first.y - 12}px); opacity: 0; }`);
    pickaxeStops.push(`      ${mineStart.toFixed(2)}% { transform: translate(${first.x}px, ${first.y - 12}px); opacity: 1; }`);

    const stepStride = Math.max(1, Math.ceil(count / 60));

    for (let i = 0; i < count; i++) {
      const b = activeBlocks[i];
      const hitNum = mineStart + (i / Math.max(1, count - 1)) * (mineEnd - mineStart);
      const before = Math.max(0.1, hitNum - 0.25).toFixed(2);
      const hit = hitNum.toFixed(2);
      const respawnStart = (hitNum + respawnDelayPct).toFixed(2);
      const respawnDone = Math.min(99.5, hitNum + respawnDelayPct + 0.6).toFixed(2);

      blockCss.push(
        `    .b${i} { animation: m${i} ${durationSec}s linear infinite; }\n` +
        `    @keyframes m${i} { 0%, ${before}% { opacity: 1; } ${hit}%, ${respawnStart}% { opacity: 0; } ${respawnDone}%, 100% { opacity: 1; } }`
      );
      blockRects.push(`      <rect x="${b.x}" y="${b.y}" width="${cellW}" height="${cellH}" fill="${b.fill}" class="b${i}"/>`);

      if (i % stepStride === 0 || i === count - 1) {
        pickaxeStops.push(`      ${hit}% { transform: translate(${b.x}px, ${b.y - 12}px); opacity: 1; }`);
      }
    }

    pickaxeStops.push(`      ${(mineEnd + 1.5).toFixed(2)}%, 100% { transform: translate(${last.x}px, ${last.y - 12}px); opacity: 0; }`);
  } else {
    pickaxeStops.push(`      0%, 100% { transform: translate(420px, 110px); opacity: 0; }`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 236" width="900" height="236" role="img" aria-label="Minecraft Contribution Grid: ${total} live contributions mined block-by-block by a Diamond Pickaxe, each block regenerating 1 second later">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 0.8px; }
    .px-tight { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; }

    .pickaxe-pos { animation: pickaxePath ${durationSec}s linear infinite; opacity: 0; }
    .pickaxe-swing { transform-box: fill-box; transform-origin: 4px 26px; animation: swing 0.24s steps(2) infinite; }

    @keyframes pickaxePath {
${pickaxeStops.join('\n')}
    }
    @keyframes swing {
      0%   { transform: rotate(-18deg); }
      100% { transform: rotate(22deg); }
    }

${blockCss.join('\n')}

    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
      .pickaxe-pos { opacity: 0 !important; }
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

  <!-- Status bar -->
  <text x="32" y="36" class="px" font-size="12" font-weight="700" fill="#38bdf8">DIAMOND PICKAXE MINING — ${total} PUBLIC BLOCKS</text>

  <text x="744" y="36" text-anchor="end" class="px-tight" font-size="10.5" fill="#cbd5e1">Less</text>
  <text x="826" y="36" class="px-tight" font-size="10.5" fill="#cbd5e1">More</text>

  <text x="32" y="214" class="px-tight" font-size="10.5" fill="#94a3b8">LIVE SYNC: ${total} PUBLIC CONTRIBUTIONS (LAST YEAR)</text>
  <text x="868" y="214" text-anchor="end" class="px-tight" font-size="10.5" fill="#4ade80">PER-BLOCK AUTO-REGEN: 1.0s</text>
</svg>
`;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function computeRank(stats) {
  const score = stats.commits + stats.prs * 12 + stats.contributedTo * 15 + stats.issues * 4;
  if (score >= 900) return 'S';
  if (score >= 500) return 'A+';
  if (score >= 250) return 'A';
  return 'B+';
}

function buildGhStatsSvg(stats) {
  const rank = computeRank(stats);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 444 176" width="444" height="176" role="img" aria-label="Live GitHub Stats for ${escapeXml(USERNAME)}">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 0.8px; }
    .px-tight { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; }
    .live-pulse { animation: pulse 1.8s ease-in-out infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
    @media (prefers-reduced-motion: reduce) { .live-pulse { animation: none !important; opacity: 1 !important; } }
  </style>
  <g shape-rendering="crispEdges">
    <!-- Authentic Minecraft #C6C6C6 3D-Beveled Iron Plate -->
    <rect x="4" y="0" width="436" height="176" fill="#000000"/>
    <rect x="0" y="4" width="444" height="168" fill="#000000"/>
    <rect x="4" y="4" width="436" height="168" fill="#c6c6c6"/>
    <rect x="4" y="4" width="432" height="4" fill="#ffffff"/>
    <rect x="4" y="4" width="4" height="164" fill="#ffffff"/>
    <rect x="8" y="168" width="432" height="4" fill="#555555"/>
    <rect x="436" y="8" width="4" height="164" fill="#555555"/>
    <!-- Recessed Dark-Stone Screen -->
    <rect x="10" y="10" width="424" height="156" fill="#373737"/>
    <rect x="12" y="164" width="422" height="2" fill="#ffffff"/>
    <rect x="432" y="12" width="2" height="154" fill="#ffffff"/>
    <rect x="12" y="12" width="420" height="152" fill="#2b2b2b"/>
    <!-- Header Strip -->
    <rect x="12" y="12" width="420" height="28" fill="#4a4a4a"/>
    <rect x="12" y="40" width="420" height="2" fill="#7a7a7a"/>
    <!-- Pixel Icon Bullets -->
    <rect x="24" y="57" width="8" height="8" fill="#22c55e"/>
    <rect x="24" y="83" width="8" height="8" fill="#38bdf8"/>
    <rect x="24" y="109" width="8" height="8" fill="#facc15"/>
    <rect x="24" y="135" width="8" height="8" fill="#c084fc"/>
    <!-- Rank Badge Slot (Minecraft Inventory Slot) -->
    <rect x="334" y="56" width="84" height="88" fill="#181818"/>
    <rect x="334" y="56" width="84" height="2" fill="#111114"/>
    <rect x="334" y="56" width="2" height="88" fill="#111114"/>
    <rect x="336" y="142" width="82" height="2" fill="#555555"/>
    <rect x="416" y="58" width="2" height="86" fill="#555555"/>
    <rect x="342" y="64" width="68" height="4" fill="#facc15"/>
    <rect x="342" y="132" width="68" height="4" fill="#facc15"/>
  </g>
  <text x="24" y="30" class="px" font-size="12" font-weight="700" fill="#facc15">GITHUB STATS — @${escapeXml(USERNAME.toUpperCase())}</text>
  <text x="420" y="30" text-anchor="end" class="px live-pulse" font-size="11" font-weight="700" fill="#22c55e">[LIVE]</text>

  <text x="40" y="65" class="px-tight" font-size="12.5" fill="#e2e8f0">Total Commits (1y)</text>
  <text x="316" y="65" text-anchor="end" class="px" font-size="13" font-weight="700" fill="#22c55e">${stats.commits}</text>

  <text x="40" y="91" class="px-tight" font-size="12.5" fill="#e2e8f0">Total PRs</text>
  <text x="316" y="91" text-anchor="end" class="px" font-size="13" font-weight="700" fill="#38bdf8">${stats.prs}</text>

  <text x="40" y="117" class="px-tight" font-size="12.5" fill="#e2e8f0">Total Issues</text>
  <text x="316" y="117" text-anchor="end" class="px" font-size="13" font-weight="700" fill="#facc15">${stats.issues}</text>

  <text x="40" y="143" class="px-tight" font-size="12.5" fill="#e2e8f0">Contributed Repos</text>
  <text x="316" y="143" text-anchor="end" class="px" font-size="13" font-weight="700" fill="#c084fc">${stats.contributedTo}</text>

  <text x="376" y="84" text-anchor="middle" class="px" font-size="10.5" font-weight="700" fill="#94a3b8">RANK</text>
  <text x="376" y="120" text-anchor="middle" class="px" font-size="30" font-weight="700" fill="#facc15">${escapeXml(rank)}</text>
</svg>
`;
}

function buildGhLangsSvg(langs) {
  const barX = 24;
  const barY = 56;
  const barW = 396;
  const barH = 14;

  let curX = barX;
  const segRects = langs.map((l, idx) => {
    const w = idx === langs.length - 1 ? Math.max(2, barX + barW - curX) : Math.max(4, Math.round((l.pct / 100) * barW));
    const rect = `    <rect x="${curX}" y="${barY}" width="${w}" height="${barH}" fill="${escapeXml(l.color)}"/>`;
    curX += w;
    return rect;
  });

  const legendSwatches = [];
  const legendTexts = [];
  langs.forEach((l, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col === 0 ? 24 : 230;
    const y = 92 + row * 26;
    legendSwatches.push(`    <rect x="${x}" y="${y - 9}" width="10" height="10" fill="${escapeXml(l.color)}"/>`);
    legendTexts.push(
      `  <text x="${x + 18}" y="${y}" class="px-tight" font-size="12" fill="#e2e8f0">${escapeXml(l.name)}</text>`,
      `  <text x="${x + 190}" y="${y}" text-anchor="end" class="px" font-size="12" font-weight="700" fill="#facc15">${l.pct.toFixed(1)}%</text>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 444 176" width="444" height="176" role="img" aria-label="Most Used Languages for ${escapeXml(USERNAME)}">
  <style>
    .px { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; letter-spacing: 0.8px; }
    .px-tight { font-family: 'Courier New', Consolas, 'Lucida Console', monospace; }
    .live-pulse { animation: pulse 1.8s ease-in-out 0.4s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
    @media (prefers-reduced-motion: reduce) { .live-pulse { animation: none !important; opacity: 1 !important; } }
  </style>
  <g shape-rendering="crispEdges">
    <!-- Authentic Minecraft #C6C6C6 3D-Beveled Iron Plate -->
    <rect x="4" y="0" width="436" height="176" fill="#000000"/>
    <rect x="0" y="4" width="444" height="168" fill="#000000"/>
    <rect x="4" y="4" width="436" height="168" fill="#c6c6c6"/>
    <rect x="4" y="4" width="432" height="4" fill="#ffffff"/>
    <rect x="4" y="4" width="4" height="164" fill="#ffffff"/>
    <rect x="8" y="168" width="432" height="4" fill="#555555"/>
    <rect x="436" y="8" width="4" height="164" fill="#555555"/>
    <!-- Recessed Dark-Stone Screen -->
    <rect x="10" y="10" width="424" height="156" fill="#373737"/>
    <rect x="12" y="164" width="422" height="2" fill="#ffffff"/>
    <rect x="432" y="12" width="2" height="154" fill="#ffffff"/>
    <rect x="12" y="12" width="420" height="152" fill="#2b2b2b"/>
    <!-- Header Strip -->
    <rect x="12" y="12" width="420" height="28" fill="#4a4a4a"/>
    <rect x="12" y="40" width="420" height="2" fill="#7a7a7a"/>
    <!-- Stacked Language Progress Bar Frame -->
    <rect x="22" y="54" width="400" height="18" fill="#181818"/>
${segRects.join('\n')}
    <!-- Language Swatches -->
${legendSwatches.join('\n')}
  </g>
  <text x="24" y="30" class="px" font-size="12" font-weight="700" fill="#facc15">MOST USED LANGUAGES</text>
  <text x="420" y="30" text-anchor="end" class="px live-pulse" font-size="11" font-weight="700" fill="#38bdf8">[TOP ${langs.length}]</text>

${legendTexts.join('\n')}
</svg>
`;
}

async function main() {
  const { cal, stats, langs } = await fetchContributions();
  const total = cal.totalContributions;

  const headerSvg = buildHeaderSvg(total);
  const contribSvg = buildContribSvg(total, cal.weeks);
  const ghStatsSvg = buildGhStatsSvg(stats);
  const ghLangsSvg = buildGhLangsSvg(langs);

  const root = process.cwd();
  const headerPath = path.join(root, 'assets', 'rpg-h-contrib.svg');
  const contribPath = path.join(root, 'assets', 'rpg-contrib.svg');
  const ghStatsPath = path.join(root, 'assets', 'rpg-gh-stats.svg');
  const ghLangsPath = path.join(root, 'assets', 'rpg-gh-langs.svg');
  const readmePath = path.join(root, 'README.md');

  const prevHeader = fs.existsSync(headerPath) ? fs.readFileSync(headerPath, 'utf8') : '';
  const prevContrib = fs.existsSync(contribPath) ? fs.readFileSync(contribPath, 'utf8') : '';
  const prevGhStats = fs.existsSync(ghStatsPath) ? fs.readFileSync(ghStatsPath, 'utf8') : '';
  const prevGhLangs = fs.existsSync(ghLangsPath) ? fs.readFileSync(ghLangsPath, 'utf8') : '';

  if (
    prevHeader === headerSvg &&
    prevContrib === contribSvg &&
    prevGhStats === ghStatsSvg &&
    prevGhLangs === ghLangsSvg
  ) {
    console.log(`No contribution or stats changes detected (${total} contributions).`);
    return;
  }

  fs.writeFileSync(headerPath, headerSvg, 'utf8');
  fs.writeFileSync(contribPath, contribSvg, 'utf8');
  fs.writeFileSync(ghStatsPath, ghStatsSvg, 'utf8');
  fs.writeFileSync(ghLangsPath, ghLangsSvg, 'utf8');

  // Bump cache-bust token in README.md so GitHub refreshes immediately
  if (!DRY_RUN && fs.existsSync(readmePath)) {
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
    let readme = fs.readFileSync(readmePath, 'utf8');
    readme = readme.replace(/assets\/rpg-h-contrib\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-h-contrib.svg?v=${stamp}`);
    readme = readme.replace(/assets\/rpg-contrib\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-contrib.svg?v=${stamp}`);
    readme = readme.replace(/assets\/rpg-gh-stats\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-gh-stats.svg?v=${stamp}`);
    readme = readme.replace(/assets\/rpg-gh-langs\.svg\?v=[a-zA-Z0-9._-]+/g, `assets/rpg-gh-langs.svg?v=${stamp}`);
    fs.writeFileSync(readmePath, readme, 'utf8');
  }

  console.log(`Updated live SVGs for @${USERNAME}: ${total} contributions, ${stats.prs} PRs, ${langs.length} top langs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
