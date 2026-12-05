// thief.js — the rules of LETTER THIEF v2: the state, the rack, the scoring,
// and the thief himself. One file, one job: what the game IS, not how it looks.
//
// The twist, in one line: every word you spell feeds the thief — he steals
// your best letter, and your next word must win it back.
//   - 7 rounds, one word per round, a rack of 9 tiles each round.
//   - Round 1 is free. From round 2 the word MUST contain the stolen letter.
//   - NEW in v2 — the RANSOM: the stolen letter is held for the points of the
//     word that lost it. Beat the ransom with your next word and the letter
//     is WON BACK (+ reclaim bonus); fall short and it stays in his pouch.
//   - NEW in v2 — RECLAIM STREAK: consecutive won-back letters pay +6, then
//     +12, then +18. One failed reclaim breaks the streak.
//   - NEW in v2 — BOUNTY: each round names a target word length; reach it
//     and the word earns +8.
//   - NEW in v2 — the FINAL HEIST: round 7 doubles every point the word earns.
//   - The rack is always built around real words from the dictionary, so a
//     word is always possible — even the one the thief demands.
import { WORDS, WORD_COUNT, LETTER_VALUES, isWord, wordScoreParts, bestLetter } from './words.js';
import { pickFrom, shuffled } from './rng.js';

export const TOTAL_ROUNDS = 7;
export const RACK_SIZE = 9;
export const MIN_WORD = 3;
export const BOUNTY_POINTS = 8;
export const RECLAIM_STEP = 6;
export const RECLAIM_MAX_STEP = 3;

// The bounty target length for each round (round 1 first).
export const BOUNTY_TARGETS = [5, 5, 6, 5, 6, 7, 6];

// Letters the filler draws from, weighted like a Scrabble bag: vowels are common.
const FILLER_POOL = 'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export function newGame(rng) {
  const state = {
    rng,
    phase: 'howto', // howto | play | steal | end
    round: 1,
    score: 0,
    rack: [], // [{ letter, value, picked }]
    picked: [], // rack indexes, in the order the player picked them
    required: null, // the letter the thief demands this round (null in round 1)
    ransom: 0, // points the next word must reach to win the demanded letter back
    bounty: BOUNTY_TARGETS[0], // target word length this round, worth +8
    pouch: [], // [{ letter, ransom, round }] letters the thief still holds
    wonBack: [], // [{ letter, round }] letters won back from the thief
    history: [], // [{ round, word, points, reclaimed, parts }]
    bestWord: null, // { word, points }
    streak: 0, // consecutive letters won back
    bestStreak: 0,
    feedback: { kind: 'info', text: 'Spell a word from the tiles — then press ENTER.' },
    steal: null, // { letter, word, points, parts, reclaimed, reclaimBonus, kept } while the steal card shows
  };
  startRound(state);
  return state;
}

// The word the player has built so far, as a string.
export function currentWord(state) {
  return state.picked.map((i) => state.rack[i].letter).join('');
}

// How much the next reclaim is worth at the current streak:
// first reclaim +6, second in a row +12, third and beyond +18.
export function reclaimBonusFor(streak) {
  return RECLAIM_STEP * Math.min(streak + 1, RECLAIM_MAX_STEP);
}

// Build a rack of 9 tiles. It is always built around real words from the
// dictionary, and from round 2 it always contains the demanded letter, so the
// player can always answer the thief.
export function buildRack(rng, required) {
  const seedWords = WORDS.filter((w) => w.length >= 3 && w.length <= 5);
  let first;
  if (required) {
    const holding = seedWords.filter((w) => w.includes(required.toLowerCase()));
    first = pickFrom(rng, holding.length ? holding : seedWords);
  } else {
    first = pickFrom(rng, seedWords);
  }
  const second = pickFrom(rng, seedWords.filter((w) => w !== first));
  let letters = shuffled(rng, (first + second).split('')).slice(0, RACK_SIZE);
  while (letters.length < RACK_SIZE) {
    letters.push(FILLER_POOL[Math.floor(rng() * FILLER_POOL.length)]);
  }
  // The dictionary keeps words lowercase; the rack plays in uppercase, so
  // letter values and typed keys match the tiles exactly.
  letters = shuffled(rng, letters.map((l) => l.toUpperCase()));
  // Guarantee the demanded letter is on the rack, even if the seeds missed it.
  if (required && !letters.includes(required)) {
    const swapAt = Math.floor(rng() * letters.length);
    letters[swapAt] = required;
  }
  return letters.map((letter) => ({ letter, value: LETTER_VALUES[letter] ?? 1, picked: false }));
}

export function startRound(state) {
  state.rack = buildRack(state.rng, state.required);
  state.picked = [];
  state.phase = 'play';
  state.steal = null;
  state.bounty = BOUNTY_TARGETS[state.round - 1];
  if (state.round === 1) {
    state.feedback = { kind: 'info', text: 'Round 1 is free — spell any word of 3 or more letters.' };
  } else {
    state.feedback = {
      kind: 'info',
      text: `The thief demands ${state.required} — beat the ransom of ${state.ransom} to win it back!`,
    };
  }
}

export function pickTile(state, index) {
  const tile = state.rack[index];
  if (!tile || tile.picked || state.phase !== 'play') return false;
  tile.picked = true;
  state.picked.push(index);
  return true;
}

