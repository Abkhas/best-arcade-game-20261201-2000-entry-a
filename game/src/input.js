// Input: keyboard + mouse, read every frame. Edge actions (B/F/S/R/P) fire once
// per press and are consumed by the world step, so a held key never double-fires.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    mx: 640, my: 360, mouseDown: false,
    bank: false, flash: false, plant: false, restart: false, pause: false,
    cardPick: null, // 1 | 2 | 3 on the decision screen
  };
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const dir = KEYMAP[e.code];
    if (dir) { keys.add(dir); input[dir] = true; e.preventDefault(); return; }
    if (e.code === 'KeyB') input.bank = true;
    if (e.code === 'KeyF') input.flash = true;
    if (e.code === 'KeyS') input.plant = true;
    if (e.code === 'KeyR') input.restart = true;
    if (e.code === 'KeyP') input.pause = true;
    if (e.code === 'Digit1') input.cardPick = 1;
    if (e.code === 'Digit2') input.cardPick = 2;
    if (e.code === 'Digit3') input.cardPick = 3;
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) { keys.delete(dir); input[dir] = keys.has(dir); }
  });
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mx = ((e.clientX - r.left) / r.width) * canvas.width;
    input.my = ((e.clientY - r.top) / r.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', pos);
  canvas.addEventListener('mousedown', (e) => { pos(e); input.mouseDown = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  input.consumeEdges = () => {
    const edges = { bank: input.bank, flash: input.flash, plant: input.plant, restart: input.restart, pause: input.pause, cardPick: input.cardPick };
    input.bank = input.flash = input.plant = input.restart = input.pause = false;
    input.cardPick = null;
    return edges;
  };
  return input;
}
