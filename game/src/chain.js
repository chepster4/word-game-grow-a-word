// Grow-a-Word: the rules. One round starts from a single letter. Each turn the
// player adds one letter to the FRONT or the BACK of the current word; the result
// must be a real English word from the dictionary. A good grow lengthens the chain
// and scores; a word that is not in the dictionary is a strike (three end the
// round). A round also ends when no letter can grow the word any further (a dead
// end) or when the player gives up. The par is the longest chain the starting
// letter can ever reach; matching it pays a perfect bonus.
//
// The chain is the whole game: there is no hidden state. Every rule above is
// shown on the title screen, and every move answers in plain words.

import {
  HINTS_PER_ROUND,
  MIN_PAR,
  PERFECT_BONUS,
  POINTS_PER_LETTER,
  ROUNDS,
  SNIPS_PER_ROUND,
  STARTERS,
  STRIKES,
} from './config.js';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Every one-letter grow of `word` that is a real word: { word, side, letter }. */
export function growOptions(words, word) {
  const found = [];
  for (const letter of LETTERS) {
    if (words.has(letter + word)) found.push({ word: letter + word, side: 'front', letter });
    if (words.has(word + letter)) found.push({ word: word + letter, side: 'back', letter });
  }
  return found;
}

/**
 * The longest chain any player could grow from `word`, counted in words beyond
 * `word` itself. Lengths only grow, so the search cannot loop; the memo makes
 * it cheap enough to run when a round starts.
 */
export function longestChainFrom(words, word, memo = new Map()) {
  if (memo.has(word)) return memo.get(word);
  let best = 0;
  for (const next of growOptions(words, word)) {
    const length = 1 + longestChainFrom(words, next.word, memo);
    if (length > best) best = length;
  }
  memo.set(word, best);
  return best;
}

