// VOID SWARM — the world: waves, scoring, collisions, power-ups.
//
// One world object holds the whole run: the player, the live lists, the
// score and combo, the wave clock and the banner text. update() advances
// it one fixed step; the renderer only reads it, never mutates it.

import { COLORS, ENEMIES, POWERUPS, TUNE, clamp, wavePlan } from './config.js';
import {
  makeBullet,
  makeEnemy,
  makeOrb,
  makeParticle,
  makePlayer,
  makePopup,
  makePowerup,
  stepBullets,
  stepEnemy,
  stepOrbs,
  stepParticles,
  stepPlayer,
  stepPopups,
  stepPowerups,
} from './entities.js';

export function createWorld(seed) {
  return {
    state: 'title',
    rng: Math.random,
    seed: seed || 0,
    time: 0,
    player: makePlayer(),
    bullets: [],
    enemies: [],
    orbs: [],
    powerups: [],
    particles: [],
    popups: [],
    stars: makeStars(),
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    wave: 0,
    spawnQueue: [],
    spawnTimer: 0,
    betweenWaves: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    kills: 0,
    shotsFired: 0,
  };
}

function makeStars() {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: Math.random() * 960,
      y: Math.random() * 600,
      size: Math.random() < 0.85 ? 1 : 2,
      speed: 6 + Math.random() * 22,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

export function startRun(world) {
  world.state = 'playing';
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.wave = 0;
  world.kills = 0;
  world.shotsFired = 0;
  world.player = makePlayer();
  world.bullets = [];
  world.enemies = [];
  world.orbs = [];
  world.powerups = [];
  world.particles = [];
  world.popups = [];
  world.betweenWaves = 0.6;
  world.banner = 'GET READY';
  world.bannerTimer = 1.4;
}

export function startWave(world) {
  world.wave += 1;
  world.spawnQueue = wavePlan(world.wave);
  world.spawnTimer = 0;
  world.banner = 'WAVE ' + world.wave;
  world.bannerTimer = 1.6;
}

function spawnEdge(rng) {
  const side = Math.floor(rng() * 4);
  const m = 30;
  if (side === 0) return { x: m + rng() * (960 - 2 * m), y: -m };
  if (side === 1) return { x: 960 + m, y: m + rng() * (600 - 2 * m) };
  if (side === 2) return { x: m + rng() * (960 - 2 * m), y: 600 + m };
  return { x: -m, y: m + rng() * (600 - 2 * m) };
}

export function spawnNext(world) {
  if (!world.spawnQueue.length) return;
  const kind = world.spawnQueue.shift();
  const pos = spawnEdge(world.rng);
  const e = makeEnemy(kind, pos.x, pos.y, world.wave);
  e.bornAt = world.time;
  world.enemies.push(e);
}

export function fireBullets(world, input) {
  const p = world.player;
  if (p.fireCooldown > 0) return;
  const rapid = world.time < p.rapidUntil;
  const spread = world.time < p.spreadUntil;
  p.fireCooldown = rapid ? TUNE.rapidFireInterval : TUNE.fireInterval;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const off of angles) {
    const a = p.angle + off;
    const nx = p.x + Math.cos(a) * (p.radius + 8);
    const ny = p.y + Math.sin(a) * (p.radius + 8);
    world.bullets.push(makeBullet(nx, ny, a));
    world.shotsFired += 1;
  }
}

export function addScore(world, base, x, y) {
  const gained = base * world.multiplier;
  world.score += gained;
  world.popups.push(makePopup(x, y, '+' + gained, '#dff6ff'));
  return gained;
}

export function registerKill(world) {
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = TUNE.comboWindow;
  world.multiplier = Math.min(8, 1 + Math.floor(world.combo / 4));
}

// A destroyed enemy usually just bursts into sparks; sometimes it drops
// a power-up, and a splitter always breaks into two minis.
export function killEnemy(world, e, sfx) {
  e.dead = true;
  registerKill(world);
  addScore(world, e.score, e.x, e.y);
  world.particles.push(...makeParticle(e.x, e.y, e.color, e.kind === 'splitter' ? 22 : 14, 260));
  if (sfx) sfx.boom(e.kind === 'splitter' || e.kind === 'gunner');
  if (e.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const m = makeEnemy('mini', e.x + (i ? 14 : -14), e.y, world.wave);
      m.bornAt = world.time;
      world.enemies.push(m);
    }
  }
  if (world.rng() < TUNE.powerupDropChance) {
    const roll = world.rng();
    const kind = roll < 0.3 ? 'shield' : roll < 0.58 ? 'rapid' : roll < 0.86 ? 'spread' : 'life';
    world.powerups.push(makePowerup(kind, e.x, e.y));
  }
}

