// Design resolution = the background art size. Everything is laid out in these units
// and Phaser's FIT scaler shrinks it to the screen.
export const WIDTH = 1385;
export const HEIGHT = 2404;

export const FONT = '"Bebas Neue", Impact, sans-serif';
export const FONT_ALT = '"Teko", "Bebas Neue", sans-serif';

// Slot centres measured from Ground-Base.png.
// 0-4: front row on the barricade (these turrets fire), 5-14: storage grid.
export const SLOTS = [
  ...[386, 539, 692, 845, 998].map((x) => ({ x, y: 1616, front: true })),
  ...[378, 535, 692, 849, 1006].map((x) => ({ x, y: 1806, front: false })),
  ...[378, 535, 692, 849, 1006].map((x) => ({ x, y: 1955, front: false })),
];
export const SLOT_SIZE = 125;

// Enemies stop here and start hitting the barricade.
export const BARRIER_Y = 1470;
export const SPAWN_MIN_X = 230;
export const SPAWN_MAX_X = 1155;

export const MAX_LEVEL = 20;
export const TURRET_SCALE = 0.5;

// ---- Balance -------------------------------------------------------------
export const START_MONEY = 40;
export const BASE_HP = 100;

export const turretDamage = (lvl) => Math.round(10 * Math.pow(1.72, lvl - 1));
export const turretInterval = (lvl) => Math.max(0.42, 0.95 - lvl * 0.025); // seconds
export const buyCost = (buys) => Math.round(10 * Math.pow(1.09, buys));
export const sellValue = (lvl) => Math.round(5 * Math.pow(1.9, lvl - 1));

// Enemy archetypes. hp/reward are multiplied by the wave factor.
export const ENEMIES = {
  GreenBeetle: { kind: 'ground', hp: 1.0, speed: 75, reward: 3, dmg: 4, scale: 0.36, anim: 'move' },
  BlueBeetle: { kind: 'ground', hp: 1.3, speed: 75, reward: 4, dmg: 5, scale: 0.36, anim: 'move' },
  OrangeBeetle: { kind: 'ground', hp: 1.7, speed: 80, reward: 5, dmg: 6, scale: 0.37, anim: 'move' },
  RedBeetle: { kind: 'ground', hp: 2.2, speed: 80, reward: 6, dmg: 7, scale: 0.37, anim: 'move' },
  PurpleBeetle: { kind: 'ground', hp: 2.8, speed: 85, reward: 7, dmg: 8, scale: 0.38, anim: 'move' },
  BlackBeetle: { kind: 'ground', hp: 3.5, speed: 70, reward: 8, dmg: 10, scale: 0.4, anim: 'move' },
  HornBeetle: { kind: 'ground', hp: 4.5, speed: 70, reward: 10, dmg: 12, scale: 0.4, anim: 'move' },
  DarkBeetle: { kind: 'ground', hp: 6.0, speed: 65, reward: 12, dmg: 15, scale: 0.42, anim: 'move' },
  FlyingBrown: { kind: 'fly', hp: 0.7, speed: 135, reward: 4, dmg: 4, scale: 0.36, anim: 'Move' },
  FlyingBlue: { kind: 'fly', hp: 1.1, speed: 145, reward: 6, dmg: 6, scale: 0.36, anim: 'Move' },
  FlyingOrange: { kind: 'fly', hp: 1.6, speed: 155, reward: 8, dmg: 8, scale: 0.37, anim: 'Move' },
  HybridGreen: { kind: 'hybrid', hp: 12, speed: 45, reward: 40, dmg: 20, scale: 0.42, anim: 'Move' },
  HybridBlue: { kind: 'hybrid', hp: 16, speed: 45, reward: 55, dmg: 25, scale: 0.42, anim: 'Move' },
  HybridPur: { kind: 'hybrid', hp: 22, speed: 48, reward: 75, dmg: 30, scale: 0.44, anim: 'Move' },
  HybridRed: { kind: 'hybrid', hp: 30, speed: 50, reward: 100, dmg: 40, scale: 0.46, anim: 'Move' },
};

const GROUND = ['GreenBeetle', 'BlueBeetle', 'OrangeBeetle', 'RedBeetle', 'PurpleBeetle', 'BlackBeetle', 'HornBeetle', 'DarkBeetle'];
const FLY = ['FlyingBrown', 'FlyingBlue', 'FlyingOrange'];
const HYBRID = ['HybridGreen', 'HybridBlue', 'HybridPur', 'HybridRed'];

export const waveHpFactor = (wave) => 40 * Math.pow(1.2, wave - 1);
export const waveRewardFactor = (wave) => 1 + (wave - 1) * 0.12;

/** Builds the spawn list for a wave: [{ type, delay }] */
export function buildWave(wave, rand = Math.random) {
  const list = [];
  const count = 8 + Math.floor(wave * 1.6);
  const groundTier = Math.min(GROUND.length, 1 + Math.floor((wave - 1) / 2));
  const flyTier = wave < 3 ? 0 : Math.min(FLY.length, 1 + Math.floor((wave - 3) / 4));
  const gap = Math.max(0.45, 1.5 - wave * 0.04);
  for (let i = 0; i < count; i++) {
    let type;
    if (flyTier > 0 && rand() < 0.3) type = FLY[Math.floor(rand() * flyTier)];
    else type = GROUND[Math.max(0, groundTier - 1 - Math.floor(rand() * Math.min(3, groundTier)))];
    list.push({ type, delay: gap * (0.6 + rand() * 0.8) });
  }
  // Boss every 5th wave
  if (wave % 5 === 0) {
    const boss = HYBRID[Math.min(HYBRID.length - 1, Math.floor(wave / 5) - 1)];
    list.push({ type: boss, delay: 2 });
  }
  return list;
}

export const backgroundForWave = (wave) => `bg${(Math.floor((wave - 1) / 5) % 4) + 1}`;
