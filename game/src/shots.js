// Shots: stage the four screenshots from a fixed seed and a frozen clock, then
// paint twice and raise window.__shotReady. Two renders of the same shot are
// byte-identical — the cover-freeze the checks demand.
// One save state everywhere: WAVE 7 · SCORE 14,260 · BEST 14,260 · RUNS 19.
import { CFG } from './config.js';
import { createGame } from './world.js';
import { render } from './render.js';
import { mulberry32, range } from './random.js';

const T = 1.234; // frozen clock — every glow pulse, flap and bob reads from this

function stageCover(seed) {
  const g = createGame(seed, { wave: 7, score: 14260, lives: 3, light: 78, flash: 3, seeds: 5 });
  g.multiplier = 8;
  g.multIndex = 3;
  g.maxChain = 8;
  g.glow = 400; // unbanked glow waiting on [B]
  g.waveTime = 47;
  g.sporesEaten = 30;
  const rng = mulberry32(seed + 11);
  const F = CFG.FIELD;
  // LUMEN mid-graze: a thorn just outside touch, spores all around
  g.player.x = 640;
  g.player.y = 380;
  g.player.angle = -0.6;
  g.player.trail = [];
  for (let i = 0; i < 8; i++) {
    g.player.trail.push({ x: 640 - i * 14, y: 380 + i * 6, life: 0.5 - i * 0.05 });
  }
  g.thorns = [];
  // the graze thorn, close enough to raise the multiplier, not touching
  g.thorns.push({ x: 700, y: 352, r: 18, angle: 0.4, spin: 0.3, vx: 0, vy: 0, grazeCd: 0, kind: 'thorn' });
  for (let i = 0; i < 11; i++) {
    g.thorns.push({
      x: range(rng, F.x + 80, F.x + F.w - 80),
      y: range(rng, F.y + 150, F.y + F.h - 80),
      r: range(rng, 14, 20), angle: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4), vx: 0, vy: 0, grazeCd: 0, kind: 'thorn',
    });
  }
  g.spores = [];
  for (let i = 0; i < 20; i++) {
    g.spores.push({
      x: range(rng, F.x + 50, F.x + F.w - 50),
      y: range(rng, F.y + 60, F.y + F.h - 60),
      r: CFG.SPORE_R, vx: 0, vy: 0, phase: range(rng, 0, Math.PI * 2), eaten: false,
    });
  }
  g.bats = [
    { x: 210, y: 240, vx: 40, vy: 10, flap: 0.8, kind: 'bat' },
    { x: 300, y: 300, vx: 36, vy: 6, flap: 2.1, kind: 'bat' },
    { x: 160, y: 330, vx: 44, vy: -4, flap: 4.4, kind: 'bat' },
  ];
  g.queen = { x: 640, y: F.y + 92, hp: 3, maxHp: 5, state: 'BLOOM', stateT: 4, angle: 0.3, burstN: 0 };
  g.blooms = [{ x: 980, y: 520, grown: 1 }];
  g.floats = [
    { x: 660, y: 330, text: 'GRAZE! +50', color: '#ffd76a', life: 1.0 },
    { x: 900, y: 330, text: 'FLASH +1', color: '#fff3c4', life: 0.9 },
  ];
  return g;
}

function stageDecision(seed) {
  const g = stageCover(seed);
  g.mode = 'decision';
  g.floats = [];
  return g;
}

function stageGameOver(seed) {
  const g = stageCover(seed);
  g.mode = 'gameover';
  g.lives = 0;
  g.light = 12;
  g.death = { kind: 'THORN', text: 'THORN HIT — YOU FLEW INTO A THORN' };
  g.stats = { grazed: 41, eaten: 132, flashed: 6, planted: 3, banked: 2840 };
  g.bossSlain = true;
  g.floats = [];
  return g;
}

function stageStarfall(seed) {
  const g = stageCover(seed);
  g.multiplier = 8;
  g.multIndex = 3;
  g.maxChain = 8;
  g.waveTime = 52;
  const rng = mulberry32(seed + 23);
  const F = CFG.FIELD;
  // starfall: spores raining hard, LUMEN dead-centre in a x8 aura
  g.spores = [];
  for (let i = 0; i < 34; i++) {
    g.spores.push({
      x: range(rng, F.x + 40, F.x + F.w - 40),
      y: range(rng, F.y + 40, F.y + F.h - 40),
      r: CFG.SPORE_R, vx: range(rng, -8, 8), vy: range(rng, 18, 44),
      phase: range(rng, 0, Math.PI * 2), eaten: false,
    });
  }
  g.player.x = 640;
  g.player.y = 360;
  g.player.trail = [];
  for (let i = 0; i < 10; i++) {
    g.player.trail.push({ x: 640 - i * 12, y: 360 + i * 8, life: 0.5 - i * 0.04 });
  }
  g.queen = { x: 640, y: F.y + 92, hp: 1, maxHp: 5, state: 'BURST', stateT: 2, angle: 0.9, burstN: 0 };
  g.headline = 'STARFALL!'; // shot 4's headline is the event, not the graze
  g.floats = [
    { x: 660, y: 320, text: 'GRAZE! +50', color: '#ffd76a', life: 1.0 },
    { x: 880, y: 330, text: 'QUEEN HIT! +100', color: '#ff9ad5', life: 1.0 },
  ];
  return g;
}

const STAGERS = { cover: stageCover, decision: stageDecision, gameover: stageGameOver, starfall: stageStarfall };

export function paintShot(ctx, shot, seed) {
  const stager = STAGERS[shot] || stageCover;
  const g = stager(seed);
  // paint twice — the second pass settles every glow and gradient
  render(ctx, g, T);
  render(ctx, g, T);
  return g;
}
