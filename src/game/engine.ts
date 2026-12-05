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
  Zombie,
  ZombieKind,
} from './types';

export const CANVAS_WIDTH = 360;
export const CANVAS_HEIGHT = 480;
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

const ZOMBIE_COLORS: Record<ZombieKind, [string, string]> = {
  n: ['#7d9b63', '#4a3b44'],
  f: ['#8fa3a8', '#2f3b52'],
  j: ['#c6c85a', '#3f5a32'],
  t: ['#e08a4a', '#6e1f12'],
  s: ['#6f9487', '#454b55'],
  B: ['#8a6fa8', '#5a1f24'],
};

// Precomputed deterministic starfield (no per-frame allocation)
const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 73 + 19) % 348) + 6,
  y: ((i * 47 + 13) % 165) + 8,
  r: i % 5 === 0 ? 1.3 : 0.85,
  phase: i * 1.7,
  speed: 1.5 + (i % 4) * 0.65,
  tint: i % 6 === 0 ? '#cfe4ff' : i % 7 === 0 ? '#ffe7ba' : '#ffffff',
}));

// Precomputed parallax city towers
const FAR_BUILDINGS = Array.from({ length: 11 }, (_, i) => ({
  x: 78 + i * 28,
  w: 22 + (i % 3) * 4,
  h: 46 + ((i * 41) % 72),
  antenna: i % 3 === 0,
}));

const MID_BUILDINGS = Array.from({ length: 8 }, (_, i) => ({
  x: 95 + i * 34,
  w: 28,
  h: 40 + ((i * 37) % 70),
  litMask: (i * 5 + 3) % 7,
}));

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

    // Rich night sky gradient
    const sky = octx.createLinearGradient(0, 0, 0, GROUND_Y + 35);
    sky.addColorStop(0, '#070b18');
    sky.addColorStop(0.5, '#121a33');
    sky.addColorStop(1, '#202a49');
    octx.fillStyle = sky;
    octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Soft horizon mist glow
    const mist = octx.createLinearGradient(0, GROUND_Y - 55, 0, GROUND_Y + 35);
    mist.addColorStop(0, 'rgba(110, 145, 195, 0)');
    mist.addColorStop(0.7, 'rgba(110, 145, 195, 0.09)');
    mist.addColorStop(1, 'rgba(80, 120, 165, 0.14)');
    octx.fillStyle = mist;
    octx.fillRect(0, GROUND_Y - 55, CANVAS_WIDTH, 90);

    // Moon outer atmospheric glow
    const glow = octx.createRadialGradient(320, 100, 14, 320, 100, 82);
    glow.addColorStop(0, 'rgba(235, 228, 185, 0.34)');
    glow.addColorStop(0.35, 'rgba(185, 200, 235, 0.14)');
    glow.addColorStop(1, 'rgba(27, 33, 56, 0)');
    octx.fillStyle = glow;
    octx.beginPath();
    octx.arc(320, 100, 82, 0, Math.PI * 2);
    octx.fill();

    // Moon body with subtle spherical shading
    const moonGrad = octx.createRadialGradient(314, 94, 4, 320, 100, 20);
    moonGrad.addColorStop(0, '#f4efda');
    moonGrad.addColorStop(0.7, '#d9d3b5');
    moonGrad.addColorStop(1, '#b5ae8e');
    octx.fillStyle = moonGrad;
    octx.beginPath();
    octx.arc(320, 100, 18, 0, Math.PI * 2);
    octx.fill();

    // Craters
    octx.fillStyle = 'rgba(155, 148, 120, 0.65)';
    octx.beginPath();
    octx.arc(313, 95, 4, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(326, 104, 2.8, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(318, 109, 2.1, 0, Math.PI * 2);
    octx.fill();
  }
  cachedBackdrop = off;
  cachedBackdropDpr = dpr;
  return off;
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
    dm: 1,
    rp: 1,
    mg: 1,
    rl: 1,
    f: [100],
    hp: 100,
    ammo: 10,
    load: 0,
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
    gr: 1.5,
  };
}

export function getUpgradeCost(S: GameState, key: UpgradeKey): number {
  const base = 8 * (key === 'fl' ? Math.max(1, S.f.length) : S[key]);
  return Math.max(1, Math.round(base * DIFFICULTY_CONFIG[S.diff].cost));
}

