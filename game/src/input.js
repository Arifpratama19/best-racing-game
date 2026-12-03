// Keyboard + mouse input for Coral Coast Grand Prix.
export function createInput() {
  const keys = new Set();
  const state = {
    up: false, down: false, left: false, right: false, drift: false,
    anyKey: false,
  };
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift',
  };
  function sync() {
    state.up = keys.has('up'); state.down = keys.has('down');
    state.left = keys.has('left'); state.right = keys.has('right');
    state.drift = keys.has('drift');
  }
  const onKeyDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const mapped = KEYMAP[e.code];
    if (mapped) { keys.add(mapped); sync(); }
    state.anyKey = true;
    if (e.code === 'Enter') state.enterPressed = true;
    if (e.code === 'KeyP') state.pausePressed = true;
    if (e.code === 'KeyR') state.restartPressed = true;
    if (e.code === 'KeyM') state.mutePressed = true;
  };
  const onKeyUp = (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) { keys.delete(mapped); sync(); }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { keys.clear(); sync(); });
  return {
    state,
    consumeEnter() { const v = !!state.enterPressed; state.enterPressed = false; return v; },
    consumePause() { const v = !!state.pausePressed; state.pausePressed = false; return v; },
    consumeRestart() { const v = !!state.restartPressed; state.restartPressed = false; return v; },
    consumeMute() { const v = !!state.mutePressed; state.mutePressed = false; return v; },
  };
}
