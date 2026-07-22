window.Stats = (function () {
/**
 * stats.js
 * ---------------------------------------------------------------------------
 * Tracks lifetime statistics in localStorage:
 *   gamesPlayed, wins, losses, currentStreak, bestStreak,
 *   guessDistribution[1..6], totalGuessesOnWins (for average),
 *   fastestSolveMs, longestSolveMs, brainRotLevel
 * ---------------------------------------------------------------------------
 */

const KEY = 'brainrotle_stats_v1';

function defaultStats() {
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    guessDistribution: [0, 0, 0, 0, 0, 0], // index 0 = won in 1 guess ... index 5 = won in 6
    totalGuessesOnWins: 0,
    fastestSolveMs: 0,
    longestSolveMs: 0,
    brainRotXP: 0,
  };
}

function loadStats() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultStats();
    return { ...defaultStats(), ...JSON.parse(raw) };
  } catch (e) {
    return defaultStats();
  }
}

function saveStats(stats) {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch (e) {
    // Storage unavailable — stats just won't persist across sessions.
  }
}

/**
 * Record the result of a finished game.
 * @param {object} stats current stats object
 * @param {boolean} won
 * @param {number} guessCount number of guesses used (1-6)
 * @param {number} solveMs time in ms from first guess to result
 */
function recordGame(stats, won, guessCount, solveMs) {
  stats.gamesPlayed += 1;
  if (won) {
    stats.wins += 1;
    stats.currentStreak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
    stats.guessDistribution[guessCount - 1] += 1;
    stats.totalGuessesOnWins += guessCount;
    if (stats.fastestSolveMs === null || solveMs < stats.fastestSolveMs) {
      stats.fastestSolveMs = solveMs;
    }
    if (stats.longestSolveMs === null || solveMs > stats.longestSolveMs) {
      stats.longestSolveMs = solveMs;
    }
    // Brain Rot XP: faster + fewer guesses = more XP
    const speedBonus = Math.max(0, 60 - Math.min(60, Math.round(solveMs / 1000)));
    stats.brainRotXP += (7 - guessCount) * 15 + speedBonus;
  } else {
    stats.losses += 1;
    stats.currentStreak = 0;
    stats.brainRotXP += 5; // participation rot
  }
  saveStats(stats);
  return stats;
}

function averageGuesses(stats) {
  if (stats.wins === 0) return 0;
  return (stats.totalGuessesOnWins / stats.wins).toFixed(2);
}

function winPercent(stats) {
  if (stats.gamesPlayed === 0) return 0;
  return Math.round((stats.wins / stats.gamesPlayed) * 100);
}

function formatMs(ms) {
  if (ms === null || ms === undefined) return '--';
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Brain Rot Meter ranks, in ascending order of XP threshold. */
const RANKS = [
  { name: 'Normie', min: 0 },
  { name: 'TikTok User', min: 1000 },
  { name: 'Sigma', min: 3000 },
  { name: 'Ohio Citizen', min: 5000 },
  { name: 'Brain Rot Overlord', min: 10000 },
  { name: 'Skibidi God', min: 15000 },
  { name: 'Meme Emperor', min: 20000 },
  { name: 'Internet Deity', min: 25000 },
  { name: 'Touch Grass Impossible', min: 30000},
  { name: 'BrainRotle Legend', min: 35000},
];

function getRank(xp) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].min) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  let progress = 1;
  if (next) {
    progress = (xp - current.min) / (next.min - current.min);
  }
  return {
    name: current.name,
    index: RANKS.indexOf(current),
    next: next ? next.name : null,
    progress: Math.max(0, Math.min(1, progress)),
    xp,
  };
}

  return { loadStats, saveStats, recordGame, averageGuesses, winPercent, formatMs, RANKS, getRank };
})();
