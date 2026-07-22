window.Achievements = (function () {
/**
 * achievements.js
 * ---------------------------------------------------------------------------
 * Defines every achievement, tracks unlock state in localStorage, and
 * exposes recordGameResult() which app.js calls after each finished game.
 * It returns an array of newly-unlocked achievements so app.js can queue up
 * the slide-in popups.
 * ---------------------------------------------------------------------------
 */

const UNLOCKED_KEY = 'brainrotle_achievements_v1';
const META_KEY = 'brainrotle_achievement_meta_v1';

const ACHIEVEMENTS = [
  {
    id: 'first_victory',
    name: 'First Victory',
    icon: '🏆',
    desc: 'Win your very first game.',
  },
  {
    id: 'perfect_game',
    name: 'Perfect Game',
    icon: '💯',
    desc: 'Solve the word in exactly 1 guess.',
  },
  {
    id: 'maximum_rizz',
    name: 'Maximum Rizz',
    icon: '🔥',
    desc: 'Win in 2 guesses or fewer.',
  },
  {
    id: 'touch_grass',
    name: 'Touch Grass',
    icon: '🌱',
    desc: 'Lose a game. It happens. Go outside.',
  },
  {
    id: 'fanum_taxed',
    name: 'Fanum Taxed',
    icon: '🧾',
    desc: 'Lose 5 games total.',
  },
  {
    id: 'sigma_grindset',
    name: 'Sigma Grindset',
    icon: '📈',
    desc: 'Reach a 5-game win streak.',
  },
  {
    id: 'ohio_survivor',
    name: 'Ohio Survivor',
    icon: '🗺️',
    desc: 'Play 10 total games.',
  },
  {
    id: 'comeback_king',
    name: 'Comeback King',
    icon: '👑',
    desc: 'Win a game right after losing one.',
  },
  {
    id: 'daily_addict',
    name: 'Daily Addict',
    icon: '📅',
    desc: 'Play Daily Mode on 7 different days.',
  },
  {
    id: 'hundred_wins',
    name: '100 Wins',
    icon: '💰',
    desc: 'Win 100 games total.',
  },
  {
    id: 'two_hundred_wins',
    name: '200 wins',
    icon: '🏕️',
    desc: 'Win 200 games total',
  },
  {
    id: 'three_hundred_wins',
    name: '300 wins',
    icon: '🚶‍♂️',
    desc: 'Win 300 games total', 
  },
  { 
    id: 'four_hundred_wins',
    name: '400 wins',
    icon: '🤦‍♂️', 
    desc: 'Win 400 games total',
  },
  {
    id: 'five_hundred_wins',
    name: '500 wins',
    icon: '🤯',
    desc: 'win 500 games total',
  },
  {
    id: 'thousand_wins',
    name: '1000 wins',
    icon: '🌍',
    desc: 'win 1000 games total',
  },
  {    
    id: 'brain_rot_overlord',
    name: 'Brain Rot Overlord',
    icon: '🧠',
    desc: 'Reach the Brain Rot Overlord rank.',
  },
  {
    id: 'brainrotle_legend',
    name: 'BrainRotle Legend',
    icon: 'assets/brainrot-king.png',
    desc: 'Reach the highest Brain Rot rank.',
  },
];

function loadUnlocked() {
  try {
    return new Set(JSON.parse(localStorage.getItem(UNLOCKED_KEY) || '[]'));
  } catch (e) {
    return new Set();
  }
}

function saveUnlocked(set) {
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...set]));
  } catch (e) {
    // Storage unavailable — unlocks just won't persist across sessions.
  }
}

function loadMeta() {
  try {
    return {
      dailyDaysPlayed: [],
      lastGameWon: null,
      ...JSON.parse(localStorage.getItem(META_KEY) || '{}'),
    };
  } catch (e) {
    return { dailyDaysPlayed: [], lastGameWon: null };
  }
}

function saveMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch (e) {
    // Storage unavailable — meta just won't persist across sessions.
  }
}

function getUnlockedIds() {
  return loadUnlocked();
}

function isUnlocked(id) {
  return loadUnlocked().has(id);
}

/**
 * Call once after a game ends.
 * @param {object} stats  the stats object from stats.js (already updated for this game)
 * @param {object} ctx    { won, guessCount, isDaily, rankName }
 * @returns {Array} newly unlocked achievement definitions
 */
function recordGameResult(stats, ctx) {
  const unlocked = loadUnlocked();
  const meta = loadMeta();
  const newlyUnlocked = [];

  function unlock(id) {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      const def = ACHIEVEMENTS.find(a => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }

  if (ctx.won && stats.wins === 1) unlock('first_victory');
  if (ctx.won && ctx.guessCount === 1) unlock('perfect_game');
  if (ctx.won && ctx.guessCount <= 2) unlock('maximum_rizz');
  if (!ctx.won) unlock('touch_grass');
  if (stats.losses >= 5) unlock('fanum_taxed');
  if (stats.currentStreak >= 5) unlock('sigma_grindset');
  if (stats.gamesPlayed >= 10) unlock('ohio_survivor');
  if (ctx.won && meta.lastGameWon === false) unlock('comeback_king');
  if (stats.wins >= 100) unlock('hundred_wins');
  if (stats.wins >= 200) unlock('two_hundred_wins');
  if (stats.wins >= 300) unlock('three_hundred_wins');
  if (stats.wins >= 400) unlock('four_hundred_wins');
  if (stats.wins >= 500) unlock('five_hundred_wins');
  if (stats.wins >= 1000) unlock('thousand_wins');
  if (ctx.rankName === 'Brain Rot Overlord') unlock('brain_rot_overlord');
  if (ctx.rankName === 'BrainRotle Legend') unlock('brainrotle_legend');

  if (ctx.isDaily) {
    const today = new Date().toISOString().slice(0, 10);
    if (!meta.dailyDaysPlayed.includes(today)) {
      meta.dailyDaysPlayed.push(today);
    }
    if (meta.dailyDaysPlayed.length >= 7) unlock('daily_addict');
  }

  meta.lastGameWon = ctx.won;

  saveUnlocked(unlocked);
  saveMeta(meta);
  return newlyUnlocked;
}

  return { ACHIEVEMENTS, getUnlockedIds, isUnlocked, recordGameResult };
})();
