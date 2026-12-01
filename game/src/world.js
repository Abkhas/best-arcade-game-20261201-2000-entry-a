// FIREFLY HARVEST — world: the whole game state and its rules, no DOM in here.
// A pure module: node can import it and step a whole game. The canvas only draws
// what this module decides. One rule, learned in ten seconds:
//   GRAZE THE THORNS — THE CLOSER, THE BRIGHTER. EAT THE SPORES. DON'T TOUCH THE DARK.
import { CFG } from './config.js';
import { mulberry32, range } from './random.js';

export const MODES = ['play', 'decision', 'gameover', 'title'];

export function makeSaveState() {
  const s = CFG.SAVE;
  return { wave: s.wave, score: s.score, best: s.best, runs: s.runs, lives: s.lives, flash: s.flash, light: s.light };
}

// A fresh game. seed fixes every random placement, so a shot renders the same
// bytes twice; live play seeds from the run counter.
export function createGame(seed = 7, opts = {}) {
  const rng = mulberry32(seed);
  const save = makeSaveState();
  const g = {
    seed,
    rng,
    mode: 'play',
    time: 0,
    wave: opts.wave ?? 1,
    waveTime: CFG.WAVES[(opts.wave ?? 1) - 1].secs,
    score: opts.score ?? 0,
    best: save.best,
    runs: save.runs,
    lives: opts.lives ?? CFG.LIVES,
    light: opts.light ?? CFG.LIGHT_MAX,
    flash: opts.flash ?? 0,
    seeds: opts.seeds ?? 0,
    multiplier: 1,
    multIndex: 0,
    glow: 0, // unbanked graze points — BANK ([B]) cashes them in, death loses them
    sporesEaten: 0,
    maxChain: 1,
    bossSlain: false,
    queenKills: 0,
    player: { x: CFG.W / 2, y: CFG.H - 170, vx: 0, vy: 0, r: CFG.PLAYER_R, angle: -Math.PI / 2, invuln: 0, trail: [] },
    spores: [],
    thorns: [],
    bats: [],
    blooms: [],
    queen: null,
    floats: [],
    death: null, // { kind: 'THORN' | 'LIGHT' | 'BAT', text: string }
    stats: { grazed: 0, eaten: 0, flashed: 0, planted: 0, banked: 0 },
    cardTaken: null,
    paused: false,
    speedBonus: 0,
    grazeBonus: 0,
  };
  spawnWave(g, rng);
  return g;
}

function waveCfg(g) {
  return CFG.WAVES[g.wave - 1];
}

function spawnWave(g, rng) {
  const c = waveCfg(g);
  const F = CFG.FIELD;
  g.spores = [];
  g.thorns = [];
  g.bats = [];
  g.waveTime = c.secs;
  for (let i = 0; i < c.spores; i++) {
    g.spores.push({
      x: range(rng, F.x + 40, F.x + F.w - 40),
      y: range(rng, F.y + 40, F.y + F.h - 60),
      r: CFG.SPORE_R,
      vx: range(rng, -14, 14),
      vy: range(rng, -10, 10),
      phase: range(rng, 0, Math.PI * 2),
      eaten: false,
    });
  }
  // thorn placement follows the wave's named pattern, so each wave reads different
  const n = c.thorns;
  if (c.pattern === 'wall') {
    for (let i = 0; i < n; i++) {
      const row = i % 2;
      g.thorns.push({
        x: F.x + 220 + (i % 7) * 130,
        y: F.y + 90 + row * 260 + range(rng, -20, 20),
        r: range(rng, 15, 20),
        angle: range(rng, 0, Math.PI * 2),
        spin: range(rng, -0.4, 0.4),
        vx: 0, vy: 0, grazeCd: 0, kind: 'thorn',
      });
    }
  } else if (c.pattern === 'spiral') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rad = 60 + i * 22;
      g.thorns.push({
        x: CFG.W / 2 + Math.cos(a) * rad,
        y: F.y + F.h / 2 + Math.sin(a) * rad * 0.7,
        r: range(rng, 14, 19),
        angle: a,
        spin: 0.6,
        vx: 0, vy: 0, grazeCd: 0, kind: 'thorn',
      });
    }
  } else if (c.pattern === 'crossfire') {
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      g.thorns.push({
        x: fromLeft ? F.x + 60 + (i % 6) * 40 : F.x + F.w - 60 - (i % 6) * 40,
        y: F.y + 60 + (i % 5) * 90,
        r: range(rng, 14, 19),
        angle: range(rng, 0, Math.PI * 2),
        spin: range(rng, -0.5, 0.5),
        vx: fromLeft ? 26 : -26, vy: 0, grazeCd: 0, kind: 'thorn',
      });
    }
  } else {
    for (let i = 0; i < n; i++) {
      g.thorns.push({
        x: range(rng, F.x + 70, F.x + F.w - 70),
        y: range(rng, F.y + 60, F.y + F.h - 90),
        r: range(rng, 14, 20),
        angle: range(rng, 0, Math.PI * 2),
        spin: range(rng, -0.5, 0.5),
        vx: range(rng, -12, 12), vy: range(rng, -8, 8), grazeCd: 0, kind: 'thorn',
      });
    }
  }
  for (let i = 0; i < c.bats; i++) {
    g.bats.push({
      x: range(rng, F.x + 60, F.x + F.w - 60),
      y: range(rng, F.y + 40, F.y + 160),
      vx: 0, vy: 0,
      flap: range(rng, 0, Math.PI * 2),
      kind: 'bat',
    });
  }
  if (c.boss) {
    g.queen = {
      x: CFG.W / 2, y: F.y + 92,
      hp: CFG.QUEEN.HP, maxHp: CFG.QUEEN.HP,
      state: 'BLOOM', stateT: CFG.QUEEN.STATE_SECS.BLOOM,
      angle: 0, burstN: 0,
    };
  } else {
    g.queen = null;
  }
  // blooms planted last wave burst into spores now
  for (const b of g.blooms) {
    for (let i = 0; i < CFG.BLOOM_YIELD; i++) {
      const a = (i / CFG.BLOOM_YIELD) * Math.PI * 2;
      g.spores.push({
        x: b.x + Math.cos(a) * 26, y: b.y + Math.sin(a) * 26,
        r: CFG.SPORE_R, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30 - 12,
        phase: range(rng, 0, Math.PI * 2), eaten: false,
      });
    }
  }
  g.blooms = [];
}

