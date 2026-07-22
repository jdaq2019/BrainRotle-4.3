/**
 * app.js
 * ---------------------------------------------------------------------------
 * BrainRotle main game engine. Wires together words, messages, audio, brain
 * mascot, keyboard, stats and achievements into a playable game
 * with Daily and Infinite modes, auto-save/resume, and a lot of juice.
 * ---------------------------------------------------------------------------
 */


const MAX_GUESSES = 6;
const WORD_LEN = 5;
function getSaveKey(mode) {
  return mode === "daily"
  ? "brainrotle_daily_game_v1"
  : "brainrotle_infinite_game_1";
}

/** @type {{mode:string, answer:string, dateString:string, guesses:Array, currentGuess:string, gameOver:boolean, won:boolean, startTime:number|null}} */
let state = null;
let stats = Stats.loadStats();
let boardEl, feedListEl, endOverlayEl, meterFillEl, meterPctEl, rankLabelEl, streakEl;
let reducedMotion = false;
let inputLocked = false;
let boardDamage = 0;

const crackImages = [
  "images/crack-small.svg",
  "images/crack-medium.svg",
  "images/crack-large.svg"

];

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

function saveGame() {
  try {
    localStorage.setItem(
      getSaveKey(state.mode),
      JSON.stringify(state)
    );
  } catch (e) {
    // Storage unavailable — auto-save/resume just won't work this session.
  }
}

function loadSavedGame(mode) { 

  try { 

    const raw = localStorage.getItem(getSaveKey(mode)); 

    return raw ? JSON.parse(raw) : null; 

  } catch (e) { 

    return null; 

  } 

} 

function newState(mode) {
  const answer = mode === 'daily' ? Daily.getDailyWord() : Daily.getInfiniteWord();
  return {
    mode,
    answer,
    dateString: Daily.todayDateString(),
    guesses: [],
    currentGuess: '',
    gameOver: false,
    won: false,
    startTime: null,
  };
}

// ---------------------------------------------------------------------------
// Game evaluation
// ---------------------------------------------------------------------------

