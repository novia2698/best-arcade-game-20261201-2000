// VOID SWARM — keyboard and mouse state.
//
// The game polls this object once per frame. Keys are tracked by code
// (KeyW, ArrowUp, Space, ...) so layouts do not matter, and the mouse
// position is kept in playfield coordinates, already un-scaled from the
// canvas element's on-screen box.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 480;
    this.mouseY = 240;
    this.mouseDown = false;
    this.usingMouse = false;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    this.canvas.addEventListener('mousemove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 960;
      this.mouseY = ((e.clientY - r.top) / r.height) * 600;
      this.usingMouse = true;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouseDown = true;
      this.usingMouse = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Keys the game claims (arrows and space must not scroll the page).
  down(code) {
    return this.keys.has(code);
  }

  // True only on the frame after the key went down; the game drains these
  // at the end of each update so a tap is never read twice.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }

  // -1 / 0 / +1 on each axis from WASD or the arrow keys.
  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  firing() {
    return this.mouseDown || this.down('Space') || this.down('KeyJ');
  }
}

export const GAME_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);

// Convenience: the four movement keys in one place for the help line.
export const MOVE_KEYS = ['W', 'A', 'S', 'D'];
export const FIRE_KEYS = ['Mouse', 'Space'];
