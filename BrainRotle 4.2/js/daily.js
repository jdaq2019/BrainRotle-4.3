window.Daily = (function () {
/**
 * daily.js
 * ---------------------------------------------------------------------------
 * - getDailyWord(): every player gets the same word on the same calendar day,
 *   deterministically derived from the date (no server needed).
 * - getInfiniteWord(): picks a random solution, avoiding recently played
 *   words so the same answer doesn't repeat too often.
 * - Puzzle #N is calculated relative to a fixed epoch so it climbs by 1 each
 *   day, like real Wordle's puzzle numbers.
 * ---------------------------------------------------------------------------
 */


const EPOCH = new Date('2026-07-01T00:00:00Z');
const RECENT_KEY = 'brainrotle_recent_words_v1';
const RECENT_LIMIT = Math.max(10, Math.floor(Words.SOLUTIONS.length / 3));

/** Simple deterministic 32-bit hash -> PRNG seed. */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 seeded PRNG — deterministic given the same seed. */
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function todayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getPuzzleNumber() {
  const now = new Date();
  const utcToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((utcToday - EPOCH.getTime()) / 86400000);
  return Math.max(1, diffDays + 1);
}

/** Deterministic word-of-the-day. Same for every player, changes at local midnight. */
function getDailyWord() {
  const seed = hashString('brainrotle-' + todayDateString());
  const rng = mulberry32(seed);
  const index = Math.floor(rng() * Words.SOLUTIONS.length);
  return Words.SOLUTIONS[index];
}

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveRecent(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-RECENT_LIMIT)));
  } catch (e) {
    // Storage unavailable — recent-word tracking just resets each session.
  }
}

/** Random word for Infinite Mode, avoiding recently played answers. */
function getInfiniteWord() {
  const recent = new Set(loadRecent());
  let pool = Words.SOLUTIONS.filter(w => !recent.has(w));
  if (pool.length === 0) pool = Words.SOLUTIONS; // exhausted — reset
  const word = pool[Math.floor(Math.random() * pool.length)];
  const updated = loadRecent();
  updated.push(word);
  saveRecent(updated);
  return word;
}

  return { todayDateString, getPuzzleNumber, getDailyWord, getInfiniteWord };
})();
