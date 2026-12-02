// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game, steered by a simple autopilot (grow the letter
// that keeps the most doors open), so the frame is what a short game really looks
// like and the same seed always gives the same frame.

import { growOptions, longestChainFrom } from './chain.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * The grow on a longest path from `word`: the move a player hunting the par
 * would make. Null when the word is a dead end.
 */
function bestGrow(api, word) {
  const options = growOptions(api.words, word);
  if (options.length === 0) return null;
  let best = options[0];
  let bestLength = -1;
  for (const option of options) {
    const length = longestChainFrom(api.words, option.word, api.memo);
    if (length > bestLength) {
      bestLength = length;
      best = option;
    }
  }
  return best;
}

function growSteps(api, count) {
  for (let i = 0; i < count; i += 1) {
    const next = bestGrow(api, api.game.word);
    if (!next) return false;
    api.game.staged = next.letter;
    api.grow(next.side);
    if (api.game.status !== 'playing') return false;
  }
  return true;
}

/**
 * Set `api` (the chain game's controls) to the named scene and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, api) {
  api.start();
  if (name !== 'play' && name !== 'end') {
    // The title screen: a fresh game behind it, unplayed.
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-round: five good grows in, feedback on the last one readable.
    growSteps(api, 5);
    return { screen: SCREEN_PLAY, best: api.game.score };
  }
  // End of a round: grow to the seed's par, then guess three wrong words.
  growSteps(api, 12);
  if (api.game.status === 'playing') {
    const wrong = ['z', 'q', 'x'].find((letter) => !api.words.has(letter + api.game.word) && !api.words.has(api.game.word + letter));
    for (let i = 0; i < 3 && api.game.status === 'playing'; i += 1) {
      api.game.staged = wrong ?? 'z';
      api.grow('back');
    }
  }
  if (api.game.status === 'round-over') return { screen: SCREEN_PLAY, best: api.game.score };
  api.giveUp();
  return { screen: SCREEN_PLAY, best: api.game.score };
}

/**
 * The game-over scene: all three rounds played out on their longest paths.
 * (Kept separate from 'end' so the dossier keeps a round-over frame as well.)
 */
export function stageOverShot(api) {
  api.start();
  for (let round = 0; round < 3; round += 1) {
    growSteps(api, 12);
    if (api.game.status === 'playing') api.giveUp();
    api.next();
  }
  return { screen: SCREEN_OVER, best: api.game.score };
}