export function hurtPlayer(world, sfx) {
  const p = world.player;
  if (p.invuln > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    world.particles.push(...makeParticle(p.x, p.y, COLORS.shield, 18, 300));
    if (sfx) sfx.hit();
    return;
  }
  p.lives -= 1;
  p.invuln = TUNE.invulnTime;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.shake = 14;
  world.particles.push(...makeParticle(p.x, p.y, COLORS.player, 26, 340));
  if (sfx) sfx.hit();
  if (p.lives <= 0) {
    p.alive = false;
    world.state = 'gameover';
    world.best = Math.max(world.best, world.score);
    try {
      const saved = Number(window.localStorage.getItem('voidswarm-best') || 0);
      if (world.score > saved) window.localStorage.setItem('voidswarm-best', String(world.score));
    } catch (err) {
      /* storage unavailable: best score just lives for this session */
    }
    if (sfx) sfx.over();
  }
}

export function applyPowerup(world, kind, sfx) {
  const p = world.player;
  const def = POWERUPS[kind];
  if (kind === 'shield') p.shield = true;
  if (kind === 'rapid') p.rapidUntil = world.time + def.secs;
  if (kind === 'spread') p.spreadUntil = world.time + def.secs;
  if (kind === 'life') p.lives = Math.min(5, p.lives + 1);
  world.popups.push(makePopup(p.x, p.y - 30, def.label, def.color));
  if (sfx) sfx.power();
}

// Circle collision between two round things.
function hits(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

export function update(world, input, sfx, dt) {
  world.time += dt;
  const p = world.player;

  // The starfield always drifts, even on the title screen.
  for (const s of world.stars) {
    s.y += s.speed * dt;
    s.twinkle += dt * 2;
    if (s.y > 600) {
      s.y = -2;
      s.x = world.rng() * 960;
    }
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);

  if (world.state !== 'playing') {
    world.particles = stepParticles(world.particles, dt);
    world.popups = stepPopups(world.popups, dt);
    return;
  }

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  // Wave flow: a breather, then the spawn queue trickles in.
  if (world.betweenWaves > 0) {
    world.betweenWaves -= dt;
    if (world.betweenWaves <= 0) startWave(world);
  } else if (world.spawnQueue.length) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnNext(world);
      world.spawnTimer = 0.55;
    }
  } else if (world.enemies.length === 0 && world.orbs.length === 0) {
    world.score += TUNE.waveClearBonus * world.wave;
    world.popups.push(makePopup(480, 260, 'WAVE BONUS +' + TUNE.waveClearBonus * world.wave, COLORS.gold));
    world.betweenWaves = 2.2;
    if (sfx) sfx.wave();
  }

  stepPlayer(p, input, dt, world.time);
  if (input.firing() && p.alive) {
    fireBullets(world, input);
    if (sfx && p.fireCooldown <= 0.01) sfx.shoot();
  }

  for (const e of world.enemies) stepEnemy(e, p, dt, world);
  world.bullets = stepBullets(world.bullets, dt);
  world.orbs = stepOrbs(world.orbs, dt);
  world.powerups = stepPowerups(world.powerups, p, dt);
  world.particles = stepParticles(world.particles, dt);
  world.popups = stepPopups(world.popups, dt);

  // Bullets vs enemies.
  for (const b of world.bullets) {
    if (b.dead) continue;
    for (const e of world.enemies) {
      if (e.dead || world.time - e.bornAt < 0.25) continue;
      if (hits(b, e)) {
        b.dead = true;
        e.hp -= 1;
        world.particles.push(...makeParticle(b.x, b.y, e.color, 4, 160));
        if (e.hp <= 0) killEnemy(world, e, sfx);
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => !b.dead);
  world.enemies = world.enemies.filter((e) => !e.dead);

  // Enemies and orbs vs the player.
  if (p.alive && p.invuln <= 0) {
    for (const e of world.enemies) {
      if (!e.dead && world.time - e.bornAt > 0.5 && hits(p, e)) {
        killEnemy(world, e, null);
        hurtPlayer(world, sfx);
        break;
      }
    }
    for (const o of world.orbs) {
      if (!o.dead && hits(p, o)) {
        o.dead = true;
        hurtPlayer(world, sfx);
        break;
      }
    }
    world.orbs = world.orbs.filter((o) => !o.dead);
  }

  // Power-ups vs the player.
  for (const u of world.powerups) {
    if (!u.dead && hits(p, u)) {
      u.dead = true;
      applyPowerup(world, u.kind, sfx);
    }
  }
  world.powerups = world.powerups.filter((u) => !u.dead);
}
