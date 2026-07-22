window.Brain = (function () {
/**
 * brain.js
 * ---------------------------------------------------------------------------
 * Controls the animated brain mascot. The mascot is now an illustrated image
 * (images/brain.png) wrapped in .brain-art-wrap, with a green aura layer
 * behind it and a blink overlay in front. This module toggles state classes
 * on the #brainMascot root; all the actual motion (float, twitch, mood tilts,
 * aura pulse, fake blink) lives as CSS keyframes in css/animations.css.
 *
 * Because the eyes are baked into the flat artwork, we can't move individual
 * pupils anymore — the "alive" feeling now comes from the ambient float, the
 * periodic blink sweep, and occasional idle twitches instead.
 * ---------------------------------------------------------------------------
 */

let root = null;
let idleTwitchTimer = null;

const STATES = ['idle', 'excited', 'sad', 'victory', 'thinking'];

function initBrain(rootEl) {
  root = rootEl;
  setState('idle');
  startIdleTwitches();
}

function setState(state) {
  if (!root) return;
  STATES.forEach(s => root.classList.remove(`brain--${s}`));
  root.classList.add(`brain--${state}`);
  root.dataset.state = state;
}

/** Occasional random twitch class, purely cosmetic, only while idle. */
function startIdleTwitches() {
  clearInterval(idleTwitchTimer);
  idleTwitchTimer = setInterval(() => {
    if (!root || root.dataset.state !== 'idle') return;
    root.classList.add('brain--twitch-pulse');
    setTimeout(() => root && root.classList.remove('brain--twitch-pulse'), 400);
  }, 6000 + Math.random() * 4000);
}

/**
 * Called after each guess to nudge the mascot's mood based on how close
 * the guess was (number of green tiles, 0-5).
 */
function reactToGuess(greenCount) {
  if (!root) return;
  if (greenCount >= 4) {
    setState('excited');
    pulseAura();
  } else if (greenCount >= 2) {
    setState('thinking');
  } else {
    setState('idle');
  }
}

function celebrate() {
  setState('victory');
  pulseAura();
}

function mourn() {
  setState('sad');
}

function resetMood() {
  setState('idle');
}

function pulseAura() {
  if (!root) return;
  const aura = root.querySelector('.brain-aura');
  if (!aura) return;
  aura.classList.remove('aura-pulse');
  // Force reflow so the animation can restart if it's already running.
  void aura.offsetWidth;
  aura.classList.add('aura-pulse');
}

  return { initBrain, setState, reactToGuess, celebrate, mourn, resetMood };
})();