function evaluateGuess(guess, answer) {
  const result = Array(WORD_LEN).fill('absent');
  const answerArr = answer.split('');
  const guessArr = guess.split('');
  const counts = {};
  answerArr.forEach(l => (counts[l] = (counts[l] || 0) + 1));

  for (let i = 0; i < WORD_LEN; i++) {
    if (guessArr[i] === answerArr[i]) {
      result[i] = 'correct';
      counts[guessArr[i]] -= 1;
    }
  }
  for (let i = 0; i < WORD_LEN; i++) {
    if (result[i] === 'correct') continue;
    const l = guessArr[i];
    if (counts[l] > 0) {
      result[i] = 'present';
      counts[l] -= 1;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Board rendering
// ---------------------------------------------------------------------------

function buildBoard() { 

  boardEl.innerHTML = ''; 

  

  for (let r = 0; r < MAX_GUESSES; r++) { 

  

    const row = document.createElement('div'); 

    row.className = 'board-row'; 

    row.dataset.row = r; 

  

    for (let c = 0; c < WORD_LEN; c++) { 

  

      const tile = document.createElement('div'); 

      tile.className = 'tile'; 

      tile.dataset.row = r; 

      tile.dataset.col = c; 

  

      // ---------------------------------------------------- 

      // Crack overlay (one per tile) 

      // ---------------------------------------------------- 

      const crack = document.createElement('div'); 

      crack.className = 'tile-crack'; 

      tile.appendChild(crack); 

  

      row.appendChild(tile); 

    } 

  

    boardEl.appendChild(row); 

  } 

} 


function tileAt(r, c) {
  return boardEl.querySelector(`.tile[data-row="${r}"][data-col="${c}"]`);
}

/** Redraw the board fully from state (used on load/resume, no animation). */
function renderBoardFromState() {
  buildBoard();
  Keyboard.resetKeyboard();
  state.guesses.forEach((g, r) => {
    g.word.split('').forEach((letter, c) => {
      const tile = tileAt(r, c);
      tile.textContent = letter.toUpperCase();
      tile.classList.add('tile--filled', `tile--${g.result[c]}`);
      Keyboard.setKeyStatus(letter, g.result[c]);
    });
  });
  const activeRow = state.guesses.length;
  if (!state.gameOver && activeRow < MAX_GUESSES) {
    state.currentGuess.split('').forEach((letter, c) => {
      const tile = tileAt(activeRow, c);
      tile.textContent = letter.toUpperCase();
      tile.classList.add('tile--filled');
    });
  }
}

// ---------------------------------------------------------------------------
// Feedback panel (hero callout + history) — driven only by actual gameplay,
// never by an ambient/idle timer. No chat framing anywhere.
// ---------------------------------------------------------------------------

function toneClass(tone) {
  if (tone === 'good' || tone === 'win') return tone;
  if (tone === 'mid') return 'mid';
  if (tone === 'lose') return 'lose';
  return 'bad';
}

function pushFeedback(text, tone = 'neutral') {
  const icon = tone === 'neutral' ? '🧠' : Messages.pickIcon(tone);

  const hero = document.getElementById('feedbackHero');
  const heroIcon = document.getElementById('feedbackHeroIcon');
  const heroText = document.getElementById('feedbackHeroText');
  if (hero && heroIcon && heroText) {
    heroIcon.textContent = icon;
    heroText.textContent = text;
    hero.className = 'feedback-hero feedback-hero--' + toneClass(tone);
  }

  if (!feedListEl) return;
  const li = document.createElement('li');
  li.className = 'feed-item';
  const iconSpan = document.createElement('span');
  iconSpan.className = 'feed-item-icon';
  iconSpan.textContent = icon;
  const textSpan = document.createElement('span');
  textSpan.className = 'feed-item-text';
  textSpan.textContent = text;
  li.appendChild(iconSpan);
  li.appendChild(textSpan);
  feedListEl.prepend(li);
  while (feedListEl.children.length > 12) {
    feedListEl.removeChild(feedListEl.lastChild);
  }
}

// ---------------------------------------------------------------------------
// Message banner
// ---------------------------------------------------------------------------

let bannerTimer = null;
function showBanner(text, tone = 'neutral') {
  const el = document.getElementById('messageBanner');
  if (!el) return;
  el.textContent = text;
  el.className = 'message-banner message-banner--show message-banner--' + tone;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    el.classList.remove('message-banner--show');
  }, 1600);
}

// ---------------------------------------------------------------------------
// Brain Rot Meter
// ---------------------------------------------------------------------------

function renderMeter() {
   const rank = Stats.getRank(stats.brainRotXP);

   meterFillEl.style.width = `${Math.round(rank.progress * 100)}%`;
   meterPctEl.textContent = `${Math.round(rank.progress * 100)}%`;
   rankLabelEl.textContent = `LEVEL ${rank.index + 1}: ${rank.name.toUpperCase()}`;

   return rank;
}

// ---------------------------------------------------------------------------
// Stats + Achievements panels
// ---------------------------------------------------------------------------

function renderStatsPanel() {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  set('statGamesPlayed', stats.gamesPlayed);
  set('statWins', stats.wins);
  set('statLosses', stats.losses);
  set('statWinPct', Stats.winPercent(stats) + '%');
  set('statCurrentStreak', stats.currentStreak);
  set('statBestStreak', stats.bestStreak);
  set('statAvgGuesses', Stats.averageGuesses(stats));
  set('statFastest', Stats.formatMs(stats.fastestSolveMs));
  set('statLongest', Stats.formatMs(stats.longestSolveMs));
  streakEl.textContent = stats.currentStreak;
}

function renderAchievementsPanel() {
  const grid = document.getElementById('achievementsGrid');
  if (!grid) return;
  const unlocked = Achievements.getUnlockedIds();
  grid.innerHTML = '';
  Achievements.ACHIEVEMENTS.forEach(a => {
    const isUnlocked = unlocked.has(a.id);
    const card = document.createElement('div');
    card.className = 'achievement-card' + (isUnlocked ? ' achievement-card--unlocked' : '');
    card.title = a.desc;
    card.innerHTML = `
      <span class="achievement-icon">${isUnlocked ? a.icon : '🔒'}</span>
      <span class="achievement-name">${a.name}</span>
    `;
    grid.appendChild(card);
  });
}

let achievementQueue = [];
let achievementShowing = false;
function queueAchievements(list) {
  achievementQueue.push(...list);
  processAchievementQueue();
}
function processAchievementQueue() {
  if (achievementShowing || achievementQueue.length === 0) return;
  achievementShowing = true;
  const a = achievementQueue.shift();
  const popup = document.getElementById('achievementPopup');
  popup.querySelector('.achievement-popup-icon').textContent = a.icon;
  popup.querySelector('.achievement-popup-name').textContent = a.name;
  popup.querySelector('.achievement-popup-desc').textContent = a.desc;
  popup.classList.add('achievement-popup--show');
  GameAudio.playSound('achievement');
  setTimeout(() => {
    popup.classList.remove('achievement-popup--show');
    achievementShowing = false;
    setTimeout(processAchievementQueue, 400);
  }, 3200);
}

// ---------------------------------------------------------------------------
// Effects: confetti / shake / flash
// ---------------------------------------------------------------------------

function screenShake() {
  if (reducedMotion) return;
  const app = document.getElementById('appRoot');
  app.classList.remove('screen-shake');
  void app.offsetWidth;
  app.classList.add('screen-shake');
  GameAudio.playSound('shake');
}

function screenFlash() {
  const flash = document.getElementById('screenFlash');
  if (!flash || reducedMotion) return;
  flash.classList.remove('screen-flash--active');
  void flash.offsetWidth;
  flash.classList.add('screen-flash--active');
}

function launchConfetti() {
  if (reducedMotion) return;
  const layer = document.getElementById('confettiLayer');
  if (!layer) return;
  const colors = ['#39ff6a', '#2ee6d6', '#b14aff', '#ff4ecd', '#ffe93a'];
  const count = 90;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
    piece.style.animationDelay = Math.random() * 0.4 + 's';
    piece.style.setProperty('--drift', (Math.random() * 2 - 1) * 120 + 'px');
    layer.appendChild(piece);
    setTimeout(() => piece.remove(), 4200);
  }
}
//--------------------------------------------------------------------
// damageTile(tile)
//--------------------------------------------------------------------
function damageTile(tile) { 

  

    boardDamage++; 

  

    const crack = tile.querySelector(".tile-crack"); 

  

    const level = Math.min(boardDamage, 3); 

  

    crack.style.backgroundImage = `url(${crackImages[level - 1]})`; 

 

    crack.style.transform = `rotate(${Math.floor(Math.random() * 360)}deg)`; 

  

    crack.classList.remove("animate"); 

    tile.classList.remove("impact"); 

  

    void crack.offsetWidth; 

  

    crack.classList.add("animate"); 

    tile.classList.add("impact"); 

  

    spawnDebris(tile); 

} 

  // Optional crack sound
  // GameAudio.playSound("crack");


