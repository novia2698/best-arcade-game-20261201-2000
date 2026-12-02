// VOID SWARM — entities: factories and per-entity stepping.
//
// A world is plain arrays of these objects; nothing here knows about the
// canvas or the game state machine, so the same step functions drive both
// live play and the deterministic screenshot scenes.

import { COLORS, ENEMIES, TUNE, clamp } from './config.js';

export function makePlayer() {
  return {
    x: 480,
    y: 330,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: TUNE.playerRadius,
    lives: TUNE.startLives,
    invuln: 0,
    shield: false,
    rapidUntil: 0,
    spreadUntil: 0,
    fireCooldown: 0,
    thrust: 0,
    alive: true,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    x,
    y,
    vx: Math.cos(angle) * (speed || TUNE.bulletSpeed),
    vy: Math.sin(angle) * (speed || TUNE.bulletSpeed),
    radius: TUNE.bulletRadius,
    dead: false,
  };
}

export function makeEnemy(kind, x, y, wave) {
  const def = ENEMIES[kind];
  const speedBoost = 1 + Math.min(0.6, (wave - 1) * 0.05);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    speed: def.speed * speedBoost,
    score: def.score,
    color: def.color,
    shape: def.shape,
    angle: 0,
    spin: (Math.random() - 0.5) * 2,
    phase: Math.random() * Math.PI * 2,
    fireCooldown: 1.5 + Math.random() * 2,
    bornAt: 0,
    dead: false,
  };
}

export function makeOrb(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * TUNE.orbSpeed,
    vy: Math.sin(angle) * TUNE.orbSpeed,
    radius: TUNE.orbRadius,
    dead: false,
  };
}

export function makePowerup(kind, x, y) {
  return { kind, x, y, vy: 55, radius: 13, phase: Math.random() * Math.PI * 2, dead: false };
}

export function makeParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 2 + Math.random() * 3,
      color,
      dead: false,
    });
  }
  return parts;
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 1.0, dead: false };
}

// The player steers with acceleration and drag, so movement has weight;
// the nose always tracks the mouse while the mouse is in use.
export function stepPlayer(p, input, dt, now) {
  const ax = input.moveAxis();
  p.vx += ax.x * TUNE.playerAccel * dt;
  p.vy += ax.y * TUNE.playerAccel * dt;
  p.vx *= Math.pow(TUNE.playerDrag, dt * 60);
  p.vy *= Math.pow(TUNE.playerDrag, dt * 60);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > TUNE.playerMaxSpeed) {
    p.vx = (p.vx / sp) * TUNE.playerMaxSpeed;
    p.vy = (p.vy / sp) * TUNE.playerMaxSpeed;
  }
  p.x = clamp(p.x + p.vx * dt, p.radius, 960 - p.radius);
  p.y = clamp(p.y + p.vy * dt, p.radius, 600 - p.radius);
  p.thrust = Math.hypot(ax.x, ax.y) > 0 ? 1 : 0;
  if (input.usingMouse) p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
  if (p.invuln > 0) p.invuln -= dt;
  p.fireCooldown -= dt;
  return p;
}

// Enemy steering, one behaviour per kind. Drones chase, weavers sine in,
// splitters lumber straight at the player, minis dart, and gunners hold a
// ring at range and shoot slow orbs.
export function stepEnemy(e, player, dt, world) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;
  e.phase += dt * 3;
  if (e.kind === 'drone' || e.kind === 'mini') {
    e.vx = nx * e.speed;
    e.vy = ny * e.speed;
    e.angle = Math.atan2(dy, dx);
  } else if (e.kind === 'weaver') {
    const px = -ny;
    const py = nx;
    const sway = Math.sin(e.phase) * 0.7;
    e.vx = (nx + px * sway) * e.speed;
    e.vy = (ny + py * sway) * e.speed;
    e.angle = Math.atan2(e.vy, e.vx);
  } else if (e.kind === 'splitter') {
    e.vx = nx * e.speed;
    e.vy = ny * e.speed;
    e.angle += e.spin * dt;
  } else if (e.kind === 'gunner') {
    const want = 260;
    const toward = d > want + 40 ? 1 : d < want - 40 ? -1 : 0;
    e.vx = nx * e.speed * toward;
    e.vy = ny * e.speed * toward;
    e.angle = Math.atan2(dy, dx);
    e.fireCooldown -= dt;
    if (e.fireCooldown <= 0 && d < 520) {
      e.fireCooldown = 2.4;
      world.orbs.push(makeOrb(e.x, e.y, Math.atan2(dy, dx)));
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // Enemies that drift off the far edge wrap to the opposite side so the
  // field never loses them behind the border.
  if (e.x < -60) e.x = 1020;
  if (e.x > 1020) e.x = -60;
  if (e.y < -60) e.y = 660;
  if (e.y > 660) e.y = -60;
  return e;
}

export function stepBullets(list, dt) {
  for (const b of list) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > 980 || b.y < -20 || b.y > 620) b.dead = true;
  }
  return list.filter((b) => !b.dead);
}

export function stepOrbs(list, dt) {
  for (const o of list) {
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < -20 || o.x > 980 || o.y < -20 || o.y > 620) o.dead = true;
  }
  return list.filter((o) => !o.dead);
}

export function stepParticles(list, dt) {
  for (const p of list) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) p.dead = true;
  }
  return list.filter((p) => !p.dead);
}

export function stepPopups(list, dt) {
  for (const p of list) {
    p.y -= 34 * dt;
    p.life -= dt * 0.9;
    if (p.life <= 0) p.dead = true;
  }
  return list.filter((p) => !p.dead);
}

export function stepPowerups(list, player, dt) {
  for (const u of list) {
    u.phase += dt * 4;
    u.y += u.vy * dt;
    const dx = player.x - u.x;
    const dy = player.y - u.y;
    const d = Math.hypot(dx, dy);
    if (d < 110 && d > 1) {
      u.x += (dx / d) * 140 * dt;
      u.y += (dy / d) * 140 * dt;
    }
    if (u.y > 630) u.dead = true;
  }
  return list.filter((u) => !u.dead);
}