export function getGrenadeCost(S: GameState): number {
  const base = 10 + (S.w - 1) * 5;
  return Math.max(1, Math.round(base * DIFFICULTY_CONFIG[S.diff].cost));
}

export function getMagSize(S: GameState): number {
  return 10 + (S.mg - 1) * 5;
}

export function getReloadTime(S: GameState): number {
  return Math.max(0.7, 2.5 - (S.rl - 1) * 0.3);
}

export function isUpgradeMaxed(S: GameState, key: UpgradeKey): boolean {
  if (key === 'fl') {
    return !S.f.length || S.f.length >= 5;
  }
  const cap = MAX_LEVELS[key] ?? 99;
  return S[key] >= cap;
}

export function getSoldierHomeY(S: GameState): number {
  return S.f.length ? GROUND_Y - 42 * S.f.length + 16 : GROUND_Y - 20;
}

export function getSoldierX(S: GameState): number {
  return S.f.length ? 78 : 42;
}

export function getHudSnapshot(S: GameState): HudSnapshot {
  return {
    pts: S.pts,
    kills: S.kills,
    w: S.w,
    dm: S.dm,
    rp: S.rp,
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
    over: S.over,
  };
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
    S[key]++;
    if (key === 'mg') {
      S.ammo += 5;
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
  if (!S.load && S.ammo < getMagSize(S)) {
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
    hp = wave * (9 + S.rp * 2);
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
  S.t += dt;
  S.msg -= dt;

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

  if (S.load > 0) {
    S.load -= dt;
    if (S.load <= 0) {
      S.load = 0;
      S.ammo = getMagSize(S);
      snd.ready();
    }
  }

  if (!S.ammo && !S.load) {
    triggerReload(S);
  }

  S.cd -= dt;
  if (aim && S.cd <= 0 && !S.load && S.ammo > 0) {
    S.cd = 0.45;
    S.q = S.rp;
    S.qt = 0;
  }

  S.qt -= dt;
  if (S.q > 0 && S.qt <= 0 && !S.load && S.ammo > 0) {
    S.q--;
    S.qt = 0.07;
    S.ammo--;
    snd.shot();
    const muzzleX = soldierX + Math.cos(angRef.current) * 22;
    const muzzleY = soldierY + Math.sin(angRef.current) * 22;
    S.b.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(angRef.current) * 560,
      vy: Math.sin(angRef.current) * 560,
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
                z.hp -= S.dm;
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
      const blastDmg = 8 + S.w * 3 + S.dm * 2;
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

  if (hudDirty) {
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

function drawZombie(ctx: CanvasRenderingContext2D, S: GameState, z: Zombie): void {
  const rate = z.k === 'B' ? 4 : z.k === 'j' ? 5.5 : 7;
  const phase = S.t * rate + z.o;
  const walk = Math.sin(phase) * 5;
  const bob = Math.abs(Math.cos(phase)) * (z.k === 'f' ? 0 : 1.6);
  const lean = z.k === 'f' ? -0.14 : Math.sin(phase * 0.5) * 0.04;
  const a = z.x;
  const y = z.y;
  const [sk, cl] = ZOMBIE_COLORS[z.k];

  ctx.save();
  ctx.translate(a, y);
  ctx.scale(z.s, z.s);
  if (z.k === 'j') {
    const airHeight = Math.max(0, GROUND_Y - y);
    const stretch = 1 + Math.min(0.12, airHeight / 750);
    ctx.scale(1 / Math.sqrt(stretch), stretch);
  }
  ctx.rotate(lean);
  ctx.translate(-a, -y);

  // Subtle fire aura around fire-thrower (no shadowBlur for 60 FPS)
  if (z.k === 't') {
    const pulse = 0.85 + Math.sin(S.t * 14 + z.o) * 0.15;
    ctx.fillStyle = 'rgba(255, 110, 20, 0.18)';
    ctx.beginPath();
    ctx.arc(a - 14, y - 42, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 185, 60, 0.2)';
    ctx.beginPath();
    ctx.arc(a - 25, y - 34, 14 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Boss dark crimson/purple menace aura
  if (z.k === 'B') {
    const bp = 0.9 + Math.sin(S.t * 5 + z.o) * 0.1;
    ctx.fillStyle = 'rgba(180, 50, 120, 0.14)';
    ctx.beginPath();
    ctx.arc(a - 4, y - 30, 30 * bp, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winged zombie articulated bat wings
  if (z.k === 'f') {
    const flap = Math.sin(S.t * 14 + z.o) * 16;
    const flap2 = Math.cos(S.t * 14 + z.o) * 5;
    fillPoly(
      ctx,
      [
        a,
        y - 30,
        a + 20,
        y - 44 - flap * 0.55,
        a + 35,
        y - 53 - flap,
        a + 29,
        y - 35 - flap * 0.5,
        a + 41,
        y - 30 - flap * 0.45 + flap2,
        a + 22,
        y - 25,
        a + 26,
        y - 16,
        a,
        y - 22,
      ],
      '#7b4f8f',
    );
    strokePath(ctx, [a, y - 30, a + 20, y - 44 - flap * 0.55, a + 35, y - 53 - flap], 2, '#c9a0dc');
    strokePath(ctx, [a + 18, y - 34 - flap * 0.3, a + 36, y - 31 - flap * 0.45], 1.2, '#a77cc0');
  }

  // Articulated legs
  const legLift1 = Math.max(0, Math.sin(phase)) * 3;
  const legLift2 = Math.max(0, -Math.sin(phase)) * 3;
  strokePath(ctx, [a + 3, y - 18 - bob, a + walk * 0.6 + 2, y - 9 - legLift1, a + walk, y - legLift1 * 0.4], 5, '#2b2535');
  strokePath(ctx, [a + 5, y - 18 - bob, a - walk * 0.6 + 7, y - 8 - legLift2, a - walk + 4, y - legLift2 * 0.4], 5, '#3e3552');

  // Torso & tattered clothes
  fillPoly(
    ctx,
    [
      a - 12,
      y - 35 - bob,
      a + 6,
      y - 38 - bob,
      a + 12,
      y - 16 - bob,
      a + 6,
      y - 20 - bob,
      a + 2,
      y - 13 - bob,
      a - 2,
      y - 19 - bob,
      a - 7,
      y - 15 - bob,
    ],
    cl,
  );
  // Subtle shoulder highlight
  strokePath(ctx, [a - 11, y - 35 - bob, a + 5, y - 38 - bob], 1.5, 'rgba(255,255,255,0.12)');

  // Exposed ribs
  for (let i = 0; i < 3; i++) {
    strokePath(ctx, [a - 6, y - 31 + i * 4 - bob, a + 2, y - 32 + i * 4 - bob], 1.5, '#d8d2b8');
  }

  // Boss glowing chest core
  if (z.k === 'B') {
    circle(ctx, a - 4, y - 26 - bob, 3.2, '#ff4081');
  }

  // Outstretched arms & claws
  for (const k of [0, 6]) {
    const hx = a - 24 + k / 2;
    const hy = y - 30 + k + walk / 3 - bob;
    strokePath(ctx, [a - 5, y - 33 + k / 2 - bob, a - 15, y - 26 + k - bob, hx, hy], z.k === 'B' ? 5 : 3.5, sk);
    for (let i = -1; i < 2; i++) {
      strokePath(ctx, [hx, hy, hx - 6, hy + i * 3 + 2], 1, '#e8e0c8');
    }
  }

  // Head & wound
  circle(ctx, a - 9, y - 43 - bob, 10, sk);
  circle(ctx, a - 4, y - 48 - bob, 3, '#8b1a1a');

  // Boss horns
  if (z.k === 'B') {
    strokePath(ctx, [a - 14, y - 51 - bob, a - 19, y - 62 - bob, a - 9, y - 53 - bob], 3, '#e8e0c8');
    strokePath(ctx, [a - 5, y - 52 - bob, a + 3, y - 62 - bob, a + 1, y - 48 - bob], 3, '#e8e0c8');
  }

  // Fire-thrower flame crown & hand fireball
  if (z.k === 't') {
    const flicker = Math.sin(S.t * 18 + z.o) * 2.5;
    fillPoly(
      ctx,
      [
        a - 17,
        y - 50 - bob,
        a - 13,
        y - 64 - flicker - bob,
        a - 9,
        y - 54 - bob,
        a - 4,
        y - 67 + flicker * 0.6 - bob,
        a - 1,
        y - 50 - bob,
      ],
      '#ff7b00',
    );
    fillPoly(
      ctx,
      [a - 14, y - 51 - bob, a - 11, y - 59 - flicker * 0.5 - bob, a - 7, y - 52 - bob, a - 4, y - 60 - bob, a - 2, y - 51 - bob],
      '#ffe066',
    );
    const orbScale = z.cd < 0.6 ? 1.25 : 1;
    circle(ctx, a - 25, y - 34 - bob, 6 * orbScale, '#ff5a00');
    circle(ctx, a - 25, y - 34 - bob, 3 * orbScale, '#ffe066');
  }

  // Eyes with subtle crimson glow
  circle(ctx, a - 14, y - 46 - bob, 3.6, 'rgba(255,40,20,0.28)');
  circle(ctx, a - 14, y - 46 - bob, 3, '#1a0a0a');
  circle(ctx, a - 7, y - 47 - bob, 2.5, '#1a0a0a');
  circle(ctx, a - 14, y - 46 - bob, 1.7, '#ff2a1a');
  circle(ctx, a - 7, y - 47 - bob, 1.3, '#ff2a1a');

  // Jaw & teeth
  rect(ctx, a - 17, y - 41 - bob, 11, 7, '#2a0508');
  for (let i = 0; i < 4; i++) {
    rect(ctx, a - 17 + i * 3, y - 41 - bob, 1.5, 3, '#eee6c0');
    rect(ctx, a - 16 + i * 3, y - 36 - bob, 1.5, 2, '#eee6c0');
  }

  // Riot shield with bevel, rivets, and impact cracks
  if (z.sh > 0) {
    rect(ctx, a - 33, y - 56 - bob, 9, 50, '#96a2ae');
    rect(ctx, a - 32, y - 55 - bob, 3, 48, '#cdd6df');
    rect(ctx, a - 26, y - 56 - bob, 2, 50, '#5a6570');
    for (let i = 0; i < 3; i++) {
      circle(ctx, a - 28, y - 48 + i * 17 - bob, 1.5, '#37414a');
    }
    if (z.sh < 3) strokePath(ctx, [a - 33, y - 45 - bob, a - 27, y - 35 - bob, a - 31, y - 27 - bob], 1.5, '#222');
    if (z.sh < 2) strokePath(ctx, [a - 24, y - 22 - bob, a - 31, y - 16 - bob, a - 26, y - 8 - bob], 1.5, '#222');
  }

  ctx.restore();

  // Zombie HP Bar
  const barW = 24 * z.s;
  rect(ctx, a - barW / 2, y - 69 * z.s, barW, 4, '#111');
  rect(
    ctx,
    a - barW / 2,
    y - 69 * z.s,
    (barW * z.hp) / z.m,
    4,
    z.k === 'B' ? '#e040fb' : '#e24b4a',
  );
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
    rect(ctx, bx, by, b.w, b.h, '#161e36');
    if (b.antenna) {
      rect(ctx, bx + b.w / 2 - 0.5, by - 9, 1, 9, '#2b3659');
      if (i % 2 === 0) {
        circle(ctx, bx + b.w / 2, by - 9, 1.1, Math.sin(S.t * 3 + i) > 0 ? '#ff5252' : '#4a1c1c');
      }
    }
  }

  // Subtle drifting horizon fog behind mid city
  const fogX1 = ((S.t * 6) % 420) - 60;
  const fogX2 = ((S.t * 3.8 + 180) % 420) - 60;
  ctx.fillStyle = 'rgba(130, 165, 210, 0.07)';
  ctx.beginPath();
  ctx.ellipse(fogX1, GROUND_Y - 34, 85, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(fogX2, GROUND_Y - 18, 95, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < MID_BUILDINGS.length; i++) {
    const b = MID_BUILDINGS[i];
    const bx = b.x + midOffset;
    const by = GROUND_Y - b.h;
    rect(ctx, bx, by, b.w, b.h, '#222945');
    rect(ctx, bx, by, b.w, 2, '#333d62');
    // Lit & dim window grid
    for (let wy = by + 9; wy < GROUND_Y - 14; wy += 12) {
      for (let wx = bx + 5; wx < bx + b.w - 7; wx += 9) {
        const isLit = ((wx + wy + b.litMask) | 0) % 3 === 0;
        rect(ctx, wx, wy, 4.5, 6, isLit ? '#8e7f47' : '#181e33');
      }
    }
  }

  // 4. Water + Animated Reflections
  const waterGrad = ctx.createLinearGradient(0, GROUND_Y + 30, 0, CANVAS_HEIGHT);
  waterGrad.addColorStop(0, '#10344a');
  waterGrad.addColorStop(0.45, '#123a52');
  waterGrad.addColorStop(1, '#081b28');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(-6, GROUND_Y + 30, CANVAS_WIDTH + 12, CANVAS_HEIGHT - (GROUND_Y + 24));

  // Moon reflection shimmer column on water
  for (let i = 0; i < 8; i++) {
    const ry = 312 + i * 14;
    const rw = Math.max(6, 28 - i * 2.3 + Math.sin(S.t * 3 + i) * 3);
    const rx = 320 - rw / 2 + Math.sin(S.t * 2.2 + i * 0.9) * 3.5;
    ctx.fillStyle = `rgba(225, 218, 175, ${0.22 - i * 0.02})`;
    ctx.fillRect(rx, ry, rw, 2.2);
  }

  // Warm building window reflection on water
  if (S.f.length > 0) {
    for (let i = 0; i < 5; i++) {
      const rx = 14 + Math.sin(S.t * 2.6 + i) * 3;
      ctx.fillStyle = `rgba(242, 207, 107, ${0.14 - i * 0.022})`;
      ctx.fillRect(rx, 314 + i * 11, 18 - i * 2, 2);
    }
  }

  // Animated water surface wave lines
  for (let i = 0; i < 16; i++) {
    const wx = ((i * 57 + S.t * 14) % (CANVAS_WIDTH + 30)) - 20;
    const wy = 306 + (i % 7) * 15;
    rect(ctx, wx, wy, 20 + (i % 3) * 6, 1.8, 'rgba(65, 128, 165, 0.45)');
  }

  // Low shoreline fog ribbon
  ctx.fillStyle = 'rgba(155, 190, 225, 0.05)';
  ctx.fillRect(0, GROUND_Y + 25, CANVAS_WIDTH, 10);

  // 5. Textured Bridge / Pier
  // Support pilings with shaded edges and damp waterline bands
  for (let i = 100; i < 360; i += 60) {
    rect(ctx, i, GROUND_Y + 12, 10, 58, '#57432f');
    rect(ctx, i + 7, GROUND_Y + 12, 3, 58, '#3f3021');
    rect(ctx, i, GROUND_Y + 46, 10, 24, '#2a2420');
  }
  // Wooden guard rail
  strokePath(ctx, [90, GROUND_Y - 24, 360, GROUND_Y - 24], 2.2, '#9c8266');
  strokePath(ctx, [90, GROUND_Y - 12, 360, GROUND_Y - 12], 1.2, '#6d5742');
  for (let i = 100; i < 360; i += 26) {
    strokePath(ctx, [i, GROUND_Y - 24, i, GROUND_Y], 2.4, '#8f7559');
  }
  // Main bridge deck + plank texture + iron bolts
  rect(ctx, 90, GROUND_Y, 270, 12, '#7a5f4a');
  rect(ctx, 90, GROUND_Y, 270, 2.5, '#9d7d63');
  rect(ctx, 90, GROUND_Y + 10, 270, 2.5, '#4b3727');
  for (let px = 96; px < 360; px += 14) {
    rect(ctx, px, GROUND_Y + 1, 1, 10, '#5a4332');
    circle(ctx, px + 3, GROUND_Y + 5, 0.8, '#332922');
  }

  // 6. Detailed Building & Foundation with Cracks
  rect(ctx, 0, GROUND_Y, 90, 70, '#46433f');
  rect(ctx, 84, GROUND_Y, 6, 70, '#302e2b');
  for (let fy = GROUND_Y + 10; fy < GROUND_Y + 65; fy += 14) {
    rect(ctx, 0, fy, 90, 1.5, '#373430');
  }

  S.f.forEach((hp, i) => {
    const y = GROUND_Y - 42 * (i + 1);
    // Wall base + side depth
    rect(ctx, 0, y, 90, 42, '#8f877f');
    rect(ctx, 84, y, 6, 42, '#756e66');

    // Subtle mortar seams
    rect(ctx, 0, y + 14, 58, 1, 'rgba(60,55,50,0.22)');
    rect(ctx, 0, y + 28, 58, 1, 'rgba(60,55,50,0.22)');

    // Cornice ledge + top highlight
    rect(ctx, 0, y, 90, 4.5, '#57514b');
    rect(ctx, 0, y, 90, 1.2, '#b2a9a0');

    // Warm glowing multi-pane window + ambient glow
    ctx.fillStyle = 'rgba(242, 207, 107, 0.14)';
    ctx.fillRect(8, y + 7, 30, 26);
    rect(ctx, 11, y + 9, 24, 22, '#4a433d');
    rect(ctx, 12, y + 10, 22, 20, '#f2cf6b');
    rect(ctx, 22.5, y + 10, 1.5, 20, '#574c3e');
    rect(ctx, 12, y + 19, 22, 1.5, '#574c3e');

    // Recessed doorway / balcony opening
    rect(ctx, 56, y + 6, 34, 32, '#3a3735');
    rect(ctx, 58, y + 7, 32, 31, '#202028');
    rect(ctx, 60, y + 9, 28, 29, '#16161d');

    // Progressive structural cracks & damage chipping
    if (hp < 75) {
      strokePath(ctx, [42, y + 4, 37, y + 14, 45, y + 21, 39, y + 31], 1.8, '#3d3732');
    }
    if (hp < 50) {
      strokePath(ctx, [4, y + 9, 14, y + 13, 9, y + 26, 17, y + 32], 2, '#2d2824');
      rect(ctx, 48, y + 11, 5, 3, '#635952');
    }
    if (hp < 25) {
      strokePath(ctx, [52, y + 4, 47, y + 15, 55, y + 24, 48, y + 38], 2.2, '#1f1b18');
      strokePath(ctx, [2, y + 22, 12, y + 28, 22, y + 34], 1.8, '#1f1b18');
      rect(ctx, 35, y + 24, 6, 3.5, '#504740');
    }

    // Floor HP bar
    rect(ctx, 6, y + 34, 46, 5, '#1b1b1e');
    rect(ctx, 6, y + 34, (46 * Math.max(hp, 0)) / 100, 5, hp > 40 ? '#5dca5a' : '#e24b4a');
  });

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

  // 7. Soldier with Breathing, Recoil, & Reload Animation
  const soldierX = getSoldierX(S);
  const soldierY = S.sy;
  const breath = run && !paused ? Math.sin(S.t * 4) * 0.7 : 0;
  const recoilPush = fx.recoil * 3.2;

  // Legs & boots
  rect(ctx, soldierX - 7, soldierY + 12, 5, 7, '#2c3524');
  rect(ctx, soldierX + 2, soldierY + 12, 5, 7, '#242b1d');
  // Torso + tactical vest
  rect(ctx, soldierX - 7, soldierY - 6 + breath, 14, 18, '#4b6b3a');
  rect(ctx, soldierX - 5, soldierY - 4 + breath, 10, 12, '#3a542d');
  // Head
  circle(ctx, soldierX, soldierY - 12 + breath, 7, '#e8b894');
  circle(ctx, soldierX + 3.5, soldierY - 13 + breath, 1.1, '#261c16');
  // Helmet + rim
  rect(ctx, soldierX - 8, soldierY - 21 + breath, 16, 7, '#34502c');
  rect(ctx, soldierX - 8, soldierY - 16 + breath, 16, 2, '#25391f');

  // Weapon + Recoil + Animated Magazine on Reload
  ctx.save();
  ctx.translate(soldierX - Math.cos(ang) * recoilPush, soldierY + breath - Math.sin(ang) * recoilPush);
  ctx.rotate(ang);
  rect(ctx, -2, -2.5, 6, 5, '#3b2b20');
  rect(ctx, 3, -3, 18, 5, '#111318');
  rect(ctx, 5, -3.5, 12, 1.5, '#3b424d');
  const magOffset = S.load > 0 ? Math.sin((S.load / getReloadTime(S)) * Math.PI) * 5 : 0;
  rect(ctx, 6, 1 + magOffset, 4.5, S.load ? 4 : 8.5, '#1a1d22');
  ctx.restore();

  // Soldier HP & Reload bar
  rect(ctx, soldierX - 20, soldierY - 30, 40, 4, '#111');
  rect(ctx, soldierX - 20, soldierY - 30, (40 * S.hp) / 100, 4, '#40c4ff');
  if (S.load > 0) {
    rect(ctx, soldierX - 20, soldierY - 37, 40, 4, '#111');
    rect(ctx, soldierX - 20, soldierY - 37, 40 * (1 - S.load / getReloadTime(S)), 4, '#ffd54f');
  }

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
    drawZombie(ctx, S, S.z[i]);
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
  for (let i = 0; i < S.b.length; i++) {
    const b = S.b[i];
    const r = 2 + Math.min(S.dm, 6) * 0.4;
    if (!b.back) {
      strokePath(
        ctx,
        [b.x, b.y, b.x - b.vx * 0.018, b.y - b.vy * 0.018],
        Math.max(1.5, r * 0.9),
        'rgba(255, 213, 79, 0.45)',
      );
    }
    circle(ctx, b.x, b.y, r, b.back ? '#cfd8dc' : '#ffd54f');
  }

  // 12. Muzzle Flashes
  for (let i = 0; i < fx.flashes.length; i++) {
    const f = fx.flashes[i];
    const alpha = f.life / f.maxLife;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.ang);
    ctx.globalAlpha = alpha;
    // Soft warm glow
    ctx.fillStyle = 'rgba(255, 190, 60, 0.38)';
    ctx.beginPath();
    ctx.arc(4, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    // Sharp flash cone
    fillPoly(ctx, [0, -3.5, 15, 0, 0, 3.5, 4, 0], '#fff3b0');
    fillPoly(ctx, [0, -6, 6, -1, 0, 0, 6, 1, 0, 6, -2, 0], '#ffd54f');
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

  // 14. Canvas HUD Header & Ammo Strip (Preserved 100% identically)
  drawText(ctx, 'شەوی زۆمبی', 180, 28, 20, '#ff6e60');
  drawText(ctx, `شەپۆل: ${S.w}   پۆینت: ${S.pts}`, 180, 58, 14);
  drawText(ctx, `ماوە: ${S.left + S.z.length + (S.boss ? 1 : 0)}   کوژراو: ${S.kills}`, 180, 78, 12);

  rect(ctx, 95, 318, 170, 24, 'rgba(0,0,0,0.75)');
  drawText(ctx, S.load ? 'پڕکردنەوە...' : `فیشەک: ${S.ammo} / ${getMagSize(S)}`, 180, 335, 14);

  // 15. Overlays / Banners (Preserved 100% identically)
  if (!run || paused) {
    rect(ctx, 0, 110, CANVAS_WIDTH, 80, 'rgba(0,0,0,0.8)');
    if (paused) {
      drawText(ctx, 'یارییەکە وەستاوە', 180, 156, 20);
    } else if (S.over) {
      drawText(ctx, S.note, 180, 142, 20);
      drawText(ctx, `شەپۆل: ${S.w}  کوژراو: ${S.kills}`, 180, 172, 16);
    } else {
      drawText(ctx, 'شەوی زۆمبی', 180, 145, 26, '#ff6e60');
      drawText(ctx, 'پەنجەت دابگرە بۆ نیشانە و تەقە', 180, 175, 14);
    }
  } else if (S.brk > 0) {
    drawText(ctx, `شەپۆلی ${S.w}${S.boss ? ' (بۆس!)' : ''}`, 210, 112, 22, '#ffd740');
    drawText(
      ctx,
      S.w === 2 ? 'نوێ: باڵدار و بازدەر' : S.w === 3 ? 'نوێ: ئاگرفڕێدەر و قەڵغاندار' : 'ئامادەبە',
      210,
      138,
      14,
    );
    drawText(ctx, String(Math.ceil(S.brk)), 210, 162, 18);
  } else if (S.msg > 0) {
    drawText(ctx, S.note, 210, 110, 18, '#ffd740');
  }
}