export function pickLetter(state, letter) {
  const upper = letter.toUpperCase();
  const index = state.rack.findIndex((t) => !t.picked && t.letter === upper);
  if (index === -1) return false;
  return pickTile(state, index);
}

export function unpickTile(state, index) {
  const at = state.picked.indexOf(index);
  if (at === -1) return false;
  state.picked.splice(at, 1);
  state.rack[index].picked = false;
  return true;
}

export function unpickLast(state) {
  const last = state.picked[state.picked.length - 1];
  if (last === undefined) return false;
  return unpickTile(state, last);
}

export function clearPick(state) {
  for (const index of state.picked) state.rack[index].picked = false;
  state.picked = [];
}

export function shuffleRack(state) {
  if (state.phase !== 'play') return;
  const letters = state.rack.map((t) => t.letter);
  clearPick(state);
  state.rack = shuffled(state.rng, letters).map((letter) => ({
    letter,
    value: LETTER_VALUES[letter] ?? 1,
    picked: false,
  }));
  state.feedback = { kind: 'info', text: 'Tiles shuffled — same letters, new order.' };
}

// Score one word into its visible parts, so the player always sees the maths:
// letters + length bonus + bounty (+8 at the target length) + reclaim bonus,
// doubled on the final round.
export function scoreWord(state, word) {
  const parts = wordScoreParts(word);
  const bountyHit = word.length >= state.bounty;
  const bounty = bountyHit ? BOUNTY_POINTS : 0;
  const doubled = state.round === TOTAL_ROUNDS;
  // The ransom is judged on the word's own points before the reclaim bonus
  // (doubled on the final round) — the same number the player sees, minus
  // the bonus that winning the ransom itself pays.
  const ransomScore = (parts.subtotal + bounty) * (doubled ? 2 : 1);
  let reclaim = 0;
  let reclaimed = false;
  if (state.required && word.includes(state.required)) {
    if (ransomScore >= state.ransom) {
      reclaimed = true;
      reclaim = reclaimBonusFor(state.streak);
    }
  }
  const total = ransomScore + reclaim * (doubled ? 2 : 1);
  return { ...parts, bounty, bountyHit, reclaim, reclaimed, doubled, ransomScore, total };
}

// Submit the word the player built. Returns true when the word was accepted.
export function submitWord(state) {
  if (state.phase !== 'play') return false;
  const word = currentWord(state);
  if (word.length < MIN_WORD) {
    state.feedback = { kind: 'bad', text: 'Too short — words need 3 or more letters.' };
    return false;
  }
  if (state.required && !word.includes(state.required)) {
    state.feedback = {
      kind: 'bad',
      text: `The thief demands the letter ${state.required} — use it in your word!`,
    };
    return false;
  }
  if (!isWord(word)) {
    state.feedback = { kind: 'bad', text: `"${word}" is not in the dictionary — try again.` };
    return false;
  }
  const parts = scoreWord(state, word);
  const points = parts.total;
  // The ransom this word was answering, before it becomes the next round's.
  const ransomAtStake = state.ransom;
  // The demanded letter is won back only when the ransom is beaten; the
  // thief then steals the word's best OTHER letter, so a won-back letter
  // stays won back. A failed reclaim breaks the streak and the pouch grows.
  const demanded = state.required;
  if (demanded) {
    if (parts.reclaimed) {
      const at = state.pouch.findIndex((p) => p.letter === demanded);
      if (at !== -1) state.pouch.splice(at, 1);
      state.wonBack.push({ letter: demanded, round: state.round });
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    } else {
      state.streak = 0;
    }
  }
  const stolen = bestLetter(word, demanded);
  state.score += points;
  state.history.push({ round: state.round, word, points, reclaimed: parts.reclaimed, parts });
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = { word, points };
  state.pouch.push({ letter: stolen, ransom: points, round: state.round });
  state.required = stolen;
  state.ransom = points;
  state.steal = {
    letter: stolen,
    word,
    points,
    parts,
    ransomAtStake,
    reclaimed: parts.reclaimed,
    wonBackLetter: parts.reclaimed ? demanded : null,
    reclaimBonus: parts.reclaim,
  };
  state.phase = 'steal';
  state.feedback = parts.reclaimed
    ? { kind: 'good', text: `+${points}! ${demanded} is yours again — and the thief took your ${stolen}.` }
    : { kind: 'good', text: `+${points}! The thief stole your ${stolen}.` };
  return true;
}

// After the steal card, move on: next round, or the results screen.
export function advance(state) {
  if (state.phase !== 'steal') return;
  if (state.round >= TOTAL_ROUNDS) {
    state.phase = 'end';
    state.steal = null;
    return;
  }
  state.round += 1;
  startRound(state);
}

// The rank the player earns from their final score.
export function rankFor(score) {
  if (score >= 180) return { title: 'MASTER THIEF-TAMER', note: 'The thief fears YOU now.' };
  if (score >= 140) return { title: 'WORD SHERIFF', note: 'The thief is in your pocket.' };
  if (score >= 100) return { title: 'CLEVER FOX', note: 'Quick paws, quicker words.' };
  if (score >= 60) return { title: 'APPRENTICE', note: 'The thief let you win this one.' };
  return { title: "THE THIEF'S SNACK", note: 'He ate your letters and your lunch.' };
}

// How many words the dictionary holds — quoted on the how-to screen.
export function dictionarySize() {
  return WORD_COUNT;
}
