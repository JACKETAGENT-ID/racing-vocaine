// Starlight Marina GP — input: keyboard driving plus mouse clicks on the
// menus. One job: turn keys and clicks into the intents the race reads.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

/** Attach listeners to the canvas and window; returns the live input state. */
export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = {
    get throttle() {
      return keys.has('up');
    },
    get brake() {
      return keys.has('down');
    },
    get steer() {
      return (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0);
    },
  };

  function keyDown(event) {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      keys.add(mapped);
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      onAction(ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      onAction(ACTION_PAUSE);
    } else if (event.code === 'KeyR') {
      onAction(ACTION_RESTART);
    } else if (event.code === 'KeyM') {
      onAction(ACTION_MUTE);
    }
  }

  function keyUp(event) {
    const mapped = KEYMAP[event.code];
    if (mapped) keys.delete(mapped);
  }

  function click() {
    onAction(ACTION_CONFIRM);
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', click);
  return state;
}
