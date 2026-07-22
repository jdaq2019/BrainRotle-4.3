[README.md](https://github.com/user-attachments/files/30279211/README.md)
# 🧠 BrainRotle

A neon cyberpunk, Wordle-style word game built entirely out of internet
"brain rot" slang — gaming culture, TikTok, streaming, meme-speak, and Gen
Alpha vocabulary. Guess the 5-letter word in 6 tries, watch a very unwell
brain mascot react to every guess, and climb the Brain Rot Meter from
**Normie** all the way to **Skibidi God**.

Pure HTML5 / CSS3 / vanilla ES6+ JavaScript. No frameworks, no build step —
open `index.html` and play.

---

## Quick start

Just double-click `index.html`, or serve the folder locally:

```bash
# any static server works, e.g.
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080`. (A local server is only needed if you
want the offline/installable PWA features — see below. Double-clicking
`index.html` directly works fine for normal play.)

---

## Folder structure

```
BrainRotle/
├── index.html              # Layout, inline animated SVG brain mascot
├── manifest.json            # PWA manifest (installable "app" on mobile)
├── sw.js                    # Service worker — offline caching
├── css/
│   ├── style.css            # Design tokens, layout, components
│   ├── animations.css       # Every @keyframes, respects reduced-motion
│   └── mobile.css           # Responsive breakpoints
├── js/
│   ├── app.js                # Main game engine — ties everything together
│   ├── words.js              # Solution + valid-guess dictionaries
│   ├── messages.js           # 300 unique brain-rot reaction lines
│   ├── keyboard.js           # On-screen keyboard
│   ├── stats.js              # localStorage stats tracking
│   ├── achievements.js       # Achievement definitions + unlock logic
│   ├── daily.js               # Daily puzzle seeding + infinite mode
│   ├── audio.js               # Procedural sound effects (Web Audio API)
│   └── brain.js               # Brain mascot animation state machine
├── images/
│   ├── logo.svg              # Favicon / header mark
│   ├── brain.svg              # Static brain asset
│   └── slime.svg              # Reusable drip-border decoration
└── sounds/
    └── README.txt             # Why there are no .mp3 files (see below)
```

---

## How the dictionary is built

Real Wordle uses a small curated list of possible **answers** and a much
larger list of words it will **accept as a guess** (so you can type a
sensible word without it being a possible solution). BrainRotle copies that
architecture:

- **`SOLUTIONS`** — 201 hand-picked five-letter words pulled from gaming
  slang, streaming culture, TikTok/meme vocabulary, and Gen Alpha slang
  (`sigma`, `gyatt`, `fanum`, `rizzy`, `based`, `noobs`, `sussy`, `chads`,
  `weebs`, `karen`, `stonk`, `hyped`...). These are the only words that can
  ever be the answer.
- **`VALID_GUESSES`** — ~14,870 words: a standard English 5-letter word list
  unioned with every `SOLUTIONS` entry (including slang that isn't in a
  normal dictionary, like `gyatt` or `sussy`), so every solution is always
  guessable and the board never rejects a real word.

Honest note on scope: a genuine list of 2,000+ *distinct* five-letter
internet-slang words doesn't really exist — most slang isn't exactly five
letters. 201 curated brain-rot solutions plus a ~14,870-word guess pool is a
more authentic (and more fun to play) balance than padding the solution list
with filler.

Want to add more solution words? Open `js/words.js` and add lowercase
5-letter strings to the `SOLUTIONS` array — they'll automatically be added
to `VALID_GUESSES` too.

---

## Sound effects — synthesized, not sampled

Every sound (typing, tile flip, success chime, win fanfare, lose trombone,
the "boom", the "bruh", achievement sparkle, brain squish) is generated live
with the Web Audio API in `js/audio.js` — oscillators, envelopes, and
filtered noise bursts. No `.mp3` files ship with the project, so there's
zero load time and no missing-asset risk, and it sidesteps shipping
copyrighted meme sound clips. See `sounds/README.txt` for how to swap in
real audio files if you'd rather use them.

---

## Mobile: playable today, installable today, App Store later

This build is already:
- **Fully responsive** — phones, tablets, and desktop (`css/mobile.css`).
- **Installable** — `manifest.json` + `sw.js` let a phone's browser offer
  "Add to Home Screen," which gives you a standalone, offline-capable app
  icon without any app-store review. This needs the site served over
  `https://` (or `localhost`) — service workers don't run on `file://`, so
  this step is skipped automatically if you just double-click `index.html`.

When you're ready for an actual App Store / Play Store listing, the
straightforward next step is wrapping this same code with
[Capacitor](https://capacitorjs.com/) (or similar), which packages a web app
into a native shell — no rewrite required. That's a separate project phase;
happy to help with it when you get there.

---

## Deploying

This project has no build step, so any static host works. Since you're
already set up with Netlify + GitHub, the usual flow applies: push this
folder to a GitHub repo, connect it in Netlify, leave the build command
blank, and set the publish directory to the repo root.

---

## Features checklist

- Daily Mode (same word for everyone each day, deterministic by date) and
  Infinite Mode (random, avoids recent repeats)
- Animated rotten-brain mascot: floats, blinks, tracks eyes, drools slime,
  twitches, reacts to guess quality, celebrates wins, mourns losses
- Brain Rot Meter with 6 ranks (Normie → Skibidi God)
- 12 achievements with slide-in unlock popups
- Full statistics tracking (streaks, averages, fastest/longest solve) saved
  to localStorage
- 300 unique hand-written brain-rot messages across win/lose/reaction/feed
  pools
- Auto-save & resume (board, guesses, mode, stats, meter all persist)
- Animated on-screen + physical keyboard support
- Confetti, screen shake, screen flash, staggered tile-flip reveal, legendary
  rainbow win effect
- Share Result (copies an emoji grid to your clipboard, Wordle-style)
- Respects `prefers-reduced-motion`, keyboard-navigable, ARIA labels on
  interactive elements