//----------------------------------------------------------------------------
// Spawn Debris
//----------------------------------------------------------------------------
function spawnDebris(tile) {

  for (let i = 0; i < 4; i++) {

    const p = document.createElement("span");

    p.className = "particle";

    p.style.left = "50%";
    p.style.top = "50%";

    p.style.setProperty (
        "--x",
        `{Math.random() * 24 -12}px`
    );

    p.style.setProperty(
      "--y",
      `${Math.random() * 24 - 12}px`
    );

    tile.appendChild(p);

    setTimeout(() => {
      p.remove();
    }, 350);
  }
}

// ---------------------------------------------------------------------------
// Share
// ---------------------------------------------------------------------------

function buildShareText() {
  const rank = Stats.getRank(stats.brainRotXP);
  const emojiMap = { correct: '🟩', present: '🟨', absent: '⬛' };
  const lines = state.guesses.map(g => g.result.map(r => emojiMap[r]).join(''));
  const guessCount = state.won ? state.guesses.length : 'X';
  const header =
    state.mode === 'daily'
      ? `BrainRotle #${Daily.getPuzzleNumber()} ${guessCount}/${MAX_GUESSES}`
      : `BrainRotle (Infinite) ${guessCount}/${MAX_GUESSES}`;
  return `${header}\n${rank.name} 🧠\n\n${lines.join('\n')}`;
}

