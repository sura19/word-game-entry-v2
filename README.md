# LETTER THIEF v2 — make.fun entry

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry-v2/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry-v2/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Spell a word. Lose a letter. Steal it back — for real this time.**

LETTER THIEF v2 is a small, complete word game with one twist that now
actually plays: every word you spell feeds the thief. He steals your
highest-value letter and holds it for a **ransom** — the points of the word
that lost it. Your next word must use the stolen letter, and if it beats the
ransom, the letter is **won back** (+6 reclaim bonus, +12 then +18 as your
streak grows). Fall short and the letter stays in his pouch, the streak
breaks, and the pouch grows.

## What's new in v2 (vs v1)

- **RECLAIM is a real mechanic now.** In v1 the tagline promised "steal it
  back" but a letter could never come back. In v2 beating the ransom wins
  the letter back, visibly, with a bonus.
- **Reclaim streak.** Consecutive won-back letters pay +6, +12, +18.
- **Bounty each round.** A target word length per round, worth +8.
- **Final Heist.** Round 7 doubles every point.
- **Live score preview.** Every tile click shows the word's maths and
  whether it beats the ransom — feedback on every move, not just on submit.
- **Steal card with a full breakdown.** Letters + length + bounty +
  reclaim, and the verdict in plain words.
- **Screens that fill the frame.** v1 left a third of every screenshot
  empty; v2 layouts use the whole 1280×720 frame.

## How to play

1. Click tiles (or type letters) to spell a word of 3 or more letters.
2. Press ENTER to submit. Real words only — the dictionary decides.
3. The thief steals your best letter and sets its ransom.
4. Your next word MUST use the stolen letter — beat the ransom to win it
   back. 7 rounds — outsmart him!

Long words score more: letter values plus a length bonus, plus the round
bounty. The rack is always built around real words, so a word is always
possible — even the one the thief demands.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network, no build step. Keyboard: type letters, ENTER submits,
BACKSPACE undoes, S shuffles, ESC clears.

Deterministic screenshot scenes: `?shot=howto|play|steal|end&seed=N`.

## Files

- `game/` — the game: `index.html`, `style.css`, `src/` (one file, one job:
  `rng.js`, `words.js`, `thief.js`, `render.js`, `input.js`, `shots.js`,
  `main.js`)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  dossier library (`vendor/makefun-game.ts`, unchanged)
- `screenshots/` — 4 real renders of the game in a browser
