// VOID SWARM — shared tuning, colours and small helpers.
//
// The whole game runs on one fixed playfield (960 x 600) that the page
// scales to fit the window. Everything in this file is a plain value or a
// pure helper, so the other modules can import it without side effects.

export const VIEW = { w: 960, h: 600 };

export const COLORS = {
  bg: '#05050f',
  grid: '#12122e',
  player: '#35f0ff',
  playerCore: '#e8feff',
  bullet: '#aefcff',
  drone: '#ff3df0',
  weaver: '#38e1ff',
  splitter: '#ff9a2e',
  mini: '#ffb03a',
  gunner: '#b46bff',
  orb: '#ff5d7a',
  shield: '#4dff88',
  rapid: '#ffe14d',
  spread: '#ff7ad9',
  life: '#ff5d5d',
  text: '#dff6ff',
  dim: '#8fa8c8',
  gold: '#ffd94d',
};

// Player, bullet and world tuning. Numbers here are the whole difficulty
// curve: waves raise the spawn budget and the enemy speed a little.
export const TUNE = {
  playerRadius: 14,
  playerAccel: 2600,
  playerMaxSpeed: 360,
  playerDrag: 0.86,
  bulletSpeed: 660,
  bulletRadius: 4,
  fireInterval: 0.13,
  rapidFireInterval: 0.07,
  orbSpeed: 170,
  orbRadius: 6,
  comboWindow: 3.0,
  invulnTime: 2.0,
  waveClearBonus: 250,
  powerupDropChance: 0.12,
  startLives: 3,
};

// A tiny deterministic generator so screenshot scenes can be replayed
// exactly. Gameplay uses Math.random; the shot scenes pass a seed in.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function fmtScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

export function angleTo(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Enemy roster. Each kind has its own shape, speed, health, score value
// and behaviour, so later waves feel different instead of just denser.
export const ENEMIES = {
  drone: { radius: 15, hp: 1, speed: 130, score: 100, color: COLORS.drone, shape: 'tri' },
  weaver: { radius: 14, hp: 1, speed: 165, score: 150, color: COLORS.weaver, shape: 'diamond' },
  splitter: { radius: 22, hp: 2, speed: 95, score: 200, color: COLORS.splitter, shape: 'hex' },
  mini: { radius: 9, hp: 1, speed: 230, score: 50, color: COLORS.mini, shape: 'tri' },
  gunner: { radius: 17, hp: 3, speed: 80, score: 300, color: COLORS.gunner, shape: 'square' },
};

// Power-ups that can drop from a destroyed enemy.
export const POWERUPS = {
  shield: { color: COLORS.shield, label: 'SHIELD', secs: 0 },
  rapid: { color: COLORS.rapid, label: 'RAPID FIRE', secs: 10 },
  spread: { color: COLORS.spread, label: 'SPREAD SHOT', secs: 10 },
  life: { color: COLORS.life, label: '+1 LIFE', secs: 0 },
};

// How many of each kind a wave fields. Drones always lead; weavers join
// from wave 2, splitters from wave 3, gunners from wave 4. The total grows
// by four per wave, so the pressure rises without ever flooding the field.
export function wavePlan(wave) {
  const total = 8 + wave * 4;
  const plan = [];
  const add = (kind, n) => {
    for (let i = 0; i < n; i++) plan.push(kind);
  };
  add('drone', Math.ceil(total * 0.45));
  if (wave >= 2) add('weaver', Math.ceil(total * 0.25));
  if (wave >= 3) add('splitter', Math.ceil(total * 0.15));
  if (wave >= 4) add('gunner', Math.ceil(total * 0.15));
  // Fill whatever is left with drones so the count always matches.
  while (plan.length < total) plan.push('drone');
  return plan.slice(0, total);
}
