// shots.js — deterministic scenes for screenshots: ?shot=howto|play|steal|end
// with &seed=N. Every scene is built by playing the real game with a seeded
// RNG, so the screenshots are true renders of the app, reproducible from the
// URL alone. The scenes are chosen to show the v2 twist at its best: the
// play scene has a reclaim streak alive, the steal scene freezes on a letter
// actually WON BACK, and the end scene shows a full seven-round heist.
import { mulberry32 } from './rng.js';
import { TOTAL_ROUNDS, newGame, startRound, submitWord, pickLetter, currentWord, scoreWord } from './thief.js';
import { WORDS } from './words.js';

// A word the current rack can spell, honoring the thief's demanded letter.
// When `minRansomScore` is set, only words whose ransom score beats it count
// — that is how a scene plays a reclaim instead of a plain word.
function findSpellableWord(state, rng, minRansomScore) {
  const counts = {};
  for (const t of state.rack) counts[t.letter] = (counts[t.letter] ?? 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return false;
    }
    if (state.required && !word.toUpperCase().includes(state.required)) return false;
    return true;
  };
  let candidates = WORDS.filter((w) => w.length >= 4 && w.length <= 6 && canSpell(w));
  if (minRansomScore) {
    const beating = candidates.filter((w) => scoreWord(state, w).ransomScore >= minRansomScore);
    if (beating.length) candidates = beating;
  }
  if (!candidates.length) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}

// Play one round for real: pick a spellable word, submit it. Prefer a word
// that beats the ransom, so the scenes show reclaims happening.
function playOneRound(state, rng) {
  const ransom = state.required ? state.ransom : 0;
  const word = findSpellableWord(state, rng, ransom || undefined);
  if (!word) return false;
  for (const ch of word.toUpperCase()) pickLetter(state, ch);
  if (currentWord(state).toUpperCase() !== word.toUpperCase()) return false;
  return submitWord(state);
}

// Move past the steal card: next round, or the results screen.
function advanceRound(state) {
  if (state.phase !== 'steal') return false;
  if (state.round >= TOTAL_ROUNDS) {
    state.phase = 'end';
    state.steal = null;
  } else {
    state.round += 1;
    startRound(state);
  }
  return true;
}

export function applyShot(shot, seed) {
  const rng = mulberry32(seed);
  const state = newGame(rng);

  if (shot === 'howto') {
    state.phase = 'howto';
    return state;
  }

  // Every other scene plays the first two rounds for real, reclaiming the
  // stolen letter both times so the streak is alive in the later scenes.
  state.phase = 'play';
  for (let r = 0; r < 2; r++) {
    if (!playOneRound(state, rng)) break;
    advanceRound(state);
  }

  if (shot === 'play') {
    // Round 3 in progress: a word half-built, so the display shows a word
    // being formed, with the live score preview to match. Prefer a 5-6
    // letter word so the partial word is genuinely unfinished.
    let word = null;
    for (let i = 0; i < 10 && !word; i++) {
      const cand = findSpellableWord(state, rng);
      if (cand && cand.length >= 5) word = cand;
    }
    if (!word) word = findSpellableWord(state, rng);
    if (word) {
      const partial = word.toUpperCase().slice(0, 4);
      for (const ch of partial) pickLetter(state, ch);
    }
    state.phase = 'play';
    return state;
  }

  if (shot === 'steal') {
    // Round 3: submit a word that beats the ransom and freeze on the steal
    // card showing the letter WON BACK — the moment the game is named for.
    // A single seed is not guaranteed a reclaim on round 3, so try sibling
    // seeds (derived from the same seed, still deterministic) until one
    // reclaims; the first fully played attempt is the fallback if none does.
    let fallback = null;
    for (let attempt = 0; attempt < 30; attempt++) {
      const rng2 = mulberry32(seed * 1000 + attempt);
      const trial = newGame(rng2);
      trial.phase = 'play';
      let ok = true;
      for (let r = 0; r < 2; r++) {
        if (!playOneRound(trial, rng2)) { ok = false; break; }
        advanceRound(trial);
      }
      if (!ok) continue;
      const word = findSpellableWord(trial, rng2, trial.required ? trial.ransom : undefined);
      if (!word) continue;
      for (const ch of word.toUpperCase()) pickLetter(trial, ch);
      if (!submitWord(trial)) continue;
      if (!fallback) fallback = trial;
      if (trial.steal && trial.steal.reclaimed) return trial;
    }
    return fallback || state;
  }

  if (shot === 'end') {
    // Play the game out to the results screen.
    let guard = 0;
    while (state.phase !== 'end' && guard < 20) {
      guard += 1;
      if (state.phase === 'play') {
        if (!playOneRound(state, rng)) break;
      } else if (state.phase === 'steal') {
        advanceRound(state);
      } else {
        break;
      }
    }
    return state;
  }

  state.phase = 'howto';
  return state;
}
