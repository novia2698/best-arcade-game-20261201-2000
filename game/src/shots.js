// VOID SWARM — deterministic screenshot scenes.
//
// The screenshots must be real renders of the game's own code, so each
// scene builds a world through the same factories and step functions live
// play uses, then fast-forwards it with a fixed seed. ?shot=start shows
// the title screen, ?shot=play a busy mid-wave fight, ?shot=end the game
// over screen with a final score. Nothing here draws anything special:
// it only arranges the world, and the normal renderer draws the frame.

import { mulberry32 } from './config.js';
import { startRun, startWave, update } from './world.js';
import { makeEnemy, makePowerup } from './entities.js';

const STEP = 1 / 60;

function autopilot(world, input, dt) {
  // A simple stand-in player: drift toward the middle, keep firing at the
  // nearest enemy, so the play shot shows bullets, kills and a score.
  const p = world.player;
  let target = null;
  let best = Infinity;
  for (const e of world.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < best) {
      best = d;
      target = e;
    }
  }
  if (target) {
    input.mouseX = target.x;
    input.mouseY = target.y;
    input.usingMouse = true;
    input.mouseDown = true;
    p.angle = Math.atan2(target.y - p.y, target.x - p.x);
  }
  const cx = 480 - p.x;
  const cy = 300 - p.y;
  const d = Math.hypot(cx, cy) || 1;
  if (d > 60) {
    p.vx += (cx / d) * 900 * dt;
    p.vy += (cy / d) * 900 * dt;
  }
}

export function applyShot(world, kind, seed, input, sfx) {
  world.rng = mulberry32(seed);
  // Re-seed the starfield too, so the background is identical every run.
  for (const s of world.stars) {
    s.x = world.rng() * 960;
    s.y = world.rng() * 600;
  }
  if (kind === 'start') {
    world.state = 'title';
    world.best = 12480;
    // A few decorative enemies drift behind the title text.
    const spots = [
      ['drone', 150, 420],
      ['weaver', 800, 150],
      ['splitter', 700, 470],
      ['gunner', 220, 140],
      ['mini', 840, 380],
    ];
    for (const [type, x, y] of spots) {
      const e = makeEnemy(type, x, y, 2);
      e.angle = 0.6;
      world.enemies.push(e);
    }
    return;
  }
  if (kind === 'play') {
    startRun(world);
    world.best = 12480;
    startWave(world);
    world.wave = 3;
    world.spawnQueue = [];
    // A busy wave-3 field: one of each kind, mid-flight.
    const field = [
      ['drone', 180, 130],
      ['drone', 790, 120],
      ['weaver', 640, 470],
      ['weaver', 250, 480],
      ['splitter', 820, 300],
      ['gunner', 140, 300],
      ['mini', 520, 120],
      ['mini', 700, 210],
    ];
    for (const [type, x, y] of field) {
      const e = makeEnemy(type, x, y, 3);
      e.bornAt = -10;
      world.enemies.push(e);
    }
    world.powerups.push(makePowerup('rapid', 400, 180));
    world.powerups.push(makePowerup('shield', 560, 420));
    // Fast-forward ~4 seconds of autopilot play so the frame shows a real
    // fight: bullets in the air, a score, a combo and particles.
    const simInput = {
      mouseX: 480,
      mouseY: 200,
      mouseDown: true,
      usingMouse: true,
      moveAxis: () => ({ x: 0, y: 0 }),
      firing: () => true,
      down: () => false,
      wasPressed: () => false,
      endFrame: () => {},
    };
    for (let i = 0; i < 240; i++) {
      autopilot(world, simInput, STEP);
      update(world, simInput, null, STEP);
      if (world.state !== 'playing') break;
    }
    world.banner = 'WAVE ' + world.wave;
    world.bannerTimer = 1.2;
    // The ship must be visible in the frame, never caught mid-blink.
    world.player.invuln = 0;
    return;
  }
  // kind === 'end': a finished run on the game-over screen.
  startRun(world);
  world.state = 'gameover';
  world.banner = '';
  world.bannerTimer = 0;
  world.wave = 7;
  world.score = 12480;
  world.best = 12480;
  world.kills = 86;
  world.player.lives = 0;
  world.player.alive = false;
  world.player.x = 480;
  world.player.y = 300;
  try {
    window.localStorage.setItem('voidswarm-best', '12480');
  } catch (err) {
    /* storage unavailable in a headless shot: ignore */
  }
}

// The three scenes the screenshots use, in the order they are taken.
export const SHOT_KINDS = ['start', 'play', 'end'];

export function describeShot(kind) {
  if (kind === 'start') return 'title screen';
  if (kind === 'play') return 'mid-wave fight';
  return 'game over screen';
}