async function shareResult() {
  const text = buildShareText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showBanner('Copied to clipboard!', 'good');
    } else {
      throw new Error('no clipboard api');
    }
  } catch (e) {
    // Fallback: show it in a prompt-like alert so it can still be copied manually.
    window.prompt('Copy your result:', text);
  }
}

// ---------------------------------------------------------------------------
// End of game
// ---------------------------------------------------------------------------

function showEndOverlay() {
  const overlay = endOverlayEl;
  const titleEl = overlay.querySelector('.end-title');
  const subEl = overlay.querySelector('.end-sub');
  const wordEl = overlay.querySelector('.end-word');

  if (state.won) {
    titleEl.textContent = Messages.pickRandom(Messages.WIN_MESSAGES);
    titleEl.className = 'end-title end-title--win';
    subEl.textContent = `Solved in ${state.guesses.length}/${MAX_GUESSES} guesses.`;
  } else {
    titleEl.textContent = Messages.pickRandom(Messages.LOSE_MESSAGES);
    titleEl.className = 'end-title end-title--lose';
    subEl.textContent = 'Better luck next time.';
  }
  wordEl.textContent = state.answer.toUpperCase();
  overlay.classList.add('end-overlay--show');
}

function hideEndOverlay() {
  endOverlayEl.classList.remove('end-overlay--show');
}

function endGame(won) {
  state.gameOver = true;
  state.won = won;
  inputLocked = true;
  const solveMs = state.startTime ? Date.now() - state.startTime : 0;
  const guessCount = state.guesses.length;

  stats = Stats.recordGame(stats, won, guessCount, solveMs);
  const rank = renderMeter();
  renderStatsPanel();

  const newly = Achievements.recordGameResult(stats, {
    won,
    guessCount,
    isDaily: state.mode === 'daily',
    rankName: rank.name,
  });
  renderAchievementsPanel();
  queueAchievements(newly);

  saveGame();

  if (won) {
    Brain.celebrate();
    GameAudio.playSound('win');
    GameAudio.playSound('vineBoom');
    launchConfetti();
    screenFlash();
    pushFeedback(`${Messages.pickRandom(Messages.WIN_MESSAGES)} Solved in ${guessCount}/${MAX_GUESSES}.`, 'win');
  } else {
    Brain.mourn();
    GameAudio.playSound('lose');
    GameAudio.playSound('bruh');
    screenShake();
    pushFeedback(`${Messages.pickRandom(Messages.LOSE_MESSAGES)} It was "${state.answer.toUpperCase()}".`, 'lose');
  }

  setTimeout(showEndOverlay, won ? 900 : 700);
}

// ---------------------------------------------------------------------------
// Guess submission
// ---------------------------------------------------------------------------

function shakeRow(rowIndex) {
  const row = boardEl.querySelector(`.board-row[data-row="${rowIndex}"]`);
  if (!row) return;
  row.classList.remove('board-row--shake');
  void row.offsetWidth;
  row.classList.add('board-row--shake');
  GameAudio.playSound('shake');
}

