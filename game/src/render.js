// FIREFLY HARVEST — render: draws ONLY. The world decides, this file paints.
// The garden is PAINTED, not flat vector: every surface is a gradient, every
// light source pools on the ground, every sprite is a silhouette with a glow.
// One HUD skin everywhere: warm wood plaque, gold border, one serif font.
import { CFG } from './config.js';
import { mulberry32, range } from './random.js';
import { proofLines } from './world.js';

const SERIF = 'Georgia, "Noto Serif", serif';
const GOLD = '#ffd76a';
const GOLD_DIM = '#d4a24e';
const INK = '#f7ead0';
const DARK = 'rgba(24,16,8,0.90)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plaque(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = DARK;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = GOLD_DIM;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 1.5);
  ctx.lineTo(x + w - 10, y + 1.5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,215,106,0.35)';
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function glow(ctx, x, y, r, color, alpha) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function blob(ctx, x, y, rx, ry, color, alpha) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The garden itself — deterministic from a fixed seed, so every render paints
// the same trees, mushrooms, lanterns and fireflies.
function gardenLayout() {
  const rng = mulberry32(99);
  const F = CFG.FIELD;
  const trees = [];
  for (let i = 0; i < 6; i++) {
    trees.push({
      x: F.x + 70 + i * 190 + range(rng, -30, 30),
      y: F.y + 34 + range(rng, 0, 20),
      s: range(rng, 1.3, 1.85),
      hue: rng(),
    });
  }
  // two more trees rooted on the field's side edges, canopies reaching in
  trees.push({ x: F.x + 26, y: F.y + 300, s: 1.5, hue: 0.7 });
  trees.push({ x: F.x + F.w - 26, y: F.y + 330, s: 1.4, hue: 0.3 });
  const mushrooms = [];
  for (let i = 0; i < 8; i++) {
    mushrooms.push({ x: range(rng, F.x + 50, F.x + F.w - 50), y: range(rng, F.y + F.h - 130, F.y + F.h - 30), s: range(rng, 0.7, 1.3) });
  }
  const flowers = [];
  for (let i = 0; i < 16; i++) {
    flowers.push({ x: range(rng, F.x + 40, F.x + F.w - 40), y: range(rng, F.y + 200, F.y + F.h - 24), c: ['#ff9ad5', '#ffd76a', '#b8f7a8', '#9ad5ff'][i % 4], s: range(rng, 0.7, 1.2) });
  }
  const lanterns = [
    { x: F.x + 120, y: F.y + F.h - 60 },
    { x: F.x + F.w - 120, y: F.y + F.h - 70 },
    { x: CFG.W / 2 + 300, y: F.y + 50 },
  ];
  const flies = [];
  for (let i = 0; i < 14; i++) {
    flies.push({ x: range(rng, F.x + 40, F.x + F.w - 40), y: range(rng, F.y + 60, F.y + F.h - 60), ph: range(rng, 0, Math.PI * 2), sp: range(rng, 0.4, 1.1) });
  }
  // bushes mid-field — dark green masses with a gold rim where the light hits
  const bushes = [];
  for (let i = 0; i < 5; i++) {
    bushes.push({ x: range(rng, F.x + 120, F.x + F.w - 120), y: range(rng, F.y + 240, F.y + F.h - 90), s: range(rng, 0.9, 1.4) });
  }
  // warm light pools on the ground — the garden glows, it is not flat dark earth
  const pools = [];
  for (let i = 0; i < 6; i++) {
    pools.push({ x: range(rng, F.x + 140, F.x + F.w - 140), y: range(rng, F.y + 120, F.y + F.h - 60), rx: range(rng, 150, 240), ry: range(rng, 50, 85) });
  }
  return { trees, mushrooms, flowers, lanterns, flies, bushes, pools };
}

function drawBush(ctx, b) {
  const x = b.x, y = b.y, k = b.s;
  blob(ctx, x, y, 52 * k, 30 * k, '#1c3010', 0.9);
  blob(ctx, x - 22 * k, y - 8 * k, 30 * k, 20 * k, '#2e4a1a', 0.9);
  blob(ctx, x + 24 * k, y - 6 * k, 28 * k, 18 * k, '#2e4a1a', 0.9);
  blob(ctx, x - 10 * k, y - 22 * k, 26 * k, 14 * k, '#c9a44a', 0.4);
  blob(ctx, x + 16 * k, y - 18 * k, 20 * k, 12 * k, '#e8c96a', 0.35);
}

