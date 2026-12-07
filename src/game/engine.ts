import { drawSoldierCharacter, drawZombieCharacter } from './characters';
import {
  spawnFloatingText,
  spawnMuzzleShot,
  spawnParticles,
  spawnShockwave,
  stepVisualFX,
  triggerShake,
  type VisualFX,
} from './fx';
import { snd } from './sound';
import type {
  AimPoint,
  Difficulty,
  GameState,
  HudSnapshot,
  UpgradeKey,
  WeaponId,
  WeaponState,
  ZombieKind,
} from './types';

export const CANVAS_WIDTH = 360;
export const CANVAS_HEIGHT = 336;
export const GROUND_Y = 270;

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { hp: number; speed: number; count: number; damage: number; cost: number }
> = {
  easy: { hp: 0.75, speed: 0.75, count: 0.75, damage: 0.7, cost: 0.8 },
  normal: { hp: 1, speed: 1, count: 1, damage: 1, cost: 1 },
  hard: { hp: 1.35, speed: 1.15, count: 1.25, damage: 1.3, cost: 1.2 },
};

function getWaveZombieCount(wave: number, difficulty: Difficulty): number {
  return Math.max(1, Math.round((14 + (wave - 1) * 7) * DIFFICULTY_CONFIG[difficulty].count));
}

const MAX_LEVELS: Partial<Record<UpgradeKey, number>> = {
  dm: 7,
  rp: 5,
  mg: 7,
  rl: 7,
};

export const WEAPON_CONFIG: Record<
  WeaponId,
  {
    unlockCost: number;
    baseMag: number;
    magStep: number;
    baseReload: number;
    reloadStep: number;
    minReload: number;
  }
> = {
  pistol: { unlockCost: 0, baseMag: 10, magStep: 5, baseReload: 2.5, reloadStep: 0.3, minReload: 0.7 },
  shotgun: { unlockCost: 25, magStep: 2, baseMag: 6, baseReload: 2.8, reloadStep: 0.3, minReload: 0.8 },
  ak47: { unlockCost: 55, baseMag: 25, magStep: 8, baseReload: 2.6, reloadStep: 0.28, minReload: 0.75 },
};

export const ELEC_DURATION = 5;
export const ELEC_MAX_KILLS = 10;
export const ELEC_BASE_COST = 15;

// Precomputed deterministic starfield (no per-frame allocation)
const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 73 + 19) % 348) + 6,
  y: ((i * 47 + 13) % 165) + 8,
  r: i % 5 === 0 ? 1.3 : 0.85,
  phase: i * 1.7,
  speed: 1.5 + (i % 4) * 0.65,
  tint: i % 6 === 0 ? '#cfe4ff' : i % 7 === 0 ? '#ffe7ba' : '#ffffff',
}));

// Precomputed parallax city towers matching deep night skyline
const FAR_BUILDINGS = [
  { x: 52, w: 28, h: 128, spire: true },
  { x: 86, w: 24, h: 74, spire: false },
  { x: 114, w: 30, h: 110, spire: false },
  { x: 148, w: 26, h: 66, spire: false },
  { x: 178, w: 32, h: 98, spire: false },
  { x: 214, w: 24, h: 108, spire: true },
  { x: 242, w: 30, h: 78, spire: false },
  { x: 276, w: 28, h: 116, spire: false },
  { x: 308, w: 32, h: 96, spire: false },
  { x: 342, w: 28, h: 122, spire: false },
];

const MID_BUILDINGS = [
  { x: 96, w: 26, h: 78, litMask: 1 },
  { x: 126, w: 32, h: 96, litMask: 3 },
  { x: 162, w: 28, h: 64, litMask: 2 },
  { x: 194, w: 30, h: 88, litMask: 5 },
  { x: 228, w: 26, h: 58, litMask: 4 },
  { x: 258, w: 32, h: 80, litMask: 6 },
  { x: 294, w: 30, h: 102, litMask: 2 },
  { x: 328, w: 32, h: 86, litMask: 1 },
];

// Cached static night sky + moon glow + moon offscreen buffer for 60 FPS on low-end phones
let cachedBackdrop: HTMLCanvasElement | null = null;
let cachedBackdropDpr = 0;