export function createChainGame(random, words) {
  const memo = new Map();
  const game = {
    round: 0,
    score: 0,
    bestChain: 0,
    bestWord: '',
    rounds: [],
    word: '',
    chain: [],
    staged: '',
    strikes: 0,
    hintsLeft: HINTS_PER_ROUND,
    snipsLeft: SNIPS_PER_ROUND,
    par: 0,
    roundScore: 0,
    perfect: false,
    status: 'playing',
    endReason: '',
    message: { text: 'Type a letter, then grow it left or right.', kind: 'info' },
  };

  /** Pick a starting letter whose longest chain is worth hunting. */
  function pickStarter() {
    for (let tries = 0; tries < 40; tries += 1) {
      const letter = STARTERS[Math.floor(random() * STARTERS.length)];
      const par = 1 + longestChainFrom(words, letter, memo);
      if (par >= MIN_PAR) return { letter, par };
    }
    return { letter: 'a', par: 1 + longestChainFrom(words, 'a', memo) };
  }

  function startRound() {
    const { letter, par } = pickStarter();
    game.round += 1;
    game.word = letter;
    game.chain = [letter];
    game.staged = '';
    game.strikes = 0;
    game.hintsLeft = HINTS_PER_ROUND;
    game.snipsLeft = SNIPS_PER_ROUND;
    game.par = par;
    game.roundScore = 0;
    game.perfect = false;
    game.status = 'playing';
    game.endReason = '';
    game.message = {
      text: `Round ${game.round} of ${ROUNDS}: grow "${letter.toUpperCase()}" — par is a chain of ${par}.`,
      kind: 'info',
    };
  }

  function finishRound(reason) {
    game.endReason = reason;
    game.status = 'round-over';
    const length = game.chain.length;
    if (length > game.bestChain) {
      game.bestChain = length;
      game.bestWord = game.word;
    }
    game.rounds.push({
      start: game.chain[0],
      finalWord: game.word,
      length,
      score: game.roundScore,
      perfect: game.perfect,
      reason,
    });
    if (reason === 'dead-end') {
      game.message = { text: `DEAD END — no letter grows "${game.word.toUpperCase()}" any further!`, kind: 'bad' };
    } else if (reason === 'strikes') {
      game.message = { text: `Three strikes — the round ends at "${game.word.toUpperCase()}".`, kind: 'bad' };
    } else {
      game.message = { text: `Round banked at "${game.word.toUpperCase()}" — chain of ${length}.`, kind: 'info' };
    }
  }

  function grow(side) {
    if (game.status !== 'playing') return;
    if (!game.staged) {
      game.message = { text: 'Type a letter first — then pick FRONT or BACK.', kind: 'info' };
      return;
    }
    const candidate = side === 'front' ? game.staged + game.word : game.word + game.staged;
    if (!words.has(candidate)) {
      game.strikes += 1;
      game.staged = '';
      if (game.strikes >= STRIKES) {
        game.message = { text: `"${candidate.toUpperCase()}" is not a word — strike ${game.strikes} of ${STRIKES}.`, kind: 'bad' };
        finishRound('strikes');
      } else {
        game.message = { text: `"${candidate.toUpperCase()}" is not a word — strike ${game.strikes} of ${STRIKES}.`, kind: 'bad' };
      }
      return;
    }
    const points = candidate.length * POINTS_PER_LETTER;
    game.word = candidate;
    game.chain.push(candidate);
    game.roundScore += points;
    game.score += points;
    game.staged = '';
    const reachedPar = game.chain.length >= game.par;
    if (reachedPar && !game.perfect) {
      game.perfect = true;
      game.roundScore += PERFECT_BONUS;
      game.score += PERFECT_BONUS;
    }
    const onward = growOptions(words, game.word);
    if (onward.length === 0) {
      game.message = {
        text: `"${candidate.toUpperCase()}" ✓ +${points}${game.perfect ? ' — PERFECT CHAIN! +' + PERFECT_BONUS : ''}`,
        kind: 'good',
      };
      finishRound('dead-end');
      return;
    }
    game.message = {
      text: `"${candidate.toUpperCase()}" ✓ +${points}${game.perfect ? ' — PERFECT CHAIN! +' + PERFECT_BONUS : ''} — ${onward.length} way${onward.length === 1 ? '' : 's'} to grow.`,
      kind: 'good',
    };
  }

  /** Spend a hint: stage one letter that really grows the word, and say where it goes. */
  function hint() {
    if (game.status !== 'playing') return;
    if (game.hintsLeft <= 0) {
      game.message = { text: 'No hints left this round.', kind: 'info' };
      return;
    }
    const options = growOptions(words, game.word);
    if (options.length === 0) {
      game.message = { text: 'No hint — nothing grows this word.', kind: 'info' };
      return;
    }
    // The hint points at a grow on a longest path from here, so it never
    // steers the player into a short dead end.
    let best = options[0];
    let bestOnward = -1;
    for (const option of options) {
      const onward = longestChainFrom(words, option.word, memo);
      if (onward > bestOnward) {
        bestOnward = onward;
        best = option;
      }
    }
    game.hintsLeft -= 1;
    game.staged = best.letter;
    game.message = {
      text: `Hint: "${best.letter.toUpperCase()}" on the ${best.side.toUpperCase()} makes "${best.word.toUpperCase()}".`,
      kind: 'info',
    };
  }

  /** Spend a snip: undo the last grow (and its points) to try another branch. */
  function snip() {
    if (game.status !== 'playing') return;
    if (game.snipsLeft <= 0) {
      game.message = { text: 'No snips left this round.', kind: 'info' };
      return;
    }
    if (game.chain.length <= 1) {
      game.message = { text: 'Nothing to snip yet — grow the seed first.', kind: 'info' };
      return;
    }
    const removed = game.chain.pop();
    const refund = removed.length * POINTS_PER_LETTER;
    game.roundScore -= refund;
    game.score -= refund;
    if (game.perfect && game.chain.length < game.par) {
      game.perfect = false;
      game.roundScore -= PERFECT_BONUS;
      game.score -= PERFECT_BONUS;
    }
    game.word = game.chain[game.chain.length - 1];
    game.snipsLeft -= 1;
    game.staged = '';
    game.message = { text: `Snipped back to "${game.word.toUpperCase()}" — try another branch.`, kind: 'info' };
  }

  /** The player gives up on this round and banks what the chain earned. */
  function giveUp() {
    if (game.status === 'playing') finishRound('gave-up');
  }

  /** After a round ends: start the next round, or close the game. */
  function next() {
    if (game.status !== 'round-over') return;
    if (game.round >= ROUNDS) game.status = 'game-over';
    else startRound();
  }

  function start() {
    game.round = 0;
    game.score = 0;
    game.bestChain = 0;
    game.bestWord = '';
    game.rounds = [];
    startRound();
  }

  // The memo is shared with the screenshot autopilot, so its longest-path
  // search reuses the par computation instead of redoing it.
  return { game, memo, start, startRound, grow, hint, snip, giveUp, next };
}