function revealRow(rowIndex, result, callback) {
  const flipDuration = reducedMotion ? 0 : 480;
  const stagger = reducedMotion ? 0 : 260;
  for (let c = 0; c < WORD_LEN; c++) {
    const tile = tileAt(rowIndex, c);
    const delay = c * stagger;
    setTimeout(() => {
      tile.classList.add('tile--flipping');
      GameAudio.playSound('flip');
      setTimeout(() => { 

  

    tile.classList.add(`tile--${result[c]}`); 

  

    if (result[c] === 'correct') { 

        GameAudio.playSound('success'); 

    } 

  

    // Damage gray tiles 

    if (result[c] === 'absent') { 

        damageTile(tile); 

    } 

  

}, flipDuration / 2); 
      setTimeout(() => {
        tile.classList.remove('tile--flipping');
        tile.classList.add('tile--revealed');
      }, flipDuration);
    }, delay);
  }
  const totalTime = (WORD_LEN - 1) * stagger + flipDuration + 60;
  setTimeout(callback, totalTime);
}

function submitGuess() {
  if (inputLocked || state.gameOver) return;
  const guess = state.currentGuess.toLowerCase();

  if (guess.length !== WORD_LEN) {
    shakeRow(state.guesses.length);
    showBanner('Not enough letters', 'bad');
    return;
  }
  if (!Words.isValidGuess(guess)) {
    shakeRow(state.guesses.length);
    showBanner('Not in word list', 'bad');
    return;
  }

  if (state.startTime === null) state.startTime = Date.now();

  const result = evaluateGuess(guess, state.answer);
  const rowIndex = state.guesses.length;
  state.guesses.push({ word: guess, result });
  state.currentGuess = '';
  inputLocked = true;

  const greenCount = result.filter(r => r === 'correct').length;
  const won = greenCount === WORD_LEN;

  revealRow(rowIndex, result, () => {
    result.forEach((r, i) => Keyboard.setKeyStatus(guess[i], r));
    saveGame();

    if (won) {
      inputLocked = false;
      endGame(true);
      return;
    }

    Brain.reactToGuess(greenCount);
    const reaction = Messages.reactionForGreens(greenCount);
    const tone = greenCount >= 4 ? 'good' : greenCount >= 2 ? 'mid' : 'bad';
    showBanner(reaction, tone);
    pushFeedback(reaction, tone);

    if (rowIndex + 1 >= MAX_GUESSES) {
      endGame(false);
    } else {
      inputLocked = false;
    }
  });
}

// ---------------------------------------------------------------------------
// Input handling
// ---------------------------------------------------------------------------

function typeLetter(letter) {
  if (inputLocked || state.gameOver) return;
  if (state.currentGuess.length >= WORD_LEN) return;
  GameAudio.unlockAudio();
  state.currentGuess += letter.toLowerCase();
  const row = state.guesses.length;
  const col = state.currentGuess.length - 1;
  const tile = tileAt(row, col);
  tile.textContent = letter.toUpperCase();
  tile.classList.add('tile--filled', 'tile--pop');
  setTimeout(() => tile.classList.remove('tile--pop'), 140);
  GameAudio.playSound('type');
  saveGame();
}

function backspace() {
  if (inputLocked || state.gameOver) return;
  if (state.currentGuess.length === 0) return;
  const row = state.guesses.length;
  const col = state.currentGuess.length - 1;
  const tile = tileAt(row, col);
  tile.textContent = '';
  tile.classList.remove('tile--filled');
  state.currentGuess = state.currentGuess.slice(0, -1);
  saveGame();
}

function handleKey(key) {
  Keyboard.pressAnimation(key);
  if (key === 'ENTER') {
    submitGuess();
  } else if (key === 'BACKSPACE') {
    backspace();
  } else if (/^[A-Z]$/.test(key)) {
    typeLetter(key);
  }
}

function attachPhysicalKeyboard() {
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const overlay = endOverlayEl;
    if (overlay.classList.contains('end-overlay--show')) return;
    const key = e.key.toUpperCase();
    if (key === 'ENTER') handleKey('ENTER');
    else if (key === 'BACKSPACE') handleKey('BACKSPACE');
    else if (/^[A-Z]$/.test(key)) handleKey(key);
  });
}

// ---------------------------------------------------------------------------
// Mode switching
// ---------------------------------------------------------------------------

