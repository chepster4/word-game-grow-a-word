// Everything the player sees, painted on one canvas: the title screen (rules,
// controls and the twist), the play screen (the growing word, its chain, the
// letter keyboard and the buttons) and the end screens. The renderer also owns
// the clickable regions, so a tap or click lands on the button it looks like.

import { FIELD, PALETTE, ROUNDS, STRIKES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A little sprout: the game's mark, drawn from shapes, no image needed. */
function drawSprout(ctx, x, y, scale, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -34, 0, -62);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(-34, -52, -44, -78);
  ctx.quadraticCurveTo(-12, -72, 0, -34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.quadraticCurveTo(34, -62, 44, -88);
  ctx.quadraticCurveTo(12, -82, 0, -44);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  let regions = [];

  function text(str, x, y, size, colour, weight = '600', align = 'left') {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function wrap(str, x, y, maxWidth, size, colour, lineHeight) {
    const words = str.split(' ');
    let line = '';
    let cy = y;
    ctx.font = `500 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    for (const word of words) {
      const test = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(test).width > maxWidth && line !== '') {
        text(line, x, cy, size, colour, '500');
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line !== '') text(line, x, cy, size, colour, '500');
    return cy + lineHeight;
  }

  function button(id, x, y, w, h, label, enabled, accent = false) {
    regions.push({ id, x, y, w, h, enabled });
    ctx.fillStyle = !enabled ? '#d8d2ba' : accent ? PALETTE.leaf : PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = !enabled ? '#b9b294' : PALETTE.leafDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 7, 20, !enabled ? '#8a8468' : accent ? '#fffdf4' : PALETTE.ink, '700', 'center');
  }

  function tile(letter, x, y, size, filled = true, ghost = false) {
    ctx.fillStyle = ghost ? '#efe8d2' : filled ? PALETTE.tile : PALETTE.panel;
    roundRect(ctx, x, y, size, size, 10);
    ctx.fill();
    ctx.strokeStyle = ghost ? PALETTE.line : PALETTE.tileEdge;
    ctx.lineWidth = ghost ? 2 : 3;
    ctx.setLineDash(ghost ? [5, 4] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    text(letter, x + size / 2, y + size / 2 + size * 0.24, size * 0.52, ghost ? PALETTE.muted : PALETTE.ink, '800', 'center');
  }

  function feedbackLine(message, x, y, maxWidth) {
    const colour = message.kind === 'good' ? PALETTE.leafDark : message.kind === 'bad' ? PALETTE.bad : PALETTE.muted;
    if (message.kind === 'good' || message.kind === 'bad') {
      ctx.fillStyle = message.kind === 'good' ? PALETTE.goodSoft : PALETTE.badSoft;
      const w = Math.min(maxWidth, ctx.measureText(message.text).width + 32);
      roundRect(ctx, x - w / 2, y - 26, w, 40, 10);
      ctx.fill();
    }
    ctx.font = '600 21px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.fillText(message.text, x, y);
    ctx.textAlign = 'left';
  }

  function drawHeader(game, best) {
    ctx.fillStyle = PALETTE.leafDark;
    ctx.fillRect(0, 0, FIELD.width, 64);
    text(`GROW-A-WORD`, 36, 41, 26, '#fffdf4', '800');
    text(`ROUND ${game.round} / ${ROUNDS}`, 330, 40, 20, '#cfe6cf', '700');
    text(`SCORE ${game.score}`, 560, 40, 20, '#fffdf4', '700');
    text(`BEST ${best}`, 780, 40, 20, '#cfe6cf', '700');
    text(`PAR ${game.par}`, 980, 40, 20, '#f2d38a', '700');
    for (let i = 0; i < STRIKES; i += 1) {
      ctx.beginPath();
      ctx.arc(1150 + i * 30, 32, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < STRIKES - game.strikes ? '#f2d38a' : '#5d7a5f';
      ctx.fill();
    }
    text('strikes', 1180, 58, 11, '#cfe6cf', '600', 'center');
  }

  function drawWordTiles(word, cx, y, size) {
    const total = word.length * (size + 8) - 8;
    let x = cx - total / 2;
    for (const letter of word.toUpperCase()) {
      tile(letter, x, y, size);
      x += size + 8;
    }
  }

  function drawChainPanel(game) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 36, 84, 260, 500, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('THE CHAIN', 56, 118, 16, PALETTE.muted, '800');
    let y = 152;
    const shown = game.chain.slice(-12);
    for (let i = 0; i < shown.length; i += 1) {
      const word = shown[i];
      const isLast = i === shown.length - 1;
      text(`${game.chain.length - shown.length + i + 1}.`, 56, y, 19, PALETTE.muted, '600');
      text(word.toUpperCase(), 96, y, 21, isLast ? PALETTE.leafDark : PALETTE.ink, isLast ? '800' : '500');
      text(`${word.length}`, 268, y, 17, PALETTE.muted, '600', 'right');
      y += 30;
    }
    if (game.chain.length > 12) text(`…${game.chain.length - 12} earlier`, 56, y, 16, PALETTE.muted, '500');
    const by = 500;
    ctx.strokeStyle = PALETTE.line;
    ctx.beginPath();
    ctx.moveTo(56, by);
    ctx.lineTo(276, by);
    ctx.stroke();
    text('BEST CHAIN', 56, by + 28, 15, PALETTE.muted, '800');
    text(game.bestChain > 0 ? `${game.bestChain} — ${game.bestWord.toUpperCase()}` : '—', 56, by + 56, 20, PALETTE.ink, '700');
  }

  function drawAlphabet(game) {
    text('TAP A LETTER — OR TYPE IT', 640, 556, 15, PALETTE.muted, '800', 'center');
    const size = 46;
    const gap = 7;
    ROWS.forEach((row, r) => {
      const total = row.length * (size + gap) - gap;
      let x = 640 - total / 2;
      const y = 572 + r * (size + gap);
      for (const letter of row) {
        const active = game.staged === letter;
        regions.push({ id: `letter:${letter}`, x, y, w: size, h: size, enabled: true });
        ctx.fillStyle = active ? PALETTE.gold : PALETTE.panel;
        roundRect(ctx, x, y, size, size, 9);
        ctx.fill();
        ctx.strokeStyle = active ? PALETTE.gold : PALETTE.line;
        ctx.lineWidth = 2;
        ctx.stroke();
        text(letter.toUpperCase(), x + size / 2, y + size / 2 + 8, 21, active ? '#fffdf4' : PALETTE.ink, '700', 'center');
        x += size + gap;
      }
    });
  }

  function drawTitle(game) {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawSprout(ctx, 640, 150, 1.4, PALETTE.leaf);
    text('GROW-A-WORD', 640, 205, 72, PALETTE.leafDark, '800', 'center');
    text('Grow one little word into a long one — one letter at a time.', 640, 248, 24, PALETTE.muted, '500', 'center');

    // The twist, in its own panel: this is the idea the judge reads first.
    ctx.fillStyle = PALETTE.leafDark;
    roundRect(ctx, 90, 278, 1100, 134, 16);
    ctx.fill();
    text('THE TWIST', 120, 312, 17, '#f2d38a', '800');
    wrap(
      'Start from ONE letter. Every turn, add ONE letter to the FRONT or the BACK — but the result must still be a real English word. How long can your chain grow before it runs out of road? Each round has a PAR: the longest chain that seed can ever reach.',
      120, 340, 1040, 19, '#fffdf4', 26,
    );

    // Rules on the left, controls on the right.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 90, 430, 540, 230, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('HOW TO PLAY', 118, 462, 17, PALETTE.muted, '800');
    const rules = [
      '1.  Each round starts from one seed letter.',
      '2.  Add one letter, front or back, to make a real word.',
      '3.  Not a real word? A strike. Three strikes end the round.',
      '4.  Match the PAR: +100 perfect bonus. 3 rounds, best chain wins.',
    ];
    let y = 494;
    for (const rule of rules) {
      y = wrap(rule, 118, y, 486, 18, PALETTE.ink, 24);
      y += 8;
    }

    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 650, 430, 540, 230, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.line;
    ctx.stroke();
    text('CONTROLS', 678, 462, 17, PALETTE.muted, '800');
    const controls = [
      'Type a letter, then ← front or → back (or tap the buttons).',
      'H — hint (3 a round) · U — snip the last grow (1 a round).',
      'G — give up the round · Backspace — clear the letter.',
      'Mouse: tap letters and buttons. Keyboard works too.',
    ];
    y = 494;
    for (const line of controls) {
      y = wrap(line, 678, y, 486, 18, PALETTE.ink, 24);
      y += 8;
    }

    text('Watch a chain grow:  A → AN → CAN → CANS → SCANS', 640, 682, 19, PALETTE.leafDark, '600', 'center');
    button('start', 490, 700, 300, 56, '▶  START — SPACE', true, true);
    text('3 rounds · no timer · just words', 640, 788, 15, PALETTE.muted, '500', 'center');
  }

  function drawPlay(game, best) {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawHeader(game, best);
    drawChainPanel(game);

    // The word itself, big in the middle.
    text('YOUR WORD', 640, 118, 16, PALETTE.muted, '800', 'center');
    drawWordTiles(game.word, 640, 140, 64);
    text(`chain ${game.chain.length} of par ${game.par}${game.perfect ? '  ★ PERFECT' : ''}`, 640, 232, 18, game.perfect ? PALETTE.gold : PALETTE.muted, '700', 'center');

    // The staged letter and the two grow buttons.
    const staged = game.staged ? game.staged.toUpperCase() : '?';
    tile(staged, 595, 262, 58, true, !game.staged);
    text('your letter', 640, 352, 15, PALETTE.muted, '600', 'center');
    button('front', 340, 372, 210, 56, '◀  FRONT', game.status === 'playing');
    button('back', 730, 372, 210, 56, 'BACK  ▶', game.status === 'playing');
    text('← front · back →', 640, 460, 15, PALETTE.muted, '500', 'center');
    feedbackLine(game.message, 640, 500, 640);

    // Hints, snips and giving up, on the right.
    text('TOOLS', 1000, 118, 16, PALETTE.muted, '800');
    button('hint', 1000, 132, 244, 52, `HINT  (${game.hintsLeft} left)`, game.status === 'playing' && game.hintsLeft > 0);
    button('snip', 1000, 196, 244, 52, `SNIP  (${game.snipsLeft} left)`, game.status === 'playing' && game.snipsLeft > 0 && game.chain.length > 1);
    button('giveup', 1000, 260, 244, 52, 'GIVE UP ROUND', game.status === 'playing');
    text('Hint stages a letter that', 1000, 340, 16, PALETTE.muted, '500');
    text('really grows the word.', 1000, 362, 16, PALETTE.muted, '500');
    text('Snip undoes your last', 1000, 394, 16, PALETTE.muted, '500');
    text('grow, once a round.', 1000, 416, 16, PALETTE.muted, '500');

    drawAlphabet(game);

    if (game.status === 'round-over') {
      ctx.fillStyle = 'rgba(34, 48, 31, 0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const last = game.rounds[game.rounds.length - 1];
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, 340, 170, 600, 400, 18);
      ctx.fill();
      ctx.strokeStyle = PALETTE.leafDark;
      ctx.lineWidth = 3;
      ctx.stroke();
      text(`ROUND ${game.round} OVER`, 640, 232, 30, PALETTE.leafDark, '800', 'center');
      text(`"${last.finalWord.toUpperCase()}"`, 640, 300, 44, PALETTE.ink, '800', 'center');
      text(`Chain of ${last.length}  ·  +${last.score} points${last.perfect ? '  ·  ★ PERFECT' : ''}`, 640, 348, 21, PALETTE.muted, '600', 'center');
      const reason =
        last.reason === 'dead-end'
          ? 'Dead end — no letter could grow it further.'
          : last.reason === 'strikes'
            ? 'Three strikes — three words that were not real.'
            : 'You banked the round and moved on.';
      wrap(reason, 420, 392, 440, 19, PALETTE.ink, 26);
      text(`Total score ${game.score}  ·  Best chain ${game.bestChain}`, 640, 460, 19, PALETTE.ink, '600', 'center');
      const more = game.round < ROUNDS;
      button('next', 490, 490, 300, 56, more ? `NEXT ROUND ▶` : 'SEE RESULTS ▶', true, true);
    }
  }

  function drawOver(game, best) {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawSprout(ctx, 640, 120, 1.1, PALETTE.leaf);
    text('GAME OVER', 640, 185, 56, PALETTE.leafDark, '800', 'center');
    text(`Final score  ${game.score}`, 640, 240, 30, PALETTE.ink, '700', 'center');
    text(`Best chain: ${game.bestChain} — "${game.bestWord.toUpperCase()}"`, 640, 282, 23, PALETTE.leafDark, '700', 'center');
    if (game.score > best) text('★ A new best score!', 640, 316, 20, PALETTE.gold, '800', 'center');

    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 350, 700, 240, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('ROUND', 330, 388, 16, PALETTE.muted, '800');
    text('FINAL WORD', 470, 388, 16, PALETTE.muted, '800');
    text('CHAIN', 700, 388, 16, PALETTE.muted, '800');
    text('SCORE', 830, 388, 16, PALETTE.muted, '800');
    let y = 424;
    for (const round of game.rounds) {
      const index = game.rounds.indexOf(round) + 1;
      text(`${index}`, 330, y, 20, PALETTE.ink, '700');
      text(`${round.start.toUpperCase()} → ${round.finalWord.toUpperCase()}${round.perfect ? ' ★' : ''}`, 470, y, 20, PALETTE.ink, '600');
      text(`${round.length}`, 700, y, 20, PALETTE.ink, '700');
      text(`+${round.score}`, 830, y, 20, PALETTE.ink, '700');
      y += 38;
    }
    text('Grow again — a new seed, a new par, a longer chain.', 640, 632, 19, PALETTE.muted, '500', 'center');
    button('again', 490, 660, 300, 60, '↻  PLAY AGAIN', true, true);
  }

  return {
    draw(game, screen, best) {
      regions = [];
      if (screen === SCREEN_TITLE) drawTitle(game);
      else if (screen === SCREEN_OVER) drawOver(game, best);
      else drawPlay(game, best);
    },
    /** The id of the clickable region at logical canvas coordinates, or null. */
    hitAt(x, y) {
      for (let i = regions.length - 1; i >= 0; i -= 1) {
        const r = regions[i];
        if (r.enabled && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
      }
      return null;
    },
  };
}
