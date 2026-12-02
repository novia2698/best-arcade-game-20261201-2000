// VOID SWARM — boot and the main loop.
//
// The loop runs on requestAnimationFrame with a clamped delta so a slow
// frame never jumps the simulation. State changes live here: title to
// playing on Enter / click, playing to paused on P, game over back to a
// fresh run on R / click. The ?shot= mode renders one deterministic frame
// and stops, which is how the screenshots are taken.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createWorld, startRun, update } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = createWorld(0);
try {
  const saved = Number(window.localStorage.getItem('voidswarm-best') || 0);
  if (saved > 0) world.best = saved;
} catch (err) {
  /* storage unavailable: best score just lives for this session */
}

const input = new Input(canvas);
const sfx = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

function startGame() {
  sfx.ensure();
  sfx.startMusic();
  startRun(world);
}

// First gesture unlocks audio in every browser that gates it.
window.addEventListener('pointerdown', () => sfx.ensure(), { once: true });
window.addEventListener('keydown', () => sfx.ensure(), { once: true });

function handleKeys() {
  if (input.wasPressed('KeyM')) sfx.setMuted(!sfx.muted);
  if (world.state === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouseDown) {
      startGame();
    }
    return;
  }
  if (world.state === 'playing' && input.wasPressed('KeyP')) {
    world.state = 'paused';
    return;
  }
  if (world.state === 'paused' && input.wasPressed('KeyP')) {
    world.state = 'playing';
    return;
  }
  if (world.state === 'gameover') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.mouseDown) {
      startGame();
    }
  }
}

if (shotKind) {
  // Screenshot mode: arrange the scene, draw one frame, and stop. No
  // animation loop runs, so the captured frame is identical every time.
  applyShot(world, shotKind, shotSeed, input, sfx);
  world.time = 0.4;
  render(ctx, world);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleKeys();
    if (world.state === 'playing' || world.state === 'title' || world.state === 'gameover') {
      update(world, input, sfx, dt);
    }
    input.endFrame();
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A run never dies while the tab is hidden: leaving the page pauses it.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world.state === 'playing') world.state = 'paused';
});
