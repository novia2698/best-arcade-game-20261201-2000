// VOID SWARM — rendering. Every pixel of the game is drawn on one
// canvas: the starfield, the ships, the shots, the particles, and the HUD
// (score across the top, lives in a corner, wave number, banners and the
// title / game-over screens). Nothing is a DOM overlay, so a screenshot
// of the canvas is a screenshot of the whole game.

import { COLORS, POWERUPS, TUNE, fmtScore } from './config.js';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function poly(ctx, x, y, radius, sides, angle) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = angle + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawShip(ctx, x, y, angle, radius, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  glow(ctx, color, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(radius + 4, 0);
  ctx.lineTo(-radius * 0.8, radius * 0.75);
  ctx.lineTo(-radius * 0.4, 0);
  ctx.lineTo(-radius * 0.8, -radius * 0.75);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(2, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world, t) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, 960, 600);
  // A faint nebula: three large radial gradients that never move.
  const nebulae = [
    [180, 120, 260, 'rgba(80, 40, 160, 0.20)'],
    [780, 420, 300, 'rgba(20, 90, 140, 0.16)'],
    [520, 520, 220, 'rgba(160, 30, 110, 0.12)'],
  ];
  for (const [x, y, r, c] of nebulae) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 60; x < 960; x += 60) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 600);
  }
  for (let y = 60; y < 600; y += 60) {
    ctx.moveTo(0, y);
    ctx.lineTo(960, y);
  }
  ctx.stroke();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  glow(ctx, e.color, 12);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  if (e.shape === 'tri') {
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius * 0.8, e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.8, -e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (e.shape === 'diamond') {
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(0, e.radius * 0.7);
    ctx.lineTo(-e.radius, 0);
    ctx.lineTo(0, -e.radius * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (e.shape === 'hex') {
    ctx.rotate(e.angle);
    poly(ctx, 0, 0, e.radius, 6, 0);
    ctx.fill();
  } else {
    ctx.rotate(e.angle);
    ctx.fillRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6);
  }
  noGlow(ctx);
  // Health pips for the tougher kinds.
  if (e.hp > 1) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < e.hp; i++) {
      ctx.beginPath();
      ctx.arc(-((e.hp - 1) * 5) + i * 10, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBullets(ctx, world) {
  for (const b of world.bullets) {
    glow(ctx, COLORS.bullet, 8);
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  noGlow(ctx);
  for (const o of world.orbs) {
    glow(ctx, COLORS.orb, 10);
    ctx.fillStyle = COLORS.orb;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  noGlow(ctx);
}

function drawPowerups(ctx, world) {
  for (const u of world.powerups) {
    const def = POWERUPS[u.kind];
    const bob = Math.sin(u.phase) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    glow(ctx, def.color, 12);
    ctx.fillStyle = 'rgba(5, 5, 20, 0.9)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, u.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = def.color;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = u.kind === 'shield' ? 'S' : u.kind === 'rapid' ? 'R' : u.kind === 'spread' ? 'W' : '+';
    ctx.fillText(glyph, 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

// The HUD: wave at the top left, score across the top centre, lives as
// little ships at the top right, and the combo meter under the score.
function drawHUD(ctx, world) {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WAVE ' + Math.max(1, world.wave), 16, 32);
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(fmtScore(world.score), 480, 34);
  ctx.font = '12px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', 480, 52);
  // Lives: one small ship per life, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', 944, 22);
  for (let i = 0; i < world.player.lives; i++) {
    drawShip(ctx, 920 - i * 26, 40, -Math.PI / 2, 9, COLORS.player, COLORS.playerCore);
  }
  if (world.player.shield) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = COLORS.shield;
    ctx.fillText('SHIELD', 944, 66);
  }
  // Combo meter under the score while a combo is alive.
  if (world.combo > 1) {
    const w = 160;
    const frac = world.comboTimer / TUNE.comboWindow;
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ctx.fillRect(480 - w / 2, 60, w, 6);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(480 - w / 2, 60, w * frac, 6);
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('COMBO x' + world.multiplier + '  (' + world.combo + ')', 480, 84);
  }
  // Active power-up timers, bottom left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  let line = 578;
  if (world.time < world.player.rapidUntil) {
    ctx.fillStyle = COLORS.rapid;
    ctx.fillText('RAPID ' + Math.ceil(world.player.rapidUntil - world.time) + 's', 16, line);
    line -= 18;
  }
  if (world.time < world.player.spreadUntil) {
    ctx.fillStyle = COLORS.spread;
    ctx.fillText('SPREAD ' + Math.ceil(world.player.spreadUntil - world.time) + 's', 16, line);
  }
  // Controls reminder, bottom right, dim so it never fights the game.
  ctx.textAlign = 'right';
  ctx.font = '12px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WASD move · mouse aim · hold click to fire · P pause · M mute', 944, 578);
  // Wave banner, fading in the middle of the screen.
  if (world.bannerTimer > 0 && world.banner) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px monospace';
    glow(ctx, COLORS.player, 18);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(world.banner, 480, 200);
    noGlow(ctx);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  for (const e of world.enemies) drawEnemy(ctx, e);
  ctx.fillStyle = 'rgba(5, 5, 15, 0.55)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center';
  glow(ctx, COLORS.player, 24);
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 84px monospace';
  ctx.fillText('VOID SWARM', 480, 210);
  noGlow(ctx);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('A NEON ARENA SHOOTER', 480, 252);
  ctx.font = '16px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Blast the swarm. Chain kills for combos. Survive the waves.', 480, 300);
  ctx.fillText('WASD / arrows to move · mouse to aim · hold click or Space to fire', 480, 330);
  ctx.fillText('Grab S shield, R rapid fire, W spread shot, + extra life', 480, 356);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CLICK OR PRESS ENTER TO START', 480, 420);
  }
  if (world.best > 0) {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 16px monospace';
    ctx.fillText('BEST  ' + fmtScore(world.best), 480, 470);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 5, 15, 0.6)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center';
  glow(ctx, COLORS.orb, 22);
  ctx.fillStyle = COLORS.orb;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('GAME OVER', 480, 190);
  noGlow(ctx);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px monospace';
  ctx.fillText('FINAL SCORE', 480, 240);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 52px monospace';
  ctx.fillText(fmtScore(world.score), 480, 300);
  ctx.font = '18px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE REACHED  ' + world.wave + '    ·    KILLS  ' + world.kills, 480, 344);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('BEST  ' + fmtScore(world.best), 480, 380);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 480, 440);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 5, 15, 0.65)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', 480, 300);
  ctx.font = '16px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Press P to resume', 480, 336);
}

// The one entry point the main loop calls. Shake offsets the whole scene
// for a few frames after the player is hit.
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world, world.time);
  if (world.state === 'title') {
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }
  for (const e of world.enemies) drawEnemy(ctx, e);
  drawPowerups(ctx, world);
  drawBullets(ctx, world);
  const p = world.player;
  if (p.alive && world.state !== 'gameover') {
    const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
    if (!blink) {
      drawShip(ctx, p.x, p.y, p.angle, p.radius, COLORS.player, COLORS.playerCore);
      if (p.shield) {
        ctx.strokeStyle = COLORS.shield;
        ctx.lineWidth = 2;
        glow(ctx, COLORS.shield, 10);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        noGlow(ctx);
      }
      // A short thrust flame while moving.
      if (p.thrust) {
        const bx = p.x - Math.cos(p.angle) * (p.radius + 2);
        const by = p.y - Math.sin(p.angle) * (p.radius + 2);
        ctx.fillStyle = '#ffb03a';
        ctx.beginPath();
        ctx.arc(bx, by, 5 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawParticles(ctx, world);
  drawHUD(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
  ctx.restore();
}
