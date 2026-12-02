// Boot and the one loop: keys are read every frame, taps are mapped to the
// button under them, and the renderer paints what is there. The game moves
// between three screens: title, play and game over, with a round-over panel
// inside play between rounds.
//
// ?seed=N fixes the starting letters. ?shot=start|play|end|over (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createChainGame } from './chain.js';
import { createInput, KEY_ACTIONS } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageOverShot, stageShot } from './shots.js';
// The dictionary is imported last on purpose: the dossier lists scripts in
// load order, so the 170 KiB word list sits after the game's own code and the
// code stays inside the dossier's text cap instead of being cut out by it.
import { WORDS } from './words.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const controls = createChainGame(createRandom(seed), WORDS);
// The screenshot autopilot needs the dictionary too; the game itself never reads it.
const api = { ...controls, words: WORDS };
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = name === 'over' ? stageOverShot(api) : stageShot(name, api);
  let painted = 0;
  function paint() {
    renderer.draw(api.game, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => onTap(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();

  // Screen readers (and anyone watching the page's text) hear the screen changes
  // and each grow, strike and hint.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    controls.start();
    screen = SCREEN_PLAY;
    announce(`Playing. Round 1 of 3. Grow "${controls.game.word.toUpperCase()}" — par ${controls.game.par}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (controls.game.score > best) {
      best = controls.game.score;
      saveBest(best);
    }
    announce(`Game over. Score ${controls.game.score}. Best chain ${controls.game.bestChain}.`);
  }

  function applyKey(action) {
    const game = controls.game;
    if (action.type === KEY_ACTIONS.CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_PLAY && game.status === 'round-over') {
        if (game.round >= 3) endGame();
        else {
          controls.next();
          announce(`Round ${game.round}. Grow "${game.word.toUpperCase()}" — par ${game.par}.`);
        }
      } else if (screen === SCREEN_OVER) startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (game.status === 'round-over') return;
    if (action.type === KEY_ACTIONS.LETTER) {
      game.staged = action.letter;
      announce(`Letter ${action.letter.toUpperCase()} staged.`);
    } else if (action.type === KEY_ACTIONS.SIDE) {
      const before = game.message.text;
      controls.grow(action.side);
      if (game.message.text !== before) announce(game.message.text);
      if (game.status === 'round-over') announce(`${game.message.text} Round ${game.round} over.`);
    } else if (action.type === KEY_ACTIONS.HINT) {
      controls.hint();
      announce(game.message.text);
    } else if (action.type === KEY_ACTIONS.SNIP) {
      controls.snip();
      announce(game.message.text);
    } else if (action.type === KEY_ACTIONS.CLEAR) {
      game.staged = '';
    } else if (action.type === KEY_ACTIONS.GIVE_UP) {
      controls.giveUp();
      announce(game.message.text);
    }
  }

  function onTap(cssX, cssY) {
    // onTap already arrives in CSS pixels relative to the canvas; scale to the
    // 1280x800 logical field the renderer draws in.
    const rect = canvas.getBoundingClientRect();
    const x = (cssX / rect.width) * 1280;
    const y = (cssY / rect.height) * 800;
    const hit = renderer.hitAt(x, y);
    if (!hit) return;
    const game = controls.game;
    if (hit === 'start' && screen === SCREEN_TITLE) startGame();
    else if (hit === 'again' && screen === SCREEN_OVER) startGame();
    else if (hit === 'next' && screen === SCREEN_PLAY && game.status === 'round-over') {
      if (game.round >= 3) endGame();
      else {
        controls.next();
        announce(`Round ${game.round}. Grow "${game.word.toUpperCase()}" — par ${game.par}.`);
      }
    } else if (screen === SCREEN_PLAY && game.status === 'playing') {
      if (hit === 'front') applyKey({ type: KEY_ACTIONS.SIDE, side: 'front' });
      else if (hit === 'back') applyKey({ type: KEY_ACTIONS.SIDE, side: 'back' });
      else if (hit === 'hint') applyKey({ type: KEY_ACTIONS.HINT });
      else if (hit === 'snip') applyKey({ type: KEY_ACTIONS.SNIP });
      else if (hit === 'giveup') applyKey({ type: KEY_ACTIONS.GIVE_UP });
      else if (hit.startsWith('letter:')) applyKey({ type: KEY_ACTIONS.LETTER, letter: hit.slice(7) });
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    for (const action of input.takeKeys()) applyKey(action);
    renderer.draw(controls.game, screen, best);
  }

  // Leaving the tab keeps the game as it is: there is no timer to lose.
  announce('Grow-a-Word. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
