window.GameAudio = (function () {
/**
 * audio.js
 * ---------------------------------------------------------------------------
 * BrainRotle's sound engine.
 *
 * Every effect is synthesized live with the Web Audio API instead of loading
 * .mp3 files. Two reasons:
 *   1. It means the game has zero loading time and zero missing-asset risk.
 *   2. The classic "vine boom" / "bruh" clips are copyrighted sound
 *      recordings, so instead of shipping them we build our own stylized
 *      equivalents (a deep pitch-swept thump, a honking pitch-bent blip).
 *
 * If you'd rather use real audio files, drop them in /sounds and swap the
 * body of playSound()'s switch cases for `new Audio('sounds/x.mp3').play()`.
 * ---------------------------------------------------------------------------
 */

let ctx = null;
let masterGain = null;
let muted = false;

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.35;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Must be called from a user gesture (click/keypress) to unlock audio on mobile. */
function unlockAudio() {
  getCtx();
}

function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem('brainrotle_muted', value ? '1' : '0');
  } catch (e) {
    // Storage may be unavailable (e.g. some file:// contexts, private
    // browsing, locked-down browsers). Mute state just won't persist.
  }
}

function isMuted() {
  return muted;
}

function loadMutePref() {
  try {
    muted = localStorage.getItem('brainrotle_muted') === '1';
  } catch (e) {
    muted = false;
  }
  return muted;
}

function tone(freq, start, duration, { type = 'sine', gain = 0.5, glideTo = null, glideDur = 0 } = {}) {
  const c = getCtx();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  if (glideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(glideTo, 1),
      c.currentTime + start + glideDur
    );
  }
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + duration);
  osc.connect(g).connect(masterGain);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + duration + 0.02);
}

function noiseBurst(start, duration, { gain = 0.4, filterFreq = 1200 } = {}) {
  const c = getCtx();
  const bufferSize = c.sampleRate * duration;
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + duration);
  src.connect(filter).connect(g).connect(masterGain);
  src.start(c.currentTime + start);
}

const SOUNDS = {
  type: () => tone(420, 0, 0.05, { type: 'square', gain: 0.12 }),

  flip: () => tone(300, 0, 0.12, { type: 'triangle', gain: 0.25, glideTo: 180, glideDur: 0.1 }),

  success: () => {
    tone(523.25, 0, 0.14, { type: 'sine', gain: 0.3 });
    tone(783.99, 0.08, 0.18, { type: 'sine', gain: 0.3 });
  },

  win: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, i * 0.11, 0.3, { type: 'triangle', gain: 0.3 }));
  },

  lose: () => {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => tone(f, i * 0.14, 0.35, { type: 'sawtooth', gain: 0.18 }));
  },

  vineBoom: () => {
    tone(150, 0, 0.5, { type: 'sine', gain: 0.6, glideTo: 30, glideDur: 0.45 });
    noiseBurst(0, 0.35, { gain: 0.35, filterFreq: 300 });
  },

  bruh: () => {
    tone(220, 0, 0.28, { type: 'square', gain: 0.22, glideTo: 90, glideDur: 0.25 });
  },

  achievement: () => {
    [659.25, 830.61, 987.77].forEach((f, i) =>
      tone(f, i * 0.09, 0.22, { type: 'sine', gain: 0.28 })
    );
  },

  squish: () => {
    noiseBurst(0, 0.22, { gain: 0.3, filterFreq: 700 });
    tone(180, 0, 0.18, { type: 'sine', gain: 0.2, glideTo: 60, glideDur: 0.16 });
  },

  shake: () => {
    tone(80, 0, 0.15, { type: 'square', gain: 0.15 });
  },

  key: () => tone(600, 0, 0.04, { type: 'square', gain: 0.08 }),
};

function playSound(name) {
  if (muted) return;
  try {
    const fn = SOUNDS[name];
    if (fn) fn();
  } catch (e) {
    // Audio can fail silently (e.g. autoplay policy) — never break gameplay.
    console.warn('audio error', e);
  }
}

  return { unlockAudio, setMuted, isMuted, loadMutePref, playSound };
})();
