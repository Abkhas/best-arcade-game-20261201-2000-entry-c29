// MOTHERLODE — keyboard input.
//
// Arrow keys / A D move the miner along the shaft floor. SPACE / J swings
// the pickaxe. 1 / 2 / 3 take an upgrade pick on the decision screen.
// R restarts instantly from any screen. The first frame answers the first
// keypress — no menu between the player and the mine.

export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  };
  const up = (e) => keys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return {
    // Read once per frame; dt is supplied by the loop.
    read(dt) {
      const pick = pressed.has('Digit1') ? 0 : pressed.has('Digit2') ? 1 : pressed.has('Digit3') ? 2 : -1;
      const out = {
        dt,
        left: keys.has('ArrowLeft') || keys.has('KeyA'),
        right: keys.has('ArrowRight') || keys.has('KeyD'),
        swing: pressed.has('Space') || pressed.has('KeyJ'),
        pick,
        restart: pressed.has('KeyR'),
      };
      pressed.clear();
      return out;
    },
  };
}
