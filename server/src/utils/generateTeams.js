/**
 * generateTeams.js
 *
 * Pure function — no DB access. Takes a list of selected players and returns
 * two balanced teams, considering batting and bowling skill separately
 * (never averaged) as described in PROJECT_SPEC.md §5.
 *
 * Usage:
 *   const { teamA, teamB } = generateTeams(players);
 *
 * Player shape:
 *   { id: string, name: string, skills: { batting: number, bowling: number } }
 */

export const CLASSIFICATION_CONFIG = {
  allRounderThreshold: 60, // both skills >= this => all-rounder
  dominanceGap: 20, // gap needed to call someone a batsman/bowler specialist
};

export function classifyPlayer(player, config = CLASSIFICATION_CONFIG) {
  const { batting, bowling } = player.skills;
  if (
    batting >= config.allRounderThreshold &&
    bowling >= config.allRounderThreshold
  ) {
    return 'allrounder';
  }
  if (batting - bowling >= config.dominanceGap) return 'batsman';
  if (bowling - batting >= config.dominanceGap) return 'bowler';
  return 'utility';
}

function groupByCategory(players, config) {
  const groups = { allrounder: [], batsman: [], bowler: [], utility: [] };
  for (const p of players) {
    groups[classifyPlayer(p, config)].push(p);
  }
  return groups;
}

// Shuffle used only to break ties within equal-skill groups (for regenerate variety)
function shuffleTiesWithinEqualSkill(list, keyFn) {
  // group by identical key value, shuffle within each group, keep group order stable
  const result = [...list].sort((a, b) => keyFn(b) - keyFn(a));
  let i = 0;
  while (i < result.length) {
    let j = i;
    while (j < result.length && keyFn(result[j]) === keyFn(result[i])) j++;
    // shuffle result[i..j)
    for (let k = j - 1; k > i; k--) {
      const r = i + Math.floor(Math.random() * (k - i + 1));
      [result[k], result[r]] = [result[r], result[k]];
    }
    i = j;
  }
  return result;
}

function snakeDraft(players, dominantSkillFn) {
  const sorted = shuffleTiesWithinEqualSkill(players, dominantSkillFn);
  const teamA = [];
  const teamB = [];
  // snake pattern: A, B, B, A, A, B, B, A ...
  let toA = true;
  let sinceFlip = 0;
  for (const p of sorted) {
    if (toA) teamA.push(p);
    else teamB.push(p);
    sinceFlip++;
    if (sinceFlip === (teamA.length === teamB.length ? 1 : 2) || sinceFlip >= 2) {
      toA = !toA;
      sinceFlip = 0;
    }
  }
  return { teamA, teamB };
}

function skillSum(team, key) {
  return team.reduce((sum, p) => sum + p.skills[key], 0);
}

function imbalanceScore(teamA, teamB) {
  return (
    Math.abs(skillSum(teamA, 'batting') - skillSum(teamB, 'batting')) +
    Math.abs(skillSum(teamA, 'bowling') - skillSum(teamB, 'bowling'))
  );
}

function localSwapOptimize(teamA, teamB, maxIterations = 50) {
  let a = [...teamA];
  let b = [...teamB];
  let improved = true;
  let iterations = 0;

  while (improved && iterations < maxIterations) {
    improved = false;
    iterations++;
    let bestSwap = null;
    let bestScore = imbalanceScore(a, b);

    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) {
        const candidateA = [...a];
        const candidateB = [...b];
        const tmp = candidateA[i];
        candidateA[i] = candidateB[j];
        candidateB[j] = tmp;

        const score = imbalanceScore(candidateA, candidateB);
        if (score < bestScore) {
          bestScore = score;
          bestSwap = { i, j };
        }
      }
    }

    if (bestSwap) {
      const { i, j } = bestSwap;
      const tmp = a[i];
      a[i] = b[j];
      b[j] = tmp;
      improved = true;
    }
  }

  return { teamA: a, teamB: b };
}

function balanceTeamSizes(teamA, teamB) {
  let a = [...teamA];
  let b = [...teamB];

  while (Math.abs(a.length - b.length) > 1) {
    if (a.length > b.length) {
      // move weakest overall player from A to B
      a.sort(
        (p1, p2) =>
          p1.skills.batting +
          p1.skills.bowling -
          (p2.skills.batting + p2.skills.bowling)
      );
      b.push(a.shift());
    } else {
      b.sort(
        (p1, p2) =>
          p1.skills.batting +
          p1.skills.bowling -
          (p2.skills.batting + p2.skills.bowling)
      );
      a.push(b.shift());
    }
  }
  return { teamA: a, teamB: b };
}

