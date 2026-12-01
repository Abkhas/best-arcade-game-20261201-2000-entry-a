// FIREFLY HARVEST — boot + loop. One frame per tick, input read every frame,
// restart instant on R. ?shot=cover|decision|gameover|starfall&seed=N stages a
// screenshot instead of playing (window.__shotReady when painted).
import { CFG } from './config.js';
import { createGame, step, applyCard, nextWave } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { paintShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

if (shot) {
  // screenshot mode: stage, paint, signal ready — no loop, no clock
  paintShot(ctx, shot, seed);
  window.__shotReady = true;
} else {
  const input = createInput(canvas);
  let g = createGame(seed, {});
  let last = performance.now();
  let prevEaten = 0, prevGrazed = 0, prevScore = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const edges = input.consumeEdges();
    if (g.mode === 'decision' && edges.cardPick) {
      // PICK-1-OF-3: take the card, then the next wave begins
      applyCard(g, CFG.CARDS[edges.cardPick - 1].id);
      nextWave(g);
      sfx.wave();
    } else {
      const stepped = step(g, dt, {
        ...edges,
        up: input.up, down: input.down, left: input.left, right: input.right,
        mx: input.mx, my: input.my, mouseDown: input.mouseDown,
      });
      if (stepped) g = stepped;
    }
    // sounds on the events that changed this frame
    if (g.stats.eaten > prevEaten) sfx.eat();
    if (g.score > prevScore && edges.bank) sfx.bank();
    if (edges.flash) sfx.flash();
    prevEaten = g.stats.eaten;
    prevScore = g.score;
    render(ctx, g, g.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