function getBackdropCanvas(dpr: number): HTMLCanvasElement {
  if (cachedBackdrop && cachedBackdropDpr === dpr) {
    return cachedBackdrop;
  }
  const off = document.createElement('canvas');
  off.width = Math.round(CANVAS_WIDTH * dpr);
  off.height = Math.round(CANVAS_HEIGHT * dpr);
  const octx = off.getContext('2d');
  if (octx) {
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Seamless deep navy night sky matching the top header bottom edge
    const sky = octx.createLinearGradient(0, 0, 0, GROUND_Y + 35);
    sky.addColorStop(0, '#091532');
    sky.addColorStop(0.38, '#0f2049');
    sky.addColorStop(0.78, '#172e62');
    sky.addColorStop(1, '#1e386f');
    octx.fillStyle = sky;
    octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Soft atmospheric night clouds
    octx.fillStyle = 'rgba(10, 21, 50, 0.55)';
    octx.beginPath();
    octx.ellipse(75, 42, 72, 16, -0.05, 0, Math.PI * 2);
    octx.ellipse(215, 28, 86, 18, 0.04, 0, Math.PI * 2);
    octx.ellipse(150, 88, 92, 14, 0, 0, Math.PI * 2);
    octx.fill();

    // Subtle atmospheric moonlight beam across rooftop & bridge
    const beam = octx.createLinearGradient(320, 30, 75, GROUND_Y + 20);
    beam.addColorStop(0, 'rgba(195, 222, 255, 0.13)');
    beam.addColorStop(0.55, 'rgba(135, 175, 235, 0.06)');
    beam.addColorStop(1, 'rgba(40, 65, 110, 0)');
    octx.fillStyle = beam;
    octx.beginPath();
    octx.moveTo(265, 0);
    octx.lineTo(360, 0);
    octx.lineTo(360, 155);
    octx.lineTo(95, GROUND_Y + 20);
    octx.lineTo(25, GROUND_Y + 20);
    octx.closePath();
    octx.fill();

    // Soft horizon mist glow
    const mist = octx.createLinearGradient(0, GROUND_Y - 68, 0, GROUND_Y + 35);
    mist.addColorStop(0, 'rgba(110, 150, 210, 0)');
    mist.addColorStop(0.65, 'rgba(110, 155, 215, 0.13)');
    mist.addColorStop(1, 'rgba(70, 120, 180, 0.18)');
    octx.fillStyle = mist;
    octx.fillRect(0, GROUND_Y - 68, CANVAS_WIDTH, 103);

    // Moon outer atmospheric halo
    const mx = 306;
    const my = 54;
    const glow = octx.createRadialGradient(mx, my, 16, mx, my, 96);
    glow.addColorStop(0, 'rgba(255, 251, 225, 0.5)');
    glow.addColorStop(0.28, 'rgba(205, 225, 255, 0.2)');
    glow.addColorStop(1, 'rgba(20, 32, 66, 0)');
    octx.fillStyle = glow;
    octx.beginPath();
    octx.arc(mx, my, 96, 0, Math.PI * 2);
    octx.fill();

    // Bright detailed full moon
    const moonGrad = octx.createRadialGradient(mx - 6, my - 6, 4, mx, my, 25);
    moonGrad.addColorStop(0, '#ffffff');
    moonGrad.addColorStop(0.55, '#eef1e6');
    moonGrad.addColorStop(1, '#c5cbd4');
    octx.fillStyle = moonGrad;
    octx.beginPath();
    octx.arc(mx, my, 24, 0, Math.PI * 2);
    octx.fill();

    // Subtle moon craters
    octx.fillStyle = 'rgba(155, 164, 180, 0.42)';
    octx.beginPath();
    octx.arc(mx - 8, my - 5, 5.2, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(mx + 7, my + 5, 4.1, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(mx - 2, my + 10, 3.0, 0, Math.PI * 2);
    octx.fill();

    // Wispy night cloud curling across moon's bottom edge
    octx.fillStyle = 'rgba(13, 27, 62, 0.72)';
    octx.beginPath();
    octx.ellipse(mx + 14, my + 20, 28, 7, -0.1, 0, Math.PI * 2);
    octx.ellipse(mx - 12, my + 24, 22, 5.5, 0.08, 0, Math.PI * 2);
    octx.fill();
  }
  cachedBackdrop = off;
  cachedBackdropDpr = dpr;
  return off;
}

function createWeaponState(id: WeaponId, unlocked: boolean): WeaponState {
  return {
    unlocked,
    dm: 1,
    rp: 1,
    mg: 1,
    rl: 1,
    ammo: WEAPON_CONFIG[id].baseMag,
  };
}

export function createInitialState(difficulty: Difficulty = 'normal'): GameState {
  return {
    diff: difficulty,
    pts: 0,
    kills: 0,
    w: 1,
    left: getWaveZombieCount(1, difficulty),
    boss: false,
    brk: 3,
    weapon: 'pistol',
    weapons: {
      pistol: createWeaponState('pistol', true),
      shotgun: createWeaponState('shotgun', false),
      ak47: createWeaponState('ak47', false),
    },
    f: [100],
    hp: 100,
    load: 0,
    elecTime: 0,
    elecKills: 0,
    z: [],
    b: [],
    e: [],
    g: [],
    sp: 0,
    cd: 0,
    q: 0,
    qt: 0,
    sy: GROUND_Y - 26,
    over: false,
    t: 0,
    msg: 0,
    note: '',
    quote: '',
    quoteTime: 0,
    gr: 1.5,
  };
}

function activeWeapon(S: GameState): WeaponState {
  return S.weapons[S.weapon];
}

export function getWeaponUnlockCost(S: GameState, id: WeaponId): number {
  const base = WEAPON_CONFIG[id].unlockCost;
  if (base === 0) return 0;
  return Math.max(1, Math.round(base * DIFFICULTY_CONFIG[S.diff].cost));
}

export function getElectricityCost(S: GameState): number {
  return Math.max(1, Math.round(ELEC_BASE_COST * DIFFICULTY_CONFIG[S.diff].cost));
}

export function isElectricityActive(S: GameState): boolean {
  return S.elecTime > 0 && S.elecKills < ELEC_MAX_KILLS;
}

export function getUpgradeCost(S: GameState, key: UpgradeKey): number {
  const level = key === 'fl' ? Math.max(1, S.f.length) : activeWeapon(S)[key];
  const base = 8 * level;
  return Math.max(1, Math.round(base * DIFFICULTY_CONFIG[S.diff].cost));
}

export function getGrenadeCost(S: GameState): number {
  const base = 10 + (S.w - 1) * 5;
  return Math.max(1, Math.round(base * DIFFICULTY_CONFIG[S.diff].cost));
}

export function getMagSize(S: GameState, id: WeaponId = S.weapon): number {
  const cfg = WEAPON_CONFIG[id];
  return cfg.baseMag + (S.weapons[id].mg - 1) * cfg.magStep;
}

export function getReloadTime(S: GameState, id: WeaponId = S.weapon): number {
  const cfg = WEAPON_CONFIG[id];
  return Math.max(cfg.minReload, cfg.baseReload - (S.weapons[id].rl - 1) * cfg.reloadStep);
}

export function isUpgradeMaxed(S: GameState, key: UpgradeKey): boolean {
  if (key === 'fl') {
    return !S.f.length || S.f.length >= 5;
  }
  const cap = MAX_LEVELS[key] ?? 99;
  return activeWeapon(S)[key] >= cap;
}

export function getSoldierHomeY(S: GameState): number {
  return S.f.length ? GROUND_Y - 42 * S.f.length + 16 : GROUND_Y - 20;
}

export function getSoldierX(S: GameState): number {
  return S.f.length ? 78 : 42;
}

export function getHudSnapshot(S: GameState): HudSnapshot {
  const w = activeWeapon(S);
  return {
    pts: S.pts,
    kills: S.kills,
    w: S.w,
    weapon: S.weapon,
    weapons: {
      pistol: { ...S.weapons.pistol },
      shotgun: { ...S.weapons.shotgun },
      ak47: { ...S.weapons.ak47 },
    },
    shotgunCost: getWeaponUnlockCost(S, 'shotgun'),
    ak47Cost: getWeaponUnlockCost(S, 'ak47'),
    elecCost: getElectricityCost(S),
    elecActive: isElectricityActive(S),
    elecTimeLeft: Math.ceil(Math.max(0, S.elecTime)),
    elecKillsLeft: Math.max(0, ELEC_MAX_KILLS - S.elecKills),
    dm: w.dm,
    rp: w.rp,
    mgSize: getMagSize(S),
    rlTime: getReloadTime(S).toFixed(1),
    floors: S.f.length,
    dmCost: getUpgradeCost(S, 'dm'),
    rpCost: getUpgradeCost(S, 'rp'),
    mgCost: getUpgradeCost(S, 'mg'),
    rlCost: getUpgradeCost(S, 'rl'),
    flCost: getUpgradeCost(S, 'fl'),
    grenadeCost: getGrenadeCost(S),
    dmMaxed: isUpgradeMaxed(S, 'dm'),
    rpMaxed: isUpgradeMaxed(S, 'rp'),
    mgMaxed: isUpgradeMaxed(S, 'mg'),
    rlMaxed: isUpgradeMaxed(S, 'rl'),
    flMaxed: isUpgradeMaxed(S, 'fl'),
    remaining: S.left + S.z.length + (S.boss ? 1 : 0),
    ammo: w.ammo,
    loading: S.load > 0,
    brk: S.brk > 0 ? Math.ceil(S.brk) : 0,
    boss: S.boss,
    hp: Math.max(0, Math.round(S.hp)),
    note: S.msg > 0 ? S.note : '',
    overReason: S.over ? S.note : '',
    over: S.over,
  };
}

export function selectOrBuyWeapon(S: GameState, id: WeaponId): boolean {
  const target = S.weapons[id];
  if (target.unlocked) {
    if (S.weapon === id) return false;
    S.weapon = id;
    S.load = 0;
    S.q = 0;
    S.cd = 0;
    snd.ready();
    return true;
  }
  const cost = getWeaponUnlockCost(S, id);
  if (S.pts < cost) return false;
  S.pts -= cost;
  target.unlocked = true;
  S.weapon = id;
  S.load = 0;
  S.q = 0;
  S.cd = 0;
  snd.buy();
  return true;
}

export function buyElectricity(S: GameState): boolean {
  if (isElectricityActive(S)) return false;
  const cost = getElectricityCost(S);
  if (S.pts < cost) return false;
  S.pts -= cost;
  S.elecTime = ELEC_DURATION;
  S.elecKills = 0;
  snd.zap();
  return true;
}

export function buyUpgrade(S: GameState, key: UpgradeKey): boolean {
  const cost = getUpgradeCost(S, key);
  if (isUpgradeMaxed(S, key) || S.pts < cost) {
    return false;
  }
  S.pts -= cost;
  if (key === 'fl') {
    S.f.push(100);
  } else {
    const w = activeWeapon(S);
    w[key]++;
    if (key === 'mg') {
      w.ammo += WEAPON_CONFIG[S.weapon].magStep;
    }
  }
  snd.buy();
  return true;
}

export function throwGrenade(S: GameState): boolean {
  const cost = getGrenadeCost(S);
  if (S.pts < cost) {
    return false;
  }
  S.pts -= cost;
  const sx = getSoldierX(S);
  const sy = S.sy - 6;
  let targetX = 240;
  if (S.z.length > 0) {
    let frontX = Infinity;
    for (const z of S.z) {
      if (z.x <= 355 && z.x < frontX) {
        frontX = z.x;
      }
    }
    if (Number.isFinite(frontX)) {
      targetX = Math.max(125, Math.min(340, frontX));
    }
  }
  const flightTime = 0.48;
  const gravity = 640;
  const vx = (targetX - sx) / flightTime;
  const vy = (GROUND_Y - sy - 0.5 * gravity * flightTime * flightTime) / flightTime;
  S.g.push({ x: sx, y: sy, vx, vy });
  snd.throwGrenade();
  return true;
}

export function triggerReload(S: GameState): boolean {
  const w = activeWeapon(S);
  if (!S.load && w.ammo < getMagSize(S)) {
    S.load = getReloadTime(S);
    S.q = 0;
    snd.reload();
    return true;
  }
  return false;
}

function pickZombieKind(wave: number): ZombieKind {
  const pool: ZombieKind[] = [];
  if (wave >= 2) pool.push('f', 'j');
  if (wave >= 3) pool.push('s', 't');
  if (pool.length && Math.random() < Math.min(0.65, 0.2 + wave * 0.07)) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return 'n';
}

function spawnZombie(S: GameState, kind: ZombieKind): void {
  const wave = S.w;
  const cfg = DIFFICULTY_CONFIG[S.diff];
  let hp = 3 + Math.floor((wave - 1) * 0.9);
  let speed = Math.min(70, 24 + wave * 3.5) + Math.random() * 10;
  let scale = 1;

  if (kind === 'B') {
    hp = wave * (9 + activeWeapon(S).rp * 2);
    speed = 14 + wave * 0.6;
    scale = 1.8;
  } else if (kind === 'f') {
    hp = Math.ceil(hp * 0.7);
    speed *= 1.15;
  } else if (kind === 'j') {
    speed *= 1.1;
  } else if (kind === 's') {
    speed *= 0.75;
  }

  hp = Math.max(1, Math.round(hp * cfg.hp));
  speed *= cfg.speed;

  S.z.push({
    k: kind,
    x: kind === 'B' ? 400 : 378,
    y: kind === 'f' ? GROUND_Y - 100 : GROUND_Y,
    hp,
    m: hp,
    s: scale,
    v: speed,
    o: Math.random() * 6,
    sh: kind === 's' ? 3 : 0,
    cd: 1.2,
    stop: 235 + Math.random() * 80,
  });
}

export interface StepCallbacks {
  onHudChange: () => void;
  onRecordWave: () => void;
  onWaveEnd: () => string;
  onGameOver: (reason: string) => void;
}

export function stepGame(
  S: GameState,
  dt: number,
  aim: AimPoint | null,
  angRef: { current: number },
  fx: VisualFX,
  callbacks: StepCallbacks,
): void {
  const curW0 = activeWeapon(S);
  const prevAmmo = curW0.ammo;
  const prevLoading = S.load > 0;
  const prevBrkSec = S.brk > 0 ? Math.ceil(S.brk) : 0;
  const prevRemaining = S.left + S.z.length + (S.boss ? 1 : 0);
  const prevHp = Math.round(S.hp);
  const prevNoteVisible = S.msg > 0;

  S.t += dt;
  S.msg -= dt;
  if (S.quoteTime > 0) {
    S.quoteTime = Math.max(0, S.quoteTime - dt);
  }

  const homeY = getSoldierHomeY(S);
  if (S.sy < homeY) {
    S.sy = Math.min(homeY, S.sy + 180 * dt);
  } else {
    S.sy = homeY;
  }

  const soldierX = getSoldierX(S);
  const soldierY = S.sy;

  if (aim) {
    angRef.current = Math.atan2(aim.y - soldierY, Math.max(aim.x - soldierX, 5));
  }

  // Wave progression
  if (S.brk > 0) {
    S.brk -= dt;
    if (S.brk <= 0) {
      S.brk = 0;
      S.sp = 0;
    }
  } else {
    S.sp -= dt;
    if (S.left > 0) {
      if (S.sp <= 0) {
        spawnZombie(S, pickZombieKind(S.w));
        S.left--;
        S.sp = Math.max(0.35, 1.5 - S.w * 0.12) * (0.6 + Math.random() * 0.7);
      }
    } else if (S.boss) {
      if (S.sp <= 0) {
        spawnZombie(S, 'B');
        S.boss = false;
        S.note = 'بۆس هات!';
        S.msg = 2.5;
        snd.boss();
        triggerShake(fx, 4.5);
      }
    } else if (!S.z.length && !S.e.length) {
      S.w++;
      S.left = getWaveZombieCount(S.w, S.diff);
      S.boss = S.w % 5 === 0;
      S.brk = 4;
      S.hp = Math.min(100, S.hp + 25);
      const spokenQuote = callbacks.onWaveEnd();
      if (spokenQuote) {
        S.quote = spokenQuote;
        S.quoteTime = 3.8;
      }
      snd.wave();
      callbacks.onRecordWave();
      callbacks.onHudChange();
    }
  }

  S.gr -= dt;
  if (S.gr <= 0) {
    S.gr = 1.5 + Math.random() * 2.5;
    if (S.z.length) snd.growl();
  }

  const curWeapon = activeWeapon(S);

  if (S.load > 0) {
    S.load -= dt;
    if (S.load <= 0) {
      S.load = 0;
      curWeapon.ammo = getMagSize(S);
      snd.ready();
    }
  }

  if (!curWeapon.ammo && !S.load) {
    triggerReload(S);
  }

  S.cd -= dt;
  if (aim && S.cd <= 0 && !S.load && curWeapon.ammo > 0) {
    if (S.weapon === 'pistol') {
      S.cd = 0.45;
      S.q = curWeapon.rp;
      S.qt = 0;
    } else if (S.weapon === 'shotgun') {
      S.cd = Math.max(0.38, 0.68 - (curWeapon.rp - 1) * 0.075);
      curWeapon.ammo--;
      snd.shotgun();
      const muzzleX = soldierX + Math.cos(angRef.current) * 26;
      const muzzleY = soldierY + Math.sin(angRef.current) * 26;
      const spreads = [-0.16, -0.08, 0, 0.08, 0.16];
      for (const offset of spreads) {
        const a = angRef.current + offset;
        S.b.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          dmg: curWeapon.dm,
        });
      }
      spawnMuzzleShot(fx, muzzleX, muzzleY, angRef.current, soldierX, soldierY);
    } else {
      // AK-47 rapid automatic fire
      S.cd = Math.max(0.075, 0.15 - (curWeapon.rp - 1) * 0.018);
      curWeapon.ammo--;
      snd.ak47();
      const muzzleX = soldierX + Math.cos(angRef.current) * 27;
      const muzzleY = soldierY + Math.sin(angRef.current) * 27;
      const jitter = (Math.random() - 0.5) * 0.03;
      const a = angRef.current + jitter;
      S.b.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        dmg: curWeapon.dm * 1.25,
      });
      spawnMuzzleShot(fx, muzzleX, muzzleY, angRef.current, soldierX, soldierY);
    }
  }

  S.qt -= dt;
  if (S.weapon === 'pistol' && S.q > 0 && S.qt <= 0 && !S.load && curWeapon.ammo > 0) {
    S.q--;
    S.qt = 0.07;
    curWeapon.ammo--;
    snd.shot();
    const muzzleX = soldierX + Math.cos(angRef.current) * 22;
    const muzzleY = soldierY + Math.sin(angRef.current) * 22;
    S.b.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(angRef.current) * 560,
      vy: Math.sin(angRef.current) * 560,
      dmg: curWeapon.dm,
    });
    spawnMuzzleShot(fx, muzzleX, muzzleY, angRef.current, soldierX, soldierY);
  }

  // Bullets
  let hudDirty = false;
  for (const b of S.b) {
    for (let i = 0; i < 4 && !b.dead; i++) {
      b.x += (b.vx * dt) / 4;
      b.y += (b.vy * dt) / 4;
      if (!b.back) {
        for (const e of S.e) {
          if (!e.dead && Math.hypot(b.x - e.x, b.y - e.y) < 13) {
            e.dead = true;
            b.dead = true;
            snd.hit();
            spawnParticles(fx, e.x, e.y, 7, '#ff9100', 30, 110, 1.5, 3.2, 0.18, 0.35, 90);
            spawnParticles(fx, e.x, e.y, 4, '#ffe066', 40, 130, 1, 2.2, 0.14, 0.25, 40);
            break;
          }
        }
        if (!b.dead) {
          for (const z of S.z) {
            if (
              z.hp > 0 &&
              Math.abs(b.x - z.x) < 13 * z.s &&
              b.y > z.y - 56 * z.s &&
              b.y < z.y
            ) {
              if (z.sh > 0) {
                z.sh--;
                b.back = true;
                b.vx = -b.vx * 0.5;
                b.vy = -250;
                snd.clang();
                spawnParticles(fx, b.x, b.y, 6, '#ffe082', 55, 145, 1.1, 2.3, 0.14, 0.28, 220, -Math.PI * 0.7, Math.PI * 0.9);
              } else {
                const isHeadshot = b.y <= z.y - 34 * z.s;
                z.hp -= b.dmg;
                b.dead = true;
                if (z.hp <= 0) {
                  const basePts = z.k === 'B' ? 15 : z.k === 'n' ? 1 : 2;
                  const earned = isHeadshot ? basePts * 2 : basePts;
                  S.kills++;
                  S.pts += earned;
                  snd.die();
                  if (isHeadshot) {
                    snd.headshot();
                    spawnFloatingText(fx, z.x - 6, z.y - 54 * z.s, `+${earned} سەر!`, '#ffd740');
                    spawnParticles(fx, z.x - 9 * z.s, z.y - 43 * z.s, 7, '#ffd740', 45, 130, 1.4, 2.8, 0.18, 0.35, 190);
                  }
                  hudDirty = true;
                  spawnParticles(
                    fx,
                    z.x - 4,
                    z.y - 26 * z.s,
                    z.k === 'B' ? 16 : 9,
                    z.k === 'B' ? '#b87cd4' : '#9ccc65',
                    35,
                    120,
                    1.8,
                    3.6,
                    0.22,
                    0.45,
                    240,
                  );
                  spawnParticles(fx, z.x - 4, z.y - 28 * z.s, 5, '#8b1a1a', 25, 90, 1.5, 3, 0.2, 0.4, 260);
                } else {
                  snd.hit();
                  spawnParticles(
                    fx,
                    b.x,
                    b.y,
                    4,
                    isHeadshot ? '#c62828' : '#a5d66b',
                    30,
                    95,
                    1.2,
                    2.4,
                    0.14,
                    0.28,
                    240,
                    -0.3,
                    1.6,
                  );
                }
              }
              break;
            }
          }
        }
      }
      if (b.y > GROUND_Y) {
        b.dead = true;
        spawnParticles(fx, b.x, GROUND_Y, 3, '#a68c70', 20, 65, 1, 2, 0.15, 0.28, 260, -Math.PI / 2, Math.PI * 0.8);
      }
    }
  }

  S.b = S.b.filter((b) => !b.dead && b.x < 390 && b.x > -10 && b.y > -10);

  // Grenades flight & AoE explosion
  for (const g of S.g) {
    g.vy += 640 * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (Math.random() < dt * 24) {
      spawnParticles(fx, g.x, g.y - 4, 1, '#ffe066', 15, 45, 1.2, 2.2, 0.1, 0.18, 40);
    }
    if (g.y >= GROUND_Y - 2) {
      g.dead = true;
      const blastX = g.x;
      const blastY = GROUND_Y - 6;
      const blastRadius = 78;
      const blastDmg = 8 + S.w * 3 + curWeapon.dm * 2;
      snd.bang();
      triggerShake(fx, 6);
      spawnShockwave(fx, blastX, blastY, blastRadius);
      spawnParticles(fx, blastX, blastY, 16, '#ff6a00', 45, 165, 2.4, 5, 0.22, 0.46, 180, -Math.PI / 2, Math.PI);
      spawnParticles(fx, blastX, blastY, 10, '#ffe066', 60, 190, 1.5, 3.2, 0.16, 0.32, 120, -Math.PI / 2, Math.PI);
      spawnParticles(fx, blastX, blastY - 6, 8, '#646873', 20, 90, 3, 6, 0.3, 0.6, -35, -Math.PI / 2, Math.PI);

      for (const e of S.e) {
        if (!e.dead && Math.hypot(e.x - blastX, e.y - blastY) <= blastRadius) {
          e.dead = true;
        }
      }

      for (const z of S.z) {
        if (z.hp > 0 && Math.hypot(z.x - blastX, z.y - 22 * z.s - blastY) <= blastRadius) {
          z.sh = 0;
          z.hp -= blastDmg;
          if (z.hp <= 0) {
            S.kills++;
            S.pts += z.k === 'B' ? 15 : z.k === 'n' ? 1 : 2;
            hudDirty = true;
            spawnParticles(
              fx,
              z.x - 4,
              z.y - 26 * z.s,
              z.k === 'B' ? 16 : 9,
              z.k === 'B' ? '#b87cd4' : '#9ccc65',
              35,
              120,
              1.8,
              3.6,
              0.22,
              0.45,
              240,
            );
          }
        }
      }
    }
  }
  S.g = S.g.filter((g) => !g.dead);

  // Electricity barrier at base of building (lasts 5s or up to 10 zombie kills)
  if (isElectricityActive(S)) {
    const prevSec = Math.ceil(S.elecTime);
    S.elecTime = Math.max(0, S.elecTime - dt);
    if (Math.ceil(S.elecTime) !== prevSec || S.elecTime === 0) {
      hudDirty = true;
    }
    const elecDps = 16 + S.w * 4.5;
    for (const z of S.z) {
      if (z.hp > 0 && S.elecKills < ELEC_MAX_KILLS && z.x <= 128 && z.y >= GROUND_Y - 62) {
        if (z.sh > 0 && Math.random() < dt * 4) {
          z.sh = 0;
        }
        z.hp -= elecDps * dt;
        if (Math.random() < dt * 10) {
          spawnParticles(fx, z.x - 4, z.y - 24 * z.s, 2, '#40c4ff', 35, 95, 1.2, 2.4, 0.12, 0.22, 40);
        }
        if (z.hp <= 0) {
          S.kills++;
          S.elecKills++;
          const basePts = z.k === 'B' ? 15 : z.k === 'n' ? 1 : 2;
          S.pts += basePts;
          snd.zap();
          snd.die();
          hudDirty = true;
          spawnParticles(fx, z.x - 4, z.y - 24 * z.s, 10, '#40c4ff', 40, 140, 1.5, 3, 0.16, 0.34, 80);
          spawnParticles(fx, z.x - 4, z.y - 24 * z.s, 5, '#e0f7fa', 50, 150, 1, 2.2, 0.12, 0.26, 40);
          if (S.elecKills >= ELEC_MAX_KILLS) {
            S.elecTime = 0;
            break;
          }
        }
      }
    }
  }

  S.z = S.z.filter((z) => z.hp > 0);

  // Zombies movement & attacks
  let hitCount = 0;
  for (const z of S.z) {
    let stop = (S.f.length ? 102 : 56) + (z.k === 'B' ? 24 : (z.o % 1) * 14);
    if (z.k === 't' && S.f.length) {
      stop = z.stop;
    }
    if (z.x > stop) {
      z.x = Math.max(stop, z.x - z.v * dt);
    }
    if (z.k === 'j') {
      z.y = GROUND_Y - Math.abs(Math.sin(S.t * 3.2 + z.o)) * 95;
    }
    if (z.k === 'f') {
      const targetY = z.x < 190 ? S.sy + 40 : GROUND_Y - 100 + Math.sin(S.t * 2.5 + z.o) * 45;
      z.y += Math.max(-90 * dt, Math.min(90 * dt, targetY - z.y));
    }

    if (z.x <= stop) {
      if (z.k === 't' && S.f.length) {
        z.cd -= dt;
        if (z.cd <= 0) {
          z.cd = Math.max(2, 3.8 - S.w * 0.12);
          const fxX = z.x - 22;
          const fxY = z.y - 34;
          const a = Math.atan2(S.sy - fxY, soldierX - fxX);
          const v = 90 + S.w * 4;
          S.e.push({ x: fxX, y: fxY, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
          snd.fire();
          spawnParticles(fx, fxX, fxY, 5, '#ff7b00', 25, 70, 1.5, 3, 0.15, 0.3, -20);
        }
      } else if (S.f.length) {
        if (z.k === 'B' || hitCount < 4) {
          if (z.k !== 'B') hitCount++;
          S.f[S.f.length - 1] -= (z.k === 'B' ? 18 : 6) * DIFFICULTY_CONFIG[S.diff].damage * dt;
          if (Math.random() < dt * 1.5) {
            snd.buildingHit();
            const topY = GROUND_Y - 42 * S.f.length + 22;
            spawnParticles(fx, 86, topY, 3, '#a49b92', 18, 55, 1.2, 2.4, 0.2, 0.38, 220);
          }
        }
      } else if (S.sy >= GROUND_Y - 21) {
        callbacks.onGameOver('زۆمبییەکان خواردیانیت!');
        return;
      }
    }
  }

  // Fireballs
  for (const e of S.e) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (Math.random() < dt * 18) {
      spawnParticles(fx, e.x, e.y, 1, '#ff6a00', 8, 28, 1.4, 2.6, 0.12, 0.22, -25);
    }
    if (!e.dead && Math.hypot(e.x - soldierX, e.y - S.sy) < 15) {
      e.dead = true;
      S.hp -= Math.max(1, Math.round(25 * DIFFICULTY_CONFIG[S.diff].damage));
      snd.fire();
      spawnParticles(fx, soldierX, S.sy - 6, 10, '#ff6a00', 35, 110, 1.8, 3.5, 0.2, 0.4, 120);
      spawnParticles(fx, soldierX, S.sy - 6, 5, '#ffe066', 45, 120, 1.2, 2.2, 0.15, 0.28, 60);
      triggerShake(fx, 3);
      if (S.hp <= 0) {
        S.hp = 0;
        callbacks.onGameOver('ئاگرەکە سووتاندیت!');
        return;
      }
    }
  }
  S.e = S.e.filter((e) => !e.dead && e.x > 0 && e.y < GROUND_Y + 40);

  if (S.f.length && S.f[S.f.length - 1] <= 0) {
    const collapsedY = GROUND_Y - 42 * S.f.length + 20;
    S.f.pop();
    S.note = S.f.length ? 'نهۆمێک ڕووخا!' : 'باڵەخانەکە بە تەواوی ڕووخا!';
    S.msg = 2;
    snd.bang();
    triggerShake(fx, 5.5);
    spawnParticles(fx, 45, collapsedY, 18, '#9e958d', 30, 130, 2.5, 5.2, 0.3, 0.65, 220);
    spawnParticles(fx, 45, collapsedY, 8, '#57514b', 25, 100, 2, 4, 0.25, 0.55, 260);
    hudDirty = true;
  }

  stepVisualFX(fx, dt, GROUND_Y);

  const curW1 = activeWeapon(S);
  const nextBrkSec = S.brk > 0 ? Math.ceil(S.brk) : 0;
  const nextRemaining = S.left + S.z.length + (S.boss ? 1 : 0);
  const nextHp = Math.round(S.hp);
  const nextNoteVisible = S.msg > 0;

  if (
    hudDirty ||
    curW1.ammo !== prevAmmo ||
    (S.load > 0) !== prevLoading ||
    nextBrkSec !== prevBrkSec ||
    nextRemaining !== prevRemaining ||
    nextHp !== prevHp ||
    nextNoteVisible !== prevNoteVisible
  ) {
    callbacks.onHudChange();
  }
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function strokePath(ctx: CanvasRenderingContext2D, pts: number[], width: number, stroke: string): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.stroke();
}