function addFloat(g, x, y, text, color) {
  g.floats.push({ x, y, text, color: color || '#ffd76a', life: 1.1 });
}

function dist(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function loseLife(g, kind, text) {
  const p = g.player;
  if (p.invuln > 0) return;
  g.lives -= 1;
  g.multiplier = 1;
  g.multIndex = 0;
  g.glow = 0; // death loses the unbanked glow — that is the risk
  if (g.lives <= 0) {
    g.mode = 'gameover';
    g.death = { kind, text };
    g.best = Math.max(g.best, g.score);
  } else {
    p.x = CFG.W / 2;
    p.y = CFG.H - 170;
    p.vx = 0; p.vy = 0;
    p.invuln = 2.0;
    addFloat(g, p.x, p.y - 30, text, '#ff7a6a');
  }
}

// [B] BANK THE GLOW — cash the multiplier in now (safe) or keep flying (risk)
export function bankGlow(g) {
  if (g.mode !== 'play' || g.glow <= 0) return 0;
  const banked = g.glow;
  g.score += banked;
  g.stats.banked += banked;
  addFloat(g, g.player.x, g.player.y - 34, `BANKED +${banked}`, '#ffe9a8');
  g.glow = 0;
  g.multiplier = 1;
  g.multIndex = 0;
  return banked;
}

// [F] FLASH — spend 1 FLASH, clear thorns and bats in a 3m burst
export function doFlash(g) {
  if (g.mode !== 'play' || g.flash <= 0) return 0;
  g.flash -= 1;
  g.stats.flashed += 1;
  const p = g.player;
  let cleared = 0;
  g.thorns = g.thorns.filter((t) => {
    if (dist(p.x, p.y, t.x, t.y) < CFG.FLASH_RADIUS) { cleared++; return false; }
    return true;
  });
  g.bats = g.bats.filter((b) => {
    if (dist(p.x, p.y, b.x, b.y) < CFG.FLASH_RADIUS) { cleared++; return false; }
    return true;
  });
  addFloat(g, p.x, p.y - 34, 'FLASH!', '#fff3c4');
  return cleared;
}

// [S] PLANT A BLOOM — spend 5 spores, a bloom grows here and drops 20 next wave
export function plantBloom(g) {
  if (g.mode !== 'play' || g.seeds < CFG.SEED_COST) return false;
  g.seeds -= CFG.SEED_COST;
  g.stats.planted += 1;
  g.blooms.push({ x: g.player.x, y: g.player.y + 26, grown: 0 });
  addFloat(g, g.player.x, g.player.y - 34, 'BLOOM PLANTED', '#b8f7a8');
  return true;
}

// PICK-1-OF-3 between waves — the card changes how the next wave plays
export function applyCard(g, cardId) {
  if (cardId === 'glow') g.grazeBonus += 12;
  if (cardId === 'flash') g.flash += 1;
  if (cardId === 'wings') g.speedBonus += 40;
  g.cardTaken = cardId;
}

export function nextWave(g) {
  if (g.wave >= CFG.WAVES.length) {
    // DAWN survived: the garden is won — loop back to wave 1, harder light drain
    g.wave = 1;
  } else {
    g.wave += 1;
  }
  g.mode = 'play';
  spawnWave(g, g.rng);
}

export function restart(g) {
  const seed = g.seed;
  const fresh = createGame(seed, {});
  fresh.best = g.best;
  fresh.runs = g.runs + 1;
  return fresh;
}

// One frame. input: { up, down, left, right, mx, my, mouseDown, bank, flash, plant, restart }
// Edge actions (bank/flash/plant/restart) are consumed here, once per press.
export function step(g, dt, input = {}) {
  if (g.mode === 'gameover' || g.mode === 'decision') {
    if (input.restart && g.mode === 'gameover') return restart(g);
    return g;
  }
  if (g.paused) {
    if (input.pause) g.paused = false;
    return g;
  }
  if (input.pause) { g.paused = true; return g; }
  if (input.restart) return restart(g);
  if (input.bank) bankGlow(g);
  if (input.flash) doFlash(g);
  if (input.plant) plantBloom(g);

  g.time += dt;
  const p = g.player;
  const slow = g.light < CFG.LIGHT_SLOW_BELOW;
  const speed = (slow ? CFG.SPEED_SLOW : CFG.SPEED) + g.speedBonus;

  // movement: keyboard velocity, or mouse — the firefly follows the pointer
  let ax = 0, ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (ax || ay) {
    const len = Math.hypot(ax, ay);
    p.vx = (ax / len) * speed;
    p.vy = (ay / len) * speed;
  } else if (input.mouseDown && input.mx !== undefined) {
    const dx = input.mx - p.x, dy = input.my - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      p.vx = (dx / d) * speed;
      p.vy = (dy / d) * speed;
    } else { p.vx = 0; p.vy = 0; }
  } else {
    p.vx *= 0.86;
    p.vy *= 0.86;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const F = CFG.FIELD;
  p.x = Math.max(F.x + p.r, Math.min(F.x + F.w - p.r, p.x));
  p.y = Math.max(F.y + p.r, Math.min(F.y + F.h - p.r, p.y));
  if (Math.hypot(p.vx, p.vy) > 20) p.angle = Math.atan2(p.vy, p.vx);
  p.invuln = Math.max(0, p.invuln - dt);
  p.trail.push({ x: p.x, y: p.y, life: 0.5 });
  if (p.trail.length > 14) p.trail.shift();
  for (const t of p.trail) t.life -= dt;

  // light dims as you fly; spores refill it
  g.light = Math.max(0, g.light - CFG.LIGHT_DRAIN * dt);
  if (g.light <= 0) {
    loseLife(g, 'LIGHT', 'LIGHT FADED — YOU FLEW TOO LONG IN THE DARK');
    if (g.mode === 'gameover') return g;
  }

  // spores drift, bob, and get eaten
  for (const s of g.spores) {
    if (s.eaten) continue;
    s.x += s.vx * dt;
    s.y += s.vy * dt + Math.sin(g.time * 2 + s.phase) * 12 * dt;
    if (s.x < F.x + 20 || s.x > F.x + F.w - 20) s.vx *= -1;
    if (s.y < F.y + 20 || s.y > F.y + F.h - 20) s.vy *= -1;
    if (dist(p.x, p.y, s.x, s.y) < p.r + s.r + 4) {
      s.eaten = true;
      const pts = CFG.SPORE_SCORE * g.multiplier;
      g.score += pts;
      g.light = Math.min(CFG.LIGHT_MAX, g.light + CFG.LIGHT_PER_SPORE);
      g.seeds += 1;
      g.sporesEaten += 1;
      g.stats.eaten += 1;
      if (g.sporesEaten % CFG.FLASH_PER_SPORES === 0) {
        g.flash += 1;
        addFloat(g, s.x, s.y - 16, 'FLASH +1', '#fff3c4');
      }
    }
  }
  g.spores = g.spores.filter((s) => !s.eaten);

  // thorns: graze band raises the multiplier, touch costs a life
  for (const t of g.thorns) {
    t.angle += t.spin * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    if (t.x < F.x + 30 || t.x > F.x + F.w - 30) t.vx *= -1;
    if (t.y < F.y + 30 || t.y > F.y + F.h - 30) t.vy *= -1;
    t.grazeCd = Math.max(0, t.grazeCd - dt);
    const d = dist(p.x, p.y, t.x, t.y);
    const grazeR = CFG.GRAZE_R + g.grazeBonus;
    if (p.invuln <= 0 && d < p.r + t.r) {
      loseLife(g, 'THORN', 'THORN HIT — YOU FLEW INTO A THORN');
      if (g.mode === 'gameover') return g;
    } else if (t.grazeCd <= 0 && d < p.r + t.r + grazeR && d >= p.r + t.r) {
      t.grazeCd = 1.2;
      g.stats.grazed += 1;
      g.glow += CFG.GRAZE_SCORE;
      if (g.multIndex < CFG.MULT_STEPS.length - 1) {
        g.multIndex += 1;
        g.multiplier = CFG.MULT_STEPS[g.multIndex];
        g.maxChain = Math.max(g.maxChain, g.multiplier);
      }
      addFloat(g, p.x, p.y - 26, `GRAZE! +${CFG.GRAZE_SCORE}`, '#ffd76a');
    }
  }

  // bats hunt the firefly
  for (const b of g.bats) {
    b.flap += dt * 10;
    const dx = p.x - b.x, dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    const bs = 62 + g.wave * 4;
    b.vx = (dx / d) * bs;
    b.vy = (dy / d) * bs;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (p.invuln <= 0 && d < p.r + 16) {
      loseLife(g, 'BAT', 'BAT CAUGHT YOU — 11m WAS TOO CLOSE');
      if (g.mode === 'gameover') return g;
    }
  }

  // the queen: BLOOM (graze the crown to hurt her) -> SPIN (dodge) -> BURST (12 thorns)
  const q = g.queen;
  if (q) {
    q.stateT -= dt;
    q.angle += dt * 0.5;
    if (q.state === 'BLOOM') {
      const d = dist(p.x, p.y, q.x, q.y);
      if (p.invuln <= 0 && d < 96 && d > 34) {
        // grazing the crown hurts the queen
        q.hp -= 1;
        g.score += 100;
        addFloat(g, q.x, q.y - 70, 'QUEEN HIT! +100', '#ff9ad5');
        p.invuln = 0.6;
        if (q.hp <= 0) {
          g.score += 500;
          g.bossSlain = true;
          g.queenKills += 1;
          addFloat(g, q.x, q.y - 90, 'THE QUEEN BURSTS! +500', '#ff9ad5');
          g.queen = null;
        }
      }
    }
    if (q && q.stateT <= 0) {
      const i = CFG.QUEEN.STATES.indexOf(q.state);
      const next = CFG.QUEEN.STATES[(i + 1) % CFG.QUEEN.STATES.length];
      q.state = next;
      q.stateT = CFG.QUEEN.STATE_SECS[next];
      if (next === 'BURST') {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          g.thorns.push({
            x: q.x, y: q.y + 30, r: 14, angle: a, spin: 0.8,
            vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 + 30, grazeCd: 0, kind: 'thorn',
          });
        }
      }
    }
  }

  // blooms grow
  for (const b of g.blooms) b.grown = Math.min(1, b.grown + dt * 0.2);

  // floats fade
  for (const f of g.floats) { f.life -= dt; f.y -= 22 * dt; }
  g.floats = g.floats.filter((f) => f.life > 0);

  // wave timer: at zero the wave clears and the player picks 1 of 3
  g.waveTime -= dt;
  if (g.waveTime <= 0) {
    g.waveTime = 0;
    g.mode = 'decision';
  }
  return g;
}

// The proof screen's numbers — the game-over shot and the sim both read these.
export function proofLines(g) {
  return [
    `FINAL SCORE ${g.score.toLocaleString('en-US')}`,
    `SPORES EATEN ${g.stats.eaten}`,
    `GRAZES ${g.stats.grazed} · MAX CHAIN x${g.maxChain}`,
    `FLASHES USED ${g.stats.flashed} · BLOOMS PLANTED ${g.stats.planted}`,
    `GLOW BANKED ${g.stats.banked}`,
    `BOSS SLAIN: ${g.bossSlain ? 'THE THORN QUEEN' : 'NOT YET'}`,
    `BEST ${Math.max(g.best, g.score).toLocaleString('en-US')} · RUNS ${g.runs}`,
  ];
}
