// FIREFLY HARVEST — config: every number the game balances on, in one place.
// A firefly (LUMEN) flies a neon night garden, eats light spores for score,
// and grazes dark thorns for multiplier — the closer, the brighter, the riskier.
export const CFG = {
  W: 1280,
  H: 720,
  // play field (inside the HUD frame)
  FIELD: { x: 24, y: 96, w: 1232, h: 496 },
  PLAYER_R: 13,
  GRAZE_R: 46, // graze band: thorn within this, not touching, raises the multiplier
  SPORE_R: 9,
  SPORE_SCORE: 10, // times the multiplier
  GRAZE_SCORE: 50, // flat, banked as glow until [B]
  MULT_STEPS: [1, 2, 4, 8, 16],
  FLASH_RADIUS: 190,
  FLASH_PER_SPORES: 10, // every 10th spore eaten grants +1 FLASH
  SEED_COST: 5, // [S] plant a bloom
  BLOOM_YIELD: 20, // spores a bloom drops next wave
  LIGHT_MAX: 100,
  LIGHT_DRAIN: 0.55, // per second while flying
  LIGHT_PER_SPORE: 6,
  LIGHT_SLOW_BELOW: 30, // under this, speed drops and the vignette closes in
  SPEED: 250,
  SPEED_SLOW: 150,
  LIVES: 3,
  // waves: name, seconds, spores, thorns, bats, boss, pattern
  WAVES: [
    { name: 'DRIFT', secs: 45, spores: 14, thorns: 4, bats: 0, boss: false, pattern: 'drift' },
    { name: 'SWARM', secs: 50, spores: 12, thorns: 6, bats: 3, boss: false, pattern: 'swarm' },
    { name: 'THE QUEEN', secs: 60, spores: 10, thorns: 5, bats: 2, boss: true, pattern: 'queen' },
    { name: 'SPIRAL', secs: 55, spores: 12, thorns: 10, bats: 2, boss: false, pattern: 'spiral' },
    { name: 'THE WALL', secs: 55, spores: 10, thorns: 14, bats: 2, boss: false, pattern: 'wall' },
    { name: 'CROSSFIRE', secs: 60, spores: 12, thorns: 12, bats: 3, boss: false, pattern: 'crossfire' },
    { name: 'STARFALL', secs: 60, spores: 20, thorns: 12, bats: 3, boss: true, pattern: 'starfall' },
    { name: 'THE QUEEN RETURNS', secs: 60, spores: 12, thorns: 12, bats: 4, boss: true, pattern: 'queen-fast' },
    { name: 'DAWN', secs: 75, spores: 24, thorns: 10, bats: 2, boss: false, pattern: 'dawn' },
  ],
  // boss: THE THORN QUEEN — 3-step state machine, each step with a visible answer
  QUEEN: {
    HP: 5,
    STATES: ['BLOOM', 'SPIN', 'BURST'],
    STATE_SECS: { BLOOM: 6, SPIN: 5, BURST: 4 },
    NEXT: {
      BLOOM: 'opens — thorns spread: GRAZE the crown',
      SPIN: 'spins — thorns fly: DODGE',
      BURST: 'bursts — 12 thorns at once: FLASH or die',
    },
  },
  // the one save state every shot shares
  SAVE: { wave: 7, score: 14260, best: 14260, runs: 19, lives: 3, flash: 3, light: 78 },
  // decision screen: PICK-1-OF-3 between waves
  CARDS: [
    { id: 'glow', name: 'WIDER GLOW', cost: 'FREE', effect: 'Graze band +12 — graze from farther away', rarity: 'COMMON', bonus: 'SET 1/3' },
    { id: 'flash', name: '+1 FLASH', cost: '10 SPORES', effect: 'One more FLASH — clear thorns in a 3m burst', rarity: 'RARE', bonus: 'SET 2/3' },
    { id: 'wings', name: 'FASTER WINGS', cost: 'FREE', effect: 'Speed +40 — outfly the bats, outrun the dark', rarity: 'EPIC', bonus: 'SET 3/3' },
  ],
};