/**
 * Main entry point.
 * @param {Array} players - selected players for the match
 * @returns {{ teamA: Array, teamB: Array, meta: Object }}
 */
export function generateTeams(players, config = CLASSIFICATION_CONFIG) {
  if (!players || players.length < 2) {
    throw new Error('Need at least 2 players to generate teams');
  }

  const groups = groupByCategory(players, config);
  let teamA = [];
  let teamB = [];

  // Draft order: allrounder -> batsman -> bowler -> utility
  // Alternate starting side per category so one team doesn't always get first pick
  const categoryOrder = ['allrounder', 'batsman', 'bowler', 'utility'];
  const dominantSkill = (p) => Math.max(p.skills.batting, p.skills.bowling);

  categoryOrder.forEach((cat, idx) => {
    const { teamA: draftedA, teamB: draftedB } = snakeDraft(
      groups[cat],
      dominantSkill
    );
    if (idx % 2 === 0) {
      teamA.push(...draftedA);
      teamB.push(...draftedB);
    } else {
      // flip which physical team gets "first pick" of this category
      teamA.push(...draftedB);
      teamB.push(...draftedA);
    }
  });

  ({ teamA, teamB } = balanceTeamSizes(teamA, teamB));
  ({ teamA, teamB } = localSwapOptimize(teamA, teamB));

  return {
    teamA,
    teamB,
    meta: {
      teamABattingSum: skillSum(teamA, 'batting'),
      teamABowlingSum: skillSum(teamA, 'bowling'),
      teamBBattingSum: skillSum(teamB, 'batting'),
      teamBBowlingSum: skillSum(teamB, 'bowling'),
      imbalanceScore: imbalanceScore(teamA, teamB),
    },
  };
}

// ---------------------------------------------------------------------------
// Manual test run — run with: node src/utils/generateTeams.js
// ---------------------------------------------------------------------------
import { fileURLToPath } from 'node:url';

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const samplePlayers = [
    { id: '1', name: 'Rohit', skills: { batting: 90, bowling: 10 } },
    { id: '2', name: 'Bumrah', skills: { batting: 15, bowling: 92 } },
    { id: '3', name: 'Jadeja', skills: { batting: 65, bowling: 70 } },
    { id: '4', name: 'Kohli', skills: { batting: 85, bowling: 20 } },
    { id: '5', name: 'Shami', skills: { batting: 10, bowling: 80 } },
    { id: '6', name: 'Pandya', skills: { batting: 70, bowling: 65 } },
    { id: '7', name: 'Rahul', skills: { batting: 75, bowling: 25 } },
    { id: '8', name: 'Kuldeep', skills: { batting: 20, bowling: 75 } },
    { id: '9', name: 'Iyer', skills: { batting: 60, bowling: 30 } },
    { id: '10', name: 'Axar', skills: { batting: 50, bowling: 60 } },
  ];

  const oddPlayers = samplePlayers.slice(0, 7);
  const utilityHeavy = [
    { id: 'u1', name: 'U1', skills: { batting: 55, bowling: 45 } },
    { id: 'u2', name: 'U2', skills: { batting: 48, bowling: 52 } },
    { id: 'u3', name: 'U3', skills: { batting: 50, bowling: 50 } },
    { id: 'u4', name: 'U4', skills: { batting: 42, bowling: 58 } },
    { id: 'u5', name: 'U5', skills: { batting: 57, bowling: 40 } },
    { id: 'u6', name: 'U6', skills: { batting: 45, bowling: 55 } },
  ];

  function printResult(label, players) {
    const result = generateTeams(players);
    console.log(`\n=== ${label} (${players.length} players) ===`);
    console.log(
      'TEAM A:',
      result.teamA.map(
        (p) => `${p.name} (bat:${p.skills.batting}, bowl:${p.skills.bowling})`
      )
    );
    console.log(
      'TEAM B:',
      result.teamB.map(
        (p) => `${p.name} (bat:${p.skills.batting}, bowl:${p.skills.bowling})`
      )
    );
    console.log('META:', result.meta);
    console.log(
      'sizes:',
      result.teamA.length,
      'vs',
      result.teamB.length,
      '| combined gap:',
      result.meta.imbalanceScore
    );
  }

  printResult('10-player sample', samplePlayers);
  printResult('7-player odd set', oddPlayers);
  printResult('utility-heavy set', utilityHeavy);
}