function fillPoly(ctx: CanvasRenderingContext2D, pts: number[], fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.fill();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  color = '#fff',
): void {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px Vazirmatn, Tahoma, sans-serif`;
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillText(str, x, y);
}

function drawSoldierSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  soldierX: number,
  soldierY: number,
  floors: number,
  quoteTime: number,
): void {
  if (!text || quoteTime <= 0) return;

  const fadeIn = Math.min(1, (3.8 - quoteTime) / 0.16);
  const fadeOut = Math.min(1, quoteTime / 0.4);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 12px Vazirmatn, Tahoma, sans-serif';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  const textW = ctx.measureText(text).width;
  const padX = 11;
  const boxW = Math.min(220, Math.max(76, textW + padX * 2));
  const boxH = 28;
  const r = 8;

  let boxX: number;
  let boxY: number;
  const sideMode = floors >= 2;

  if (!sideMode) {
    // Ground or 1st floor: place cleanly above soldier
    boxX = Math.max(8, Math.min(CANVAS_WIDTH - boxW - 8, soldierX + 20 - boxW / 2));
    boxY = Math.max(12, soldierY - 72);
  } else {
    // 2+ floors: place cleanly to the right of the soldier
    boxX = Math.min(CANVAS_WIDTH - boxW - 8, soldierX + 22);
    boxY = Math.max(12, Math.min(GROUND_Y - boxH - 18, soldierY - 26));
  }

  ctx.fillStyle = 'rgba(11, 16, 32, 0.94)';
  ctx.strokeStyle = '#ffd740';
  ctx.lineWidth = 1.8;

  // Rounded rectangle
  ctx.beginPath();
  ctx.moveTo(boxX + r, boxY);
  ctx.lineTo(boxX + boxW - r, boxY);
  ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
  ctx.lineTo(boxX + boxW, boxY + boxH - r);
  ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
  ctx.lineTo(boxX + r, boxY + boxH);
  ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
  ctx.lineTo(boxX, boxY + r);
  ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Speech tail pointing toward soldier
  ctx.beginPath();
  if (!sideMode) {
    const tailX = Math.max(boxX + 12, Math.min(boxX + boxW - 14, soldierX + 2));
    ctx.moveTo(tailX - 5, boxY + boxH - 0.5);
    ctx.lineTo(soldierX + 2, soldierY - 34);
    ctx.lineTo(tailX + 5, boxY + boxH - 0.5);
  } else {
    const tailY = Math.max(boxY + 8, Math.min(boxY + boxH - 8, soldierY - 12));
    ctx.moveTo(boxX + 0.5, tailY - 4.5);
    ctx.lineTo(soldierX + 11, soldierY - 12);
    ctx.lineTo(boxX + 0.5, tailY + 4.5);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(11, 16, 32, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#ffd740';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Mask inner tail seam line cleanly
  ctx.fillStyle = 'rgba(11, 16, 32, 0.94)';
  if (!sideMode) {
    const tailX = Math.max(boxX + 12, Math.min(boxX + boxW - 14, soldierX + 2));
    ctx.fillRect(tailX - 4.5, boxY + boxH - 2, 9, 2.5);
  } else {
    const tailY = Math.max(boxY + 8, Math.min(boxY + boxH - 8, soldierY - 12));
    ctx.fillRect(boxX - 0.5, tailY - 4, 2.5, 8);
  }

  ctx.fillStyle = '#fff8e1';
  ctx.fillText(text, boxX + boxW / 2, boxY + 18, boxW - 12);
  ctx.restore();
}

function drawKurdistanFlag(
  ctx: CanvasRenderingContext2D,
  S: GameState,
): void {
  if (!S.f.length) return;

  const floors = S.f.length;
  const topFloorY = GROUND_Y - 42 * floors;

  // Mount cleanly on top of the last floor behind the soldier
  const dir = -1;
  const poleX = 52;
  const poleH = floors >= 5 ? 32 : 36;
  const poleTopY = topFloorY - poleH;
  const flagW = 36;
  const flagH = 21;
  const bandH = flagH / 3;
  const flagTopY = poleTopY + 2.5;

  // Pole mount base & flagpole with metallic highlight + gold finial
  rect(ctx, poleX - 3, topFloorY - 2, 6, 3, '#455a64');
  rect(ctx, poleX - 1.2, poleTopY, 2.4, poleH, '#90a4ae');
  rect(ctx, poleX - 0.5, poleTopY, 1, poleH, '#eceff1');
  circle(ctx, poleX, poleTopY, 2.3, '#ffd740');
  circle(ctx, poleX - 0.5, poleTopY - 0.5, 0.9, '#fff9c4');

  const segments = 14;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const wave =
      Math.sin(S.t * 3.1 - u * 4.0) * (2.7 * Math.pow(u, 1.15)) +
      Math.sin(S.t * 1.7 - u * 2.1) * (0.85 * u);
    const droop = 1.3 * u * u;
    xs.push(poleX + dir * (u * flagW));
    ys.push(flagTopY + wave + droop);
  }

  const drawBand = (yStartOffset: number, yEndOffset: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0] + yStartOffset);
    for (let i = 1; i <= segments; i++) {
      ctx.lineTo(xs[i], ys[i] + yStartOffset);
    }
    for (let i = segments; i >= 0; i--) {
      ctx.lineTo(xs[i], ys[i] + yEndOffset);
    }
    ctx.closePath();
    ctx.fill();
  };

  // Authentic Kurdistan Flag bands: Red, White, Green
  drawBand(0, bandH + 0.35, '#e52428');
  drawBand(bandH, bandH * 2 + 0.35, '#f8fafc');
  drawBand(bandH * 2, flagH, '#259143');

  // Subtle cloth ripple shading across the waving folds
  for (let i = 0; i < segments; i++) {
    const slope = ys[i + 1] - ys[i];
    if (Math.abs(slope) > 0.12) {
      ctx.fillStyle = slope > 0 ? 'rgba(0, 0, 0, 0.11)' : 'rgba(255, 255, 255, 0.13)';
      ctx.beginPath();
      ctx.moveTo(xs[i], ys[i]);
      ctx.lineTo(xs[i + 1], ys[i + 1]);
      ctx.lineTo(xs[i + 1], ys[i + 1] + flagH);
      ctx.lineTo(xs[i], ys[i] + flagH);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Soft outer border along waving flag edge for crisp night visibility
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(xs[0], ys[0]);
  for (let i = 1; i <= segments; i++) ctx.lineTo(xs[i], ys[i]);
  for (let i = segments; i >= 0; i--) ctx.lineTo(xs[i], ys[i] + flagH);
  ctx.closePath();
  ctx.stroke();

  // Golden 21-ray sun emblem centered on the white band
  const midIdx = segments / 2;
  const sunX = xs[midIdx];
  const sunY = ys[midIdx] + flagH * 0.5;
  const sunSlope = (ys[midIdx + 1] - ys[midIdx - 1]) / (xs[midIdx + 1] - xs[midIdx - 1]);
  const rays = 21;
  const outerR = floors >= 5 ? 5.4 : 6.1;
  const innerR = floors >= 5 ? 2.7 : 3.0;

  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(Math.max(-0.22, Math.min(0.22, sunSlope * 0.6)));
  ctx.fillStyle = '#febd11';
  ctx.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const angle = (i * Math.PI) / rays - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, 0, innerR * 1.02, '#fbbf24');
  ctx.restore();
}

export function drawGame(
  ctx: CanvasRenderingContext2D,
  S: GameState,
  run: boolean,
  paused: boolean,
  ang: number,
  dpr: number,
  fx: VisualFX,
): void {
  const shakeX = fx.shake > 0 ? Math.sin(fx.shakeTime * 1.9) * fx.shake : 0;
  const shakeY = fx.shake > 0 ? Math.cos(fx.shakeTime * 2.3) * fx.shake * 0.75 : 0;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Cached Gradient Night Sky + Moon Glow + Moon
  const backdrop = getBackdropCanvas(dpr);
  ctx.drawImage(backdrop, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 2. Twinkling Stars
  for (let i = 0; i < STARS.length; i++) {
    const st = STARS[i];
    const alpha = 0.45 + 0.45 * Math.sin(S.t * st.speed + st.phase);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Apply light screen shake to world scene
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 3. Parallax City Skyline (Far + Mid layers)
  const aimParallax = Math.cos(ang) * 2.5;
  const farOffset = -aimParallax * 1.1;
  const midOffset = -aimParallax * 0.45;

  for (let i = 0; i < FAR_BUILDINGS.length; i++) {
    const b = FAR_BUILDINGS[i];
    const bx = b.x + farOffset;
    const by = GROUND_Y - b.h;
    rect(ctx, bx, by, b.w, b.h, '#121d3b');
    rect(ctx, bx, by, b.w, 2, '#22335e');
    // Subtle upper windows on tall towers
    for (let wy = by + 7; wy < by + 34 && wy < GROUND_Y - 18; wy += 10) {
      for (let wx = bx + 5; wx < bx + b.w - 6; wx += 8) {
        if ((wx + wy + i) % 4 === 0) {
          rect(ctx, wx, wy, 3.5, 4.5, '#eab308');
        }
      }
    }
    if (b.spire) {
      rect(ctx, bx + b.w / 2 - 1, by - 14, 2, 14, '#24355e');
      circle(ctx, bx + b.w / 2, by - 14, 1.4, Math.sin(S.t * 3.5 + i) > 0 ? '#ef4444' : '#7f1d1d');
    }
  }

  // Patrolling Military Helicopter + Volumetric Searchlight Beam
  const hx = 248 + Math.sin(S.t * 0.55) * 18;
  const hy = 72 + Math.cos(S.t * 1.1) * 3.5;
  const sweep = Math.sin(S.t * 0.9) * 14;
  ctx.save();
  const searchGrad = ctx.createLinearGradient(hx - 12, hy + 5, hx - 74 + sweep, hy + 92);
  searchGrad.addColorStop(0, 'rgba(225, 240, 255, 0.34)');
  searchGrad.addColorStop(0.55, 'rgba(170, 205, 250, 0.13)');
  searchGrad.addColorStop(1, 'rgba(130, 170, 225, 0)');
  ctx.fillStyle = searchGrad;
  ctx.beginPath();
  ctx.moveTo(hx - 10, hy + 4);
  ctx.lineTo(hx - 95 + sweep, hy + 102);
  ctx.lineTo(hx - 54 + sweep, hy + 102);
  ctx.closePath();
  ctx.fill();

  // Helicopter silhouette
  ctx.translate(hx, hy);
  ctx.rotate(-0.08 + Math.sin(S.t * 1.1) * 0.03);
  fillPoly(ctx, [-14, 0, -9, -5, 4, -5, 11, -1, 25, -3, 27, -7, 29, -7, 27, -1, 10, 3, -8, 4], '#091022');
  // Cockpit windshield highlight
  fillPoly(ctx, [-12, 0, -9, -4, -3, -4, -4, 0], '#2c4673');
  // Landing skids
  strokePath(ctx, [-8, 4, -9, 7, 4, 7, 3, 4], 1.3, '#1e293b');
  strokePath(ctx, [-11, 7, 7, 7], 1.4, '#334155');
  // Main spinning rotor blur
  const rotorW = 24 + Math.sin(S.t * 55) * 8;
  rect(ctx, -2, -7.5, 2, 3, '#1e293b');
  strokePath(ctx, [-rotorW, -7.5, rotorW, -7.5], 1.5, 'rgba(186, 214, 247, 0.72)');
  // Searchlight bulb & red strobe
  circle(ctx, -10, 4, 1.8, '#fef08a');
  circle(ctx, 27, -7, 1.1, Math.sin(S.t * 8) > 0 ? '#ef4444' : '#450a0a');
  ctx.restore();

  // Subtle drifting horizon fog behind mid city
  const fogX1 = ((S.t * 6) % 420) - 60;
  const fogX2 = ((S.t * 3.8 + 180) % 420) - 60;
  ctx.fillStyle = 'rgba(130, 175, 225, 0.08)';
  ctx.beginPath();
  ctx.ellipse(fogX1, GROUND_Y - 34, 85, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(fogX2, GROUND_Y - 18, 95, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < MID_BUILDINGS.length; i++) {
    const b = MID_BUILDINGS[i];
    const bx = b.x + midOffset;
    const by = GROUND_Y - b.h;
    rect(ctx, bx, by, b.w, b.h, '#1a2544');
    rect(ctx, bx, by, b.w, 2.2, '#2d3f6e');
    // Warm amber & dark window grid
    for (let wy = by + 8; wy < GROUND_Y - 12; wy += 11) {
      for (let wx = bx + 5; wx < bx + b.w - 7; wx += 8.5) {
        const isLit = ((wx + wy + b.litMask) | 0) % 3 === 0;
        rect(ctx, wx, wy, 4.5, 6, isLit ? '#f5c542' : '#11192e');
      }
    }
  }

  // 4. Water + Animated Reflections
  const waterGrad = ctx.createLinearGradient(0, GROUND_Y + 30, 0, CANVAS_HEIGHT);
  waterGrad.addColorStop(0, '#0c2b40');
  waterGrad.addColorStop(0.45, '#103752');
  waterGrad.addColorStop(1, '#071724');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(-6, GROUND_Y + 30, CANVAS_WIDTH + 12, CANVAS_HEIGHT - (GROUND_Y + 24));

  // Moon reflection shimmer column on water
  for (let i = 0; i < 4; i++) {
    const ry = 306 + i * 7;
    const rw = Math.max(8, 28 - i * 3 + Math.sin(S.t * 3 + i) * 3);
    const rx = 306 - rw / 2 + Math.sin(S.t * 2.2 + i * 0.9) * 3.5;
    ctx.fillStyle = `rgba(225, 232, 215, ${0.26 - i * 0.04})`;
    ctx.fillRect(rx, ry, rw, 2.2);
  }

  // Warm building window reflection on water
  if (S.f.length > 0) {
    for (let i = 0; i < 4; i++) {
      const rx = 18 + Math.sin(S.t * 2.6 + i) * 3;
      ctx.fillStyle = `rgba(251, 191, 36, ${0.18 - i * 0.03})`;
      ctx.fillRect(rx, 306 + i * 7, 20 - i * 2, 2);
    }
  }

  // Animated water surface wave lines
  for (let i = 0; i < 12; i++) {
    const wx = ((i * 57 + S.t * 14) % (CANVAS_WIDTH + 30)) - 20;
    const wy = 304 + (i % 4) * 7.5;
    rect(ctx, wx, wy, 20 + (i % 3) * 6, 1.8, 'rgba(85, 155, 205, 0.45)');
  }

  // Low shoreline fog ribbon
  ctx.fillStyle = 'rgba(155, 195, 235, 0.06)';
  ctx.fillRect(0, GROUND_Y + 25, CANVAS_WIDTH, 10);

  // 5. Stone-Brick Bridge & Guardrail
  // Concrete/stone support piers
  for (let i = 104; i < 360; i += 62) {
    rect(ctx, i, GROUND_Y + 11, 14, 59, '#4c4640');
    rect(ctx, i + 10, GROUND_Y + 11, 4, 59, '#34302b');
    for (let py = GROUND_Y + 19; py < GROUND_Y + 62; py += 10) {
      rect(ctx, i, py, 14, 1.2, '#282420');
    }
    rect(ctx, i, GROUND_Y + 46, 14, 24, 'rgba(12, 28, 42, 0.55)');
  }
  // Light tan/steel double guardrail
  strokePath(ctx, [90, GROUND_Y - 23, 360, GROUND_Y - 23], 2.2, '#b8a996');
  strokePath(ctx, [90, GROUND_Y - 12, 360, GROUND_Y - 12], 1.4, '#877a6a');
  for (let i = 98; i < 360; i += 24) {
    strokePath(ctx, [i, GROUND_Y - 23, i, GROUND_Y], 2.5, '#a89a88');
  }
  // Stone-brick bridge deck
  rect(ctx, 90, GROUND_Y, 270, 12, '#69625a');
  rect(ctx, 90, GROUND_Y, 270, 2.5, '#8f867c');
  rect(ctx, 90, GROUND_Y + 9.5, 270, 2.5, '#403b36');
  rect(ctx, 90, GROUND_Y + 5.5, 270, 1, '#47423d');
  for (let px = 94; px < 360; px += 16) {
    rect(ctx, px, GROUND_Y + 2, 1, 3.5, '#47423d');
    rect(ctx, px + 8, GROUND_Y + 6, 1, 3.5, '#47423d');
  }

  // 6. Detailed Stone Masonry Building & Foundation
  rect(ctx, 0, GROUND_Y, 90, 70, '#4d4843');
  rect(ctx, 84, GROUND_Y, 6, 70, '#332f2b');
  for (let fy = GROUND_Y + 10; fy < GROUND_Y + 65; fy += 11) {
    rect(ctx, 0, fy, 90, 1.4, '#2f2b27');
    const stagger = (fy % 22 === 0 ? 0 : 8);
    for (let fx2 = stagger; fx2 < 84; fx2 += 18) {
      rect(ctx, fx2, fy - 10, 1.2, 10, '#2f2b27');
    }
  }
  // Lower foundation warm glowing window
  ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
  ctx.fillRect(10, GROUND_Y + 12, 30, 24);
  rect(ctx, 13, GROUND_Y + 14, 24, 20, '#3f3831');
  rect(ctx, 14.5, GROUND_Y + 15.5, 21, 17, '#fbbf24');
  rect(ctx, 17, GROUND_Y + 17.5, 16, 13, '#fef08a');
  rect(ctx, 24.2, GROUND_Y + 15.5, 1.6, 17, '#4d4134');
  rect(ctx, 14.5, GROUND_Y + 23.2, 21, 1.6, '#4d4134');

  S.f.forEach((hp, i) => {
    const y = GROUND_Y - 42 * (i + 1);
    // Stone wall base + side depth
    rect(ctx, 0, y, 90, 42, '#7d756c');
    rect(ctx, 84, y, 6, 42, '#5c554e');

    // Stone masonry block grid
    for (let row = 0; row < 4; row++) {
      const my = y + row * 10.5;
      rect(ctx, 0, my, 84, 1.1, 'rgba(42,38,34,0.42)');
      const shift = row % 2 === 0 ? 0 : 9;
      for (let mx = shift; mx < 84; mx += 18) {
        rect(ctx, mx, my, 1.1, 10.5, 'rgba(42,38,34,0.35)');
      }
    }

    // Cornice ledge + bevel highlight
    rect(ctx, 0, y, 92, 5, '#59524a');
    rect(ctx, 0, y, 92, 1.5, '#a89f95');
    rect(ctx, 0, y + 4.5, 92, 1, '#36312c');

    // Warm glowing multi-pane window + ambient glow spill
    ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
    ctx.fillRect(6, y + 6, 34, 28);
    rect(ctx, 11, y + 9, 24, 22, '#3d352e');
    rect(ctx, 12, y + 10, 22, 20, '#f59e0b');
    rect(ctx, 14, y + 12, 18, 16, '#fde047');
    rect(ctx, 22.3, y + 10, 1.6, 20, '#4d4134');
    rect(ctx, 12, y + 19.2, 22, 1.6, '#4d4134');

    // Recessed doorway / balcony opening
    rect(ctx, 56, y + 6, 34, 32, '#3a3735');
    rect(ctx, 58, y + 7, 32, 31, '#202028');
    rect(ctx, 60, y + 9, 28, 29, '#14151e');

    // Progressive structural cracks & damage chipping
    if (hp < 75) {
      strokePath(ctx, [42, y + 4, 37, y + 14, 45, y + 21, 39, y + 31], 1.8, '#36302b');
    }
    if (hp < 50) {
      strokePath(ctx, [4, y + 9, 14, y + 13, 9, y + 26, 17, y + 32], 2, '#292420');
      rect(ctx, 48, y + 11, 5, 3, '#524942');
    }
    if (hp < 25) {
      strokePath(ctx, [52, y + 4, 47, y + 15, 55, y + 24, 48, y + 38], 2.2, '#1c1816');
      strokePath(ctx, [2, y + 22, 12, y + 28, 22, y + 34], 1.8, '#1c1816');
      rect(ctx, 35, y + 24, 6, 3.5, '#423a34');
    }

    // Floor HP bar
    rect(ctx, 6, y + 34, 46, 4.5, '#11131a');
    rect(ctx, 6, y + 34, (46 * Math.max(hp, 0)) / 100, 4.5, hp > 40 ? '#22c55e' : '#ef4444');
  });

  // 6a. Rooftop Stacked Sandbags & Glowing Lantern
  if (S.f.length > 0) {
    const topY = GROUND_Y - 42 * S.f.length;
    // Sandbags stacked neatly on top parapet beside the soldier
    const bags = [
      [8, topY - 4, 15, 5],
      [22, topY - 4, 15, 5],
      [36, topY - 4, 15, 5],
      [14, topY - 8.5, 14, 5],
      [27, topY - 8.5, 15, 5],
      [20, topY - 12.5, 13, 4.5],
    ];
    for (const [bx, by, bw, bh] of bags) {
      rect(ctx, bx, by, bw, bh, '#8c785c');
      rect(ctx, bx + 1, by, bw - 2, 1.6, '#b09a7a');
      rect(ctx, bx, by + bh - 1.2, bw, 1.2, '#5c4d3a');
    }
    // Glowing warm lantern at rooftop/bridge corner
    const lx = 94;
    const ly = GROUND_Y - 9;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(lx, ly, 15, 0, Math.PI * 2);
    ctx.fill();
    rect(ctx, lx - 3, ly - 5, 6, 8, '#292524');
    rect(ctx, lx - 2, ly - 3.5, 4, 5.5, '#fbbf24');
    rect(ctx, lx - 1, ly - 2.5, 2, 3.5, '#fef9c3');
  }

  // 6b. Waving Kurdistan Flag on top of the highest floor behind the soldier
  drawKurdistanFlag(ctx, S);

  // Rubble debris from collapsed floors
  for (let i = 0; i < (5 - S.f.length) * 4; i++) {
    const rx = (i * 29) % 76;
    const ry = GROUND_Y + 4 + ((i * 7) % 20);
    rect(ctx, rx, ry, 13, 6, '#6d6760');
    rect(ctx, rx, ry, 13, 1.5, '#968f87');
    if (i % 3 === 0) {
      strokePath(ctx, [rx + 10, ry + 2, rx + 16, ry - 4], 1, '#3a3532');
    }
  }

  // 6c. Electricity Barrier at Building Base
  if (isElectricityActive(S)) {
    const pulse = 0.75 + Math.sin(S.t * 28) * 0.25;
    // Generator coil at base of building
    rect(ctx, 88, GROUND_Y - 34, 8, 34, '#263238');
    rect(ctx, 89, GROUND_Y - 32, 6, 6, '#40c4ff');
    circle(ctx, 92, GROUND_Y - 35, 4.5, '#00e5ff');
    circle(ctx, 92, GROUND_Y - 35, 2.2, '#ffffff');
    // Electric field glow & jagged arcs
    ctx.fillStyle = `rgba(64, 196, 255, ${0.14 * pulse})`;
    ctx.fillRect(88, GROUND_Y - 46, 36, 46);
    for (let arc = 0; arc < 3; arc++) {
      const ay = GROUND_Y - 10 - arc * 13;
      const j1 = Math.sin(S.t * 45 + arc * 2.1) * 5;
      const j2 = Math.cos(S.t * 38 + arc * 3.4) * 5;
      strokePath(
        ctx,
        [92, GROUND_Y - 34 + arc * 7, 102, ay + j1, 112, ay - j2, 122, ay + j1 * 0.5],
        2,
        '#40c4ff',
      );
      strokePath(
        ctx,
        [92, GROUND_Y - 34 + arc * 7, 102, ay + j1, 112, ay - j2, 122, ay + j1 * 0.5],
        0.9,
        '#e0f7fa',
      );
    }
    // Dual bar: timer (cyan) & remaining kills (gold)
    rect(ctx, 86, GROUND_Y - 53, 36, 3.5, '#111');
    rect(ctx, 86, GROUND_Y - 53, 36 * Math.max(0, S.elecTime / ELEC_DURATION), 3.5, '#40c4ff');
    rect(ctx, 86, GROUND_Y - 48.5, 36, 3, '#111');
    rect(ctx, 86, GROUND_Y - 48.5, 36 * Math.max(0, (ELEC_MAX_KILLS - S.elecKills) / ELEC_MAX_KILLS), 3, '#ffd740');
  }

  // 7. Kurdish Special-Forces Soldier with Green Beret, Kurdistan Flag Patch, Backpack, Vest & Weapon Aim
  const soldierX = getSoldierX(S);
  const soldierY = S.sy;
  const breath = run && !paused ? Math.sin(S.t * 4) * 0.7 : 0;
  const recoilPush = fx.recoil * 3.2;

  drawSoldierCharacter(ctx, S, soldierX, soldierY, ang, breath, recoilPush, getReloadTime(S));

  // 8. Shell Casings
  for (let i = 0; i < fx.casings.length; i++) {
    const c = fx.casings[i];
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    rect(ctx, -2, -1, 4, 2, '#eab308');
    ctx.restore();
  }

  // 9. Zombies
  for (let i = 0; i < S.z.length; i++) {
    drawZombieCharacter(ctx, S, S.z[i], GROUND_Y);
  }

  // 10. Fireballs with Soft Fire Glow
  for (let i = 0; i < S.e.length; i++) {
    const e = S.e[i];
    ctx.fillStyle = 'rgba(255, 100, 15, 0.24)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 17, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, e.x - e.vx * 0.07, e.y - e.vy * 0.07, 5, '#b93a10');
    circle(ctx, e.x, e.y, 9, '#ff6a00');
    circle(ctx, e.x, e.y, 4, '#ffe066');
  }

  // 11. Bullets with crisp tracer tail
  const curDm = activeWeapon(S).dm;
  for (let i = 0; i < S.b.length; i++) {
    const b = S.b[i];
    const r = 2 + Math.min(curDm, 6) * 0.4;
    if (!b.back) {
      strokePath(
        ctx,
        [b.x, b.y, b.x - b.vx * 0.018, b.y - b.vy * 0.018],
        Math.max(1.5, r * 0.9),
        'rgba(255, 175, 45, 0.65)',
      );
    }
    circle(ctx, b.x, b.y, r, b.back ? '#cfd8dc' : '#fde047');
  }

  // 12. Fiery Muzzle Flashes
  for (let i = 0; i < fx.flashes.length; i++) {
    const f = fx.flashes[i];
    const alpha = f.life / f.maxLife;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.ang);
    ctx.globalAlpha = alpha;
    // Fiery warm bloom
    ctx.fillStyle = 'rgba(255, 130, 20, 0.48)';
    ctx.beginPath();
    ctx.arc(5, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    // Outer orange spikes + hot yellow-white core
    fillPoly(ctx, [0, -7, 8, -2, 20, 0, 8, 2, 0, 7, 3, 0], '#ff7b00');
    fillPoly(ctx, [0, -3.5, 14, 0, 0, 3.5, 4, 0], '#fef08a');
    ctx.restore();
  }

  // 13. Thrown Grenades
  for (let i = 0; i < S.g.length; i++) {
    const g = S.g[i];
    circle(ctx, g.x, g.y, 4.5, '#558b2f');
    circle(ctx, g.x - 1, g.y - 1, 2, '#8bc34a');
    circle(ctx, g.x + 2, g.y - 4, 2.2, '#ff6a00');
    circle(ctx, g.x + 2, g.y - 4, 1.1, '#ffe066');
  }

  // 14. Explosion Shockwaves
  for (let i = 0; i < fx.shockwaves.length; i++) {
    const sw = fx.shockwaves[i];
    const progress = 1 - sw.life / sw.maxLife;
    const radius = 10 + sw.maxRadius * progress;
    ctx.globalAlpha = Math.max(0, (1 - progress) * 0.75);
    ctx.strokeStyle = '#ffb74d';
    ctx.lineWidth = 3 * (1 - progress * 0.6);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 15. Hit / Debris / Spark Particles
  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 16. Floating Headshot Bonus Text
  for (let i = 0; i < fx.texts.length; i++) {
    const ft = fx.texts[i];
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    drawText(ctx, ft.text, ft.x, ft.y, 12, ft.color);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // End world shake transform

  // Soldier Wave-End Speech Bubble (overlays & HUD panels live in dedicated metallic UI frames)
  if (run && !paused && S.quoteTime > 0 && S.quote) {
    drawSoldierSpeechBubble(ctx, S.quote, soldierX, soldierY, S.f.length, S.quoteTime);
  }
}
