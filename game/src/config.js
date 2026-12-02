// Every tuning number and colour in one place. The playfield is a fixed 1280x800
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 800 };

/** A game is this many rounds; the best chain across them is the headline. */
export const ROUNDS = 3;
/** Wrong guesses before a round ends. */
export const STRIKES = 3;
/** Hints per round, and snips (undo one grow) per round. */
export const HINTS_PER_ROUND = 3;
export const SNIPS_PER_ROUND = 1;
/** Points for growing to a word of length L: L * POINTS_PER_LETTER. */
export const POINTS_PER_LETTER = 10;
/** Bonus for reaching the round's par (its longest possible chain). */
export const PERFECT_BONUS = 100;
/** A starting letter is only used when its longest chain reaches this length. */
export const MIN_PAR = 6;
/** Letters the game may start a round from (each has a long chain to find). */
export const STARTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'w'];

export const PALETTE = {
  paper: '#f6f1e3',
  paperDark: '#e9e0c8',
  ink: '#22301f',
  muted: '#6d7059',
  leaf: '#2f7d46',
  leafDark: '#1e5c33',
  sprout: '#7dc383',
  gold: '#d9a441',
  goldSoft: '#f2d38a',
  bad: '#b3402e',
  badSoft: '#f3d2cb',
  goodSoft: '#d8ecd4',
  panel: '#fffdf4',
  line: '#c9bd97',
  tile: '#fffdf4',
  tileEdge: '#2f7d46',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'grow-a-word.best';