function drawTree(ctx, t, s) {
  const x = t.x, y = t.y, k = t.s;
  // soft shadow rooting the tree to the ground
  blob(ctx, x, y + 72 * k, 56 * k, 14 * k, '#000000', 0.3);
  // trunk: warm brown gradient, slightly leaning
  const tg = ctx.createLinearGradient(x - 8 * k, 0, x + 8 * k, 0);
  tg.addColorStop(0, '#3a2413');
  tg.addColorStop(0.5, '#6b4423');
  tg.addColorStop(1, '#2a1a0c');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(x - 9 * k, y + 70 * k);
  ctx.quadraticCurveTo(x - 4 * k, y, x - 2 * k, y - 46 * k);
  ctx.lineTo(x + 2 * k, y - 46 * k);
  ctx.quadraticCurveTo(x + 4 * k, y, x + 9 * k, y + 70 * k);
  ctx.closePath();
  ctx.fill();
  // canopy: layered warm blobs — gold where the moon hits, deep green in shade
  const blobs = [
    [-34, -58, 34, 26], [0, -72, 40, 30], [34, -58, 32, 24],
    [-16, -40, 30, 22], [18, -40, 28, 20], [0, -52, 36, 26],
  ];
  for (const [dx, dy, rx, ry] of blobs) {
    blob(ctx, x + dx * k, y + dy * k, rx * k, ry * k, t.hue > 0.5 ? '#7a9a3a' : '#5d7a2e', 0.9);
  }
  blob(ctx, x - 12 * k, y - 78 * k, 26 * k, 16 * k, '#c9a44a', 0.55);
  blob(ctx, x + 14 * k, y - 66 * k, 20 * k, 13 * k, '#e8c96a', 0.5);
  // glowing apples in the canopy
  const rng = mulberry32(7 + Math.round(x));
  for (let i = 0; i < 5; i++) {
    const ax = x + range(rng, -30, 30) * k, ay = y + range(rng, -70, -40) * k;
    glow(ctx, ax, ay, 10 * k, 'rgba(255,190,80,0.9)', 0.9);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.2 * k, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushroom(ctx, m) {
  const x = m.x, y = m.y, k = m.s;
  const sg = ctx.createLinearGradient(x - 4 * k, 0, x + 4 * k, 0);
  sg.addColorStop(0, '#e8d9b8');
  sg.addColorStop(1, '#a88f66');
  ctx.fillStyle = sg;
  ctx.fillRect(x - 3.5 * k, y - 14 * k, 7 * k, 14 * k);
  const cg = ctx.createRadialGradient(x - 4 * k, y - 16 * k, 2, x, y - 14 * k, 16 * k);
  cg.addColorStop(0, '#ff8a5c');
  cg.addColorStop(0.6, '#d94f3d');
  cg.addColorStop(1, '#7a2418');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(x, y - 14 * k, 15 * k, 9 * k, 0, Math.PI, 0);
  ctx.fill();
  glow(ctx, x, y - 12 * k, 18 * k, 'rgba(255,140,90,0.55)', 0.8);
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  for (const [dx, dy] of [[-7, -18], [2, -21], [8, -17]]) {
    ctx.beginPath();
    ctx.arc(x + dx * k, y + dy * k, 1.6 * k, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlower(ctx, f, t) {
  const x = f.x + Math.sin(t * 0.8 + f.x) * 2, y = f.y, k = f.s;
  ctx.strokeStyle = '#4a7a2e';
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3 * k, y - 8 * k, x, y - 14 * k);
  ctx.stroke();
  glow(ctx, x, y - 16 * k, 9 * k, f.c, 0.7);
  ctx.fillStyle = f.c;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 4.5 * k, y - 16 * k + Math.sin(a) * 4.5 * k, 3.2 * k, 3.2 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x, y - 16 * k, 2.4 * k, 0, Math.PI * 2);
  ctx.fill();
}

function drawLantern(ctx, l, t) {
  const x = l.x, y = l.y;
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 34);
  ctx.lineTo(x, y - 26);
  ctx.stroke();
  const flick = 0.85 + Math.sin(t * 3 + x) * 0.1;
  glow(ctx, x, y - 30, 46 * flick, 'rgba(255,180,70,0.8)', 0.9);
  const lg = ctx.createRadialGradient(x - 3, y - 33, 1, x, y - 30, 12);
  lg.addColorStop(0, '#fff3c4');
  lg.addColorStop(0.6, '#ffb347');
  lg.addColorStop(1, '#c47a1e');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(x, y - 30, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(x - 11, y - 40, 22, 3);
  ctx.fillRect(x - 11, y - 22, 22, 3);
  // light pool on the ground
  blob(ctx, x, y + 36, 60, 16, '#ffb347', 0.28);
}

function drawThorn(ctx, th, t) {
  const x = th.x, y = th.y, r = th.r;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(th.angle + t * th.spin * 0.2);
  // dark purple spiky star with a hot core
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const tg = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
  tg.addColorStop(0, '#5a2a6e');
  tg.addColorStop(0.7, '#2e1440');
  tg.addColorStop(1, '#160a24');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#8a3aa8';
  ctx.stroke();
  // red-hot tips
  ctx.fillStyle = '#ff4a3d';
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3d1a55';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  glow(ctx, x, y, r * 2.2, 'rgba(120,40,160,0.35)', 0.6);
}

function drawSpore(ctx, s, t) {
  const bob = Math.sin(t * 2 + s.phase) * 3;
  const x = s.x, y = s.y + bob;
  glow(ctx, x, y, 22, 'rgba(255,210,110,0.75)', 0.9);
  const sg = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, s.r);
  sg.addColorStop(0, '#fffbe8');
  sg.addColorStop(0.5, '#ffd76a');
  sg.addColorStop(1, '#c47a1e');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(x, y, s.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 2.5, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBat(ctx, b, t) {
  const flap = Math.sin(b.flap) * 0.55;
  const x = b.x, y = b.y + Math.sin(t * 3 + b.flap) * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3); // bats read BIG — wings wide, not thorn-sized
  const dir = b.vx >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  // wide wings, flapping
  ctx.fillStyle = '#1c1030';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.7);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 16, -16, side * 30, -4);
    ctx.quadraticCurveTo(side * 18, 2, side * 12, 6);
    ctx.quadraticCurveTo(side * 6, 8, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // body
  const bg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10);
  bg.addColorStop(0, '#4a2a5e');
  bg.addColorStop(1, '#1c1030');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // ears + red eyes — what tells a bat from a thorn at a glance
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.moveTo(-6, -5); ctx.lineTo(-4, -12); ctx.lineTo(-1, -6);
  ctx.moveTo(6, -5); ctx.lineTo(4, -12); ctx.lineTo(1, -6);
  ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-3.5, -1, 1.8, 0, Math.PI * 2);
  ctx.arc(3.5, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawQueen(ctx, q, t) {
  if (!q) return;
  const x = q.x, y = q.y;
  const pulse = 1 + Math.sin(t * 2) * 0.04;
  glow(ctx, x, y, 150 * pulse, 'rgba(200,60,160,0.4)', 0.8);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  // outer petals — magenta thorn-flower
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + q.angle * 0.15;
    const px = Math.cos(a) * 44, py = Math.sin(a) * 30;
    const pg = ctx.createRadialGradient(px, py, 2, px, py, 30);
    pg.addColorStop(0, '#ff7ad5');
    pg.addColorStop(0.6, '#a83a8a');
    pg.addColorStop(1, '#4a1440');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, 30, 18, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // thorn crown ring
  ctx.fillStyle = '#2e1440';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = i % 2 === 0 ? 34 : 24;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a3aa8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // face: glowing eyes in the dark centre
  const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  fg.addColorStop(0, '#3d1a55');
  fg.addColorStop(1, '#160a24');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5c8a';
  ctx.beginPath();
  ctx.ellipse(-9, -4, 4, 6, 0.2, 0, Math.PI * 2);
  ctx.ellipse(9, -4, 4, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(-9, -4, 1.6, 0, Math.PI * 2);
  ctx.arc(9, -4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // HP pips in the crown — 3 of 5 lit (the number also lives in the HUD plaque)
  for (let i = 0; i < q.maxHp; i++) {
    const px = -28 + i * 14, py = -34;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < q.hp ? '#ffd76a' : '#3d1a55';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  ctx.restore();
}

function drawBloom(ctx, b, t) {
  const x = b.x, y = b.y, k = 0.6 + b.grown * 0.5;
  ctx.strokeStyle = '#4a7a2e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.quadraticCurveTo(x + 4, y - 6, x, y - 18 * k);
  ctx.stroke();
  glow(ctx, x, y - 24 * k, 26 * k, 'rgba(140,255,170,0.6)', 0.8);
  ctx.fillStyle = '#7ae08a';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 9 * k, y - 24 * k + Math.sin(a) * 9 * k, 7 * k, 7 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x, y - 24 * k, 5 * k, 0, Math.PI * 2);
  ctx.fill();
  // the yield, written on the petal — the number lives in the world
  text(ctx, '20', x, y - 24 * k, 12, '#1c3a10', 'center', 'bold');
}

function drawPlayer(ctx, g, t) {
  const p = g.player;
  // fading trail
  for (const tr of p.trail) {
    if (tr.life <= 0) continue;
    glow(ctx, tr.x, tr.y, 14, 'rgba(255,200,90,0.5)', Math.max(0, tr.life));
  }
  const auraR = 44 + g.multiplier * 5;
  // the aura IS the multiplier — its size and number read at a glance
  glow(ctx, p.x, p.y, auraR * 1.6, 'rgba(255,190,80,0.5)', 0.9);
  glow(ctx, p.x, p.y, auraR, 'rgba(255,220,130,0.7)', 0.9);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + Math.PI / 2);
  // wings: translucent, flapping, BIG enough to see
  const flap = Math.sin(t * 18) * 0.5;
  ctx.fillStyle = 'rgba(255,250,220,0.6)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.4));
    ctx.beginPath();
    ctx.ellipse(side * 10, -7, 13, 6.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // body: golden firefly with a dark outline so it reads against its own glow
  const bg = ctx.createRadialGradient(0, -3, 1, 0, 0, 17);
  bg.addColorStop(0, '#fffbe8');
  bg.addColorStop(0.5, '#ffd76a');
  bg.addColorStop(1, '#c47a1e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7a4a10';
  ctx.stroke();
  ctx.fillStyle = '#7a4a10';
  ctx.beginPath();
  ctx.ellipse(0, -11, 6.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1008';
  ctx.beginPath();
  ctx.arc(-2.6, -12, 1.5, 0, Math.PI * 2);
  ctx.arc(2.6, -12, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // FLASH charges live on the wings — three dots of light
  for (let i = 0; i < 3; i++) {
    const fx = -10 + i * 10, fy = 10;
    if (i < g.flash) {
      glow(ctx, fx, fy, 7, 'rgba(255,243,196,0.9)', 1);
      ctx.fillStyle = '#fff3c4';
    } else {
      ctx.fillStyle = 'rgba(120,100,60,0.6)';
    }
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the multiplier, written in the aura — never only in a panel
  if (g.multiplier > 1) {
    text(ctx, `x${g.multiplier}`, p.x, p.y + 30, 20, GOLD, 'center', 'bold');
  }
  if (p.invuln > 0 && Math.floor(t * 8) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWorld(ctx, g, t, dim = 0) {
  const W = CFG.W, H = CFG.H, F = CFG.FIELD;
  // night sky: deep indigo melting into warm purple at the horizon
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0d0a2e');
  sky.addColorStop(0.45, '#241448');
  sky.addColorStop(0.8, '#4a2140');
  sky.addColorStop(1, '#2a1408');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // moon + its wash of light
  glow(ctx, 150, 130, 180, 'rgba(230,220,255,0.5)', 0.9);
  const mg = ctx.createRadialGradient(138, 122, 4, 150, 130, 44);
  mg.addColorStop(0, '#fffbe8');
  mg.addColorStop(0.8, '#e8ddb0');
  mg.addColorStop(1, '#c9b878');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(150, 130, 38, 0, Math.PI * 2);
  ctx.fill();
  // stars
  const srng = mulberry32(5);
  for (let i = 0; i < 70; i++) {
    const sx = srng() * W, sy = srng() * 300;
    ctx.fillStyle = `rgba(255,255,230,${0.25 + srng() * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, srng() * 1.4 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant tree line — soft dark silhouettes behind the garden
  for (let i = 0; i < 12; i++) {
    const x = 40 + i * 105;
    blob(ctx, x, F.y + 30, 70, 46, '#12082a', 0.85);
  }
  // ground: warm earth, lighter where the garden glows
  const gr = ctx.createLinearGradient(0, F.y, 0, F.y + F.h);
  gr.addColorStop(0, '#4a3418');
  gr.addColorStop(0.5, '#3a2812');
  gr.addColorStop(1, '#241608');
  ctx.fillStyle = gr;
  ctx.fillRect(F.x, F.y, F.w, F.h);
  // speckled earth texture
  const grng = mulberry32(31);
  for (let i = 0; i < 420; i++) {
    const sx = F.x + grng() * F.w, sy = F.y + grng() * F.h;
    ctx.fillStyle = grng() > 0.5 ? 'rgba(255,200,120,0.08)' : 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.arc(sx, sy, grng() * 2.4 + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const garden = gardenLayout();
  // warm light pools first — they sit UNDER the plants, not over them
  for (const p of garden.pools) blob(ctx, p.x, p.y, p.rx, p.ry, '#ffb347', 0.14);
  // a winding lighter path through the garden
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#e8c96a';
  for (let i = 0; i < 9; i++) {
    const px = F.x + 140 + i * 120;
    const py = F.y + 300 + Math.sin(i * 0.9) * 70;
    ctx.beginPath();
    ctx.ellipse(px, py, 95, 34, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const b of garden.bushes) drawBush(ctx, b);
  // grass tufts along the field edges
  ctx.strokeStyle = '#4a6a26';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 40; i++) {
    const gx = F.x + 14 + (i / 40) * (F.w - 28);
    const gy = F.y + F.h - 6 - (i % 3) * 3;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 9, gx + 6, gy - 12);
    ctx.moveTo(gx + 6, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 8, gx + 9, gy - 11);
    ctx.stroke();
  }

  for (const tr of garden.trees) drawTree(ctx, tr, t);
  for (const l of garden.lanterns) drawLantern(ctx, l, t);
  for (const m of garden.mushrooms) drawMushroom(ctx, m);
  for (const f of garden.flowers) drawFlower(ctx, f, t);
  // ambient fireflies drifting through the garden
  for (const fl of garden.flies) {
    const fx = fl.x + Math.sin(t * fl.sp + fl.ph) * 18;
    const fy = fl.y + Math.cos(t * fl.sp * 0.8 + fl.ph) * 10;
    glow(ctx, fx, fy, 8, 'rgba(255,210,110,0.7)', 0.7);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // the distance to the bats, written on the ground
  if (g.bats.length > 0) {
    const b = g.bats[0];
    text(ctx, '11m', b.x, F.y + F.h - 16, 14, '#ff9a8a', 'center', 'bold');
  }
  for (const b of g.blooms) drawBloom(ctx, b, t);
  for (const th of g.thorns) drawThorn(ctx, th, t);
  for (const s of g.spores) drawSpore(ctx, s, t);
  for (const b of g.bats) drawBat(ctx, b, t);
  drawQueen(ctx, g.queen, t);
  if (g.mode !== 'gameover') drawPlayer(ctx, g, t);
  // floating numbers — the score feedback lives where the action happened
  for (const f of g.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center', 'bold');
    ctx.restore();
  }
  // vignette: the edges darken as LIGHT fades — the vital you can SEE
  const dark = 0.25 + (1 - g.light / 100) * 0.45 + dim;
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(6,2,16,${Math.min(0.85, dark)})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  if (dim > 0) {
    ctx.fillStyle = `rgba(8,4,20,${dim * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawLives(ctx, x, y, lives) {
  text(ctx, 'LIVES', x, y, 11, GOLD_DIM, 'left', 'bold');
  for (let i = 0; i < 3; i++) {
    const lx = x + 8 + i * 26, ly = y + 22;
    if (i < lives) {
      glow(ctx, lx, ly, 12, 'rgba(255,200,90,0.8)', 0.9);
      ctx.fillStyle = '#ffd76a';
    } else {
      ctx.fillStyle = 'rgba(90,70,40,0.7)';
    }
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLightBar(ctx, x, y, w, light) {
  text(ctx, `LIGHT ${Math.round(light)}%`, x, y, 11, GOLD_DIM, 'left', 'bold');
  rr(ctx, x, y + 8, w, 12, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  const lg = ctx.createLinearGradient(x, 0, x + w, 0);
  lg.addColorStop(0, '#c47a1e');
  lg.addColorStop(1, '#ffd76a');
  ctx.fillStyle = lg;
  if (light > 0) {
    rr(ctx, x, y + 8, Math.max(8, (w * light) / 100), 12, 6);
    ctx.fill();
  }
  if (light < 30) text(ctx, 'DIM!', x + w + 10, y + 14, 11, '#ff7a6a', 'left', 'bold');
}

function drawHUD(ctx, g) {
  const W = CFG.W;
  // top-left: lives + light
  plaque(ctx, 16, 10, 300, 58);
  drawLives(ctx, 30, 26, g.lives);
  drawLightBar(ctx, 128, 26, 150, g.light);
  // top-centre: the score, big — and the wave + timer under it
  plaque(ctx, 400, 8, 480, 62);
  text(ctx, `SCORE ${g.score.toLocaleString('en-US')}`, 640, 28, 34, GOLD, 'center', 'bold');
  const wv = CFG.WAVES[g.wave - 1];
  text(ctx, `WAVE ${g.wave}/9 · ${wv.name} · ${fmtTime(g.waveTime)}`, 640, 56, 15, INK, 'center', 'bold');
  // top-right: the queen, her HP and her next move
  plaque(ctx, 980, 10, 284, 58);
  text(ctx, 'THE THORN QUEEN', 1122, 26, 14, '#ff9ad5', 'center', 'bold');
  const q = g.queen;
  const queenLine = q
    ? `HP ${q.hp}/${q.maxHp} · ${q.state} NEXT`
    : (g.bossSlain ? 'QUEEN SLAIN · +500' : 'QUEEN RESTS — WAVE 3');
  text(ctx, queenLine, 1122, 48, 12, INK, 'center', 'bold');
  // right edge: WHAT IT DOES NEXT — the boss state machine, readable
  if (q) {
    plaque(ctx, 1004, 78, 260, 168);
    text(ctx, 'WHAT IT DOES NEXT', 1134, 96, 12, GOLD_DIM, 'center', 'bold');
    const steps = ['BLOOM', 'SPIN', 'BURST'];
    const answers = ['graze the crown', 'dodge the spin', 'FLASH or die'];
    steps.forEach((s, i) => {
      const y = 124 + i * 38;
      const active = q.state === s;
      ctx.fillStyle = active ? 'rgba(255,154,213,0.25)' : 'rgba(0,0,0,0.25)';
      rr(ctx, 1014, y - 14, 240, 30, 7);
      ctx.fill();
      text(ctx, `${i + 1}. ${s}`, 1024, y, 14, active ? '#ff9ad5' : INK, 'left', 'bold');
      text(ctx, answers[i], 1244, y, 11, active ? '#ffd76a' : GOLD_DIM, 'right', 'bold');
    });
    text(ctx, 'GRAZE HER CROWN TO HURT HER', 1134, 232, 11, GOLD_DIM, 'center', 'bold');
  }
  // bottom-left: the second threat — bats, counted, with distance
  plaque(ctx, 16, 636, 300, 66);
  text(ctx, g.bats.length > 0 ? `BATS · ${g.bats.length} INCOMING · 11m` : 'BATS · NONE THIS WAVE', 166, 656, 15, '#ff9a8a', 'center', 'bold');
  text(ctx, g.bats.length > 0 ? 'wings wide · red eyes — not thorns' : 'the dark is quiet — for now', 166, 680, 11, GOLD_DIM, 'center', 'bold');
  // bottom-centre: the three risk-vs-score decisions
  const cards = [
    { key: '[B]', name: 'BANK THE GLOW', sub: `cash in x${g.multiplier} — safe now` },
    { key: '[F]', name: `FLASH ${g.flash}`, sub: 'clear thorns 3m — 1 FLASH' },
    { key: '[S]', name: 'PLANT A BLOOM', sub: `5 SEED — drops 20 next wave` },
  ];
  cards.forEach((c, i) => {
    const x = 336 + i * 208;
    plaque(ctx, x, 636, 196, 66);
    text(ctx, `${c.key} ${c.name}`, x + 98, 656, 14, GOLD, 'center', 'bold');
    text(ctx, c.sub, x + 98, 680, 11, INK, 'center', 'bold');
  });
  // bottom-right: the goal + the run's record
  plaque(ctx, 980, 636, 284, 66);
  text(ctx, 'GOAL: SURVIVE TO DAWN', 1122, 656, 13, GOLD, 'center', 'bold');
  text(ctx, `BEST ${Math.max(g.best, g.score).toLocaleString('en-US')} · RUNS ${g.runs}`, 1122, 680, 12, INK, 'center', 'bold');
  // the one-sentence rule, under the top bar
  text(ctx, 'GRAZE THE THORNS — THE CLOSER, THE BRIGHTER. EAT THE SPORES. DON\u2019T TOUCH THE DARK.', 640, 84, 13, 'rgba(247,234,208,0.85)', 'center', 'bold');
}

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function drawDecision(ctx, g, t) {
  drawWorld(ctx, g, t, 0.35);
  // the wave-clear screen: three cards, one choice
  ctx.fillStyle = 'rgba(8,4,20,0.45)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  text(ctx, 'WAVE CLEAR — PICK 1 OF 3', 640, 120, 40, GOLD, 'center', 'bold');
  text(ctx, `WAVE ${g.wave} ${CFG.WAVES[g.wave - 1].name} CLEARED · SCORE ${g.score.toLocaleString('en-US')}`, 640, 160, 16, INK, 'center', 'bold');
  CFG.CARDS.forEach((c, i) => {
    const x = 190 + i * 310;
    const y = 210;
    plaque(ctx, x, y, 280, 300);
    text(ctx, c.rarity, x + 140, y + 30, 12, c.rarity === 'EPIC' ? '#ff9ad5' : c.rarity === 'RARE' ? '#9ad5ff' : GOLD_DIM, 'center', 'bold');
    text(ctx, c.name, x + 140, y + 70, 24, GOLD, 'center', 'bold');
    text(ctx, c.cost, x + 140, y + 108, 16, INK, 'center', 'bold');
    // wrap the effect text
    const words = c.effect.split(' ');
    let line = '';
    const lines = [];
    for (const w of words) {
      if ((line + ' ' + w).trim().length > 26) { lines.push(line.trim()); line = w; } else line += ' ' + w;
    }
    lines.push(line.trim());
    lines.forEach((ln, li) => text(ctx, ln, x + 140, y + 150 + li * 22, 14, INK, 'center', 'bold'));
    text(ctx, c.bonus, x + 140, y + 240, 13, '#b8f7a8', 'center', 'bold');
    // TAKE IT
    rr(ctx, x + 70, y + 258, 140, 30, 8);
    ctx.fillStyle = '#7a5a1e';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `[${i + 1}] TAKE IT`, x + 140, y + 273, 14, GOLD, 'center', 'bold');
  });
  text(ctx, `BEST ${Math.max(g.best, g.score).toLocaleString('en-US')} · RUNS ${g.runs} · NEXT WAVE ${g.wave + 1}/9`, 640, 570, 14, GOLD_DIM, 'center', 'bold');
}

function drawGameOver(ctx, g, t) {
  drawWorld(ctx, g, t, 0.5);
  ctx.fillStyle = 'rgba(8,2,14,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const cx = 640;
  text(ctx, 'GAME OVER', cx, 110, 56, '#ff7a6a', 'center', 'bold');
  text(ctx, g.death ? g.death.text : 'THORN HIT', cx, 158, 18, INK, 'center', 'bold');
  text(ctx, `FINAL SCORE ${g.score.toLocaleString('en-US')}`, cx, 216, 44, GOLD, 'center', 'bold');
  const lines = proofLines(g).slice(1); // line 0 IS the big final score above
  plaque(ctx, 380, 250, 520, 226);
  lines.forEach((ln, i) => {
    text(ctx, ln, cx, 276 + i * 34, 15, INK, 'center', 'bold');
  });
  text(ctx, 'PRESS R — INSTANT RESTART', cx, 526, 18, '#b8f7a8', 'center', 'bold');
}

export function render(ctx, g, t) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  if (g.mode === 'decision') { drawDecision(ctx, g, t); return; }
  if (g.mode === 'gameover') { drawGameOver(ctx, g, t); return; }
  // play (and title): the live moment + the headline event
  drawWorld(ctx, g, t, 0);
  drawHUD(ctx, g);
  // the headline event — the biggest text on the sheet, a moment not a number.
  // It sits BELOW the queen so it never covers her crown.
  const headline = g.headline || (g.bossSlain ? 'THE QUEEN BURSTS!' : `GRAZE! x${g.multiplier}`);
  ctx.save();
  ctx.shadowColor = 'rgba(255,190,80,0.9)';
  ctx.shadowBlur = 26;
  text(ctx, headline, 640, 270, 58, GOLD, 'center', 'bold');
  ctx.restore();
}
