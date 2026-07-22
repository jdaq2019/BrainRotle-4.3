This folder is intentionally empty.

BrainRotle synthesizes every sound effect live in the browser with the Web
Audio API (see js/audio.js) instead of shipping .mp3 files. Two reasons:

1. Zero load time, zero missing-asset risk — the game is playable the
   instant index.html opens, no asset pipeline needed.
2. The "classic" vine boom / bruh clips people think of are copyrighted
   sound recordings. Rather than ship those, audio.js builds its own
   stylized equivalents (a deep pitch-swept thump for the boom, a
   pitch-bent honk for the bruh) out of oscillators and filtered noise.

If you'd rather use real audio files:
  1. Drop your files in here, e.g. boom.mp3, bruh.mp3, win.mp3, flip.mp3,
     success.mp3, lose.mp3, achievement.mp3, squish.mp3, type.mp3.
  2. Open js/audio.js and replace the body of the matching entry in the
     SOUNDS object, e.g.:

       vineBoom: () => { new Audio('sounds/boom.mp3').play(); },

  3. Keep the function signature the same (a zero-argument function) and
     everything else in the game will keep working unchanged.