function startGame(mode, forceNew = false) { 

  

    const saved = forceNew ? null : loadSavedGame(mode); 

  

    if (saved) { 

  

        if ( 

            mode === "daily" && 

            saved.dateString !== Daily.todayDateString() 

        ) { 

  

            state = newState("daily"); 

  

        } else { 

  

            state = saved; 

  

        } 

  

    } else { 

  

        state = newState(mode); 

  

    } 

  

    inputLocked = false; 

  

    Brain.resetMood(); 

    boardDamage = 0;

    renderBoardFromState(); 

  

    saveGame(); 

  

    updateModeTabs(); 

  

    if (state.gameOver) { 

        inputLocked = true; 

        setTimeout(showEndOverlay, 300); 

    } 

  

} 

function updateModeTabs() {
  document.getElementById('tabDaily').classList.toggle('mode-tab--active', state.mode === 'daily');
  document.getElementById('tabInfinite').classList.toggle('mode-tab--active', state.mode === 'infinite');
  document.getElementById('puzzleNumber').textContent =
    state.mode === 'daily' ? `#${Daily.getPuzzleNumber()}` : '∞';
  document.getElementById('newInfiniteBtn').style.display =
    state.mode === 'infinite' ? 'inline-flex' : 'none';
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

function init() {
  boardEl = document.getElementById('board');
  feedListEl = document.getElementById('feedList');
  endOverlayEl = document.getElementById('endOverlay');
  meterFillEl = document.getElementById('meterFill');
  meterPctEl = document.getElementById('meterPercent');
  rankLabelEl = document.getElementById('rankLabel');
  streakEl = document.getElementById('streakCount');

  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  GameAudio.loadMutePref();
  updateMuteButton();

  Brain.initBrain(document.getElementById('brainMascot'));
  Keyboard.buildKeyboard(document.getElementById('keyboard'), handleKey);
  attachPhysicalKeyboard();

  renderMeter();
  renderStatsPanel();
  renderAchievementsPanel();

  document.getElementById('tabDaily').addEventListener('click', () => startGame('daily'));
  document.getElementById('tabInfinite').addEventListener('click', () => startGame('infinite'));
  document.getElementById('newInfiniteBtn').addEventListener('click', () => startGame('infinite', true));
  document.getElementById('playAgainBtn').addEventListener('click', () => {
    hideEndOverlay();
    if (state.mode === 'infinite') startGame('infinite', true);
  });
  document.getElementById('closeEndBtn').addEventListener('click', hideEndOverlay);
  document.getElementById('shareBtn').addEventListener('click', shareResult);
  document.getElementById('muteBtn').addEventListener('click', () => {
    GameAudio.setMuted(!GameAudio.isMuted());
    updateMuteButton();
  });
  document.getElementById('rulesBtn').addEventListener('click', () => {
    document.getElementById('rulesModal').classList.add('rules-modal--show');
  });
  document.getElementById('closeRulesBtn').addEventListener('click', () => {
    document.getElementById('rulesModal').classList.remove('rules-modal--show');
  });

  const savedDaily = loadSavedGame("daily");
  const savedInfinite = loadSavedGame ("infinite");
   // Always state on Daily Mode
   startGame("daily");
}

/** Auto-opens the How to Play modal the very first time someone opens the game. */
function maybeShowFirstVisitRules() {
  const SEEN_KEY = 'brainrotle_seen_intro';
  try {
    if (localStorage.getItem(SEEN_KEY)) return;
    localStorage.setItem(SEEN_KEY, '1');
  } catch (e) {
    // If storage isn't available we can't remember we've shown it, so just
    // show it this once rather than risk annoying repeat popups.
  }
  document.getElementById('rulesModal').classList.add('rules-modal--show');
}

function updateMuteButton() {
  const btn = document.getElementById('muteBtn');
  if (!btn) return;
  btn.textContent = GameAudio.isMuted() ? '🔇' : '🔊';
  btn.setAttribute('aria-label', GameAudio.isMuted() ? 'Unmute sound' : 'Mute sound');
}

document.addEventListener('DOMContentLoaded', init);
