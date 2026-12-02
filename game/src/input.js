// Keyboard and pointer input. Letter keys stage a letter; the arrow keys commit it
// to the front (left) or the back (right) of the word. H asks for a hint, U snips
// the last grow, Enter or Space confirms (start, next round), Backspace clears the
// staged letter, and G gives up on a round. Clicks go to the caller as canvas
// coordinates, so the renderer decides which button was hit.

export const KEY_ACTIONS = {
  LETTER: 'letter',
  SIDE: 'side',
  HINT: 'hint',
  SNIP: 'snip',
  CONFIRM: 'confirm',
  CLEAR: 'clear',
  GIVE_UP: 'give-up',
};

export function createInput(canvas, onTap) {
  const queue = [];

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^Key[A-Z]$/.test(event.code)) {
      const letter = event.code.slice(3).toLowerCase();
      if (letter === 'h') queue.push({ type: KEY_ACTIONS.HINT });
      else if (letter === 'u') queue.push({ type: KEY_ACTIONS.SNIP });
      else if (letter === 'g') queue.push({ type: KEY_ACTIONS.GIVE_UP });
      else queue.push({ type: KEY_ACTIONS.LETTER, letter });
    } else if (event.code === 'ArrowLeft') queue.push({ type: KEY_ACTIONS.SIDE, side: 'front' });
    else if (event.code === 'ArrowRight') queue.push({ type: KEY_ACTIONS.SIDE, side: 'back' });
    else if (event.code === 'Enter' || event.code === 'Space') queue.push({ type: KEY_ACTIONS.CONFIRM });
    else if (event.code === 'Backspace') queue.push({ type: KEY_ACTIONS.CLEAR });
    else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    onTap(event.clientX - rect.left, event.clientY - rect.top);
  });

  return {
    /** The queued key actions since the last call, in order. */
    takeKeys() {
      return queue.splice(0, queue.length);
    },
  };
}
