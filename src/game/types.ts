export type ZombieKind = 'n' | 'f' | 'j' | 's' | 't' | 'B';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type WeaponId = 'pistol' | 'shotgun' | 'ak47';

export type UpgradeKey = 'dm' | 'rp' | 'mg' | 'rl' | 'fl';

export interface WeaponState {
  unlocked: boolean;
  dm: number;
  rp: number;
  mg: number;
  rl: number;
  ammo: number;
}

export interface Zombie {
  k: ZombieKind;
  x: number;
  y: number;
  hp: number;
  m: number;
  s: number;
  v: number;
  o: number;
  sh: number;
  cd: number;
  stop: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  dead?: boolean;
  back?: boolean;
}

export interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dead?: boolean;
}

export interface Grenade {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dead?: boolean;
}

export interface GameState {
  diff: Difficulty;
  pts: number;
  kills: number;
  w: number;
  left: number;
  boss: boolean;
  brk: number;
  weapon: WeaponId;
  weapons: Record<WeaponId, WeaponState>;
  f: number[];
  hp: number;
  load: number;
  elecTime: number;
  elecKills: number;
  z: Zombie[];
  b: Bullet[];
  e: EnemyProjectile[];
  g: Grenade[];
  sp: number;
  cd: number;
  q: number;
  qt: number;
  sy: number;
  over: boolean;
  t: number;
  msg: number;
  note: string;
  quote: string;
  quoteTime: number;
  gr: number;
}

export interface BestRecord {
  w: number;
  k: number;
}

export type BestRecords = Record<Difficulty, BestRecord>;

export interface AimPoint {
  x: number;
  y: number;
}

export interface HudSnapshot {
  pts: number;
  kills: number;
  w: number;
  weapon: WeaponId;
  weapons: Record<WeaponId, WeaponState>;
  shotgunCost: number;
  ak47Cost: number;
  elecCost: number;
  elecActive: boolean;
  elecTimeLeft: number;
  elecKillsLeft: number;
  dm: number;
  rp: number;
  mgSize: number;
  rlTime: string;
  floors: number;
  dmCost: number;
  rpCost: number;
  mgCost: number;
  rlCost: number;
  flCost: number;
  grenadeCost: number;
  dmMaxed: boolean;
  rpMaxed: boolean;
  mgMaxed: boolean;
  rlMaxed: boolean;
  flMaxed: boolean;
  remaining: number;
  ammo: number;
  loading: boolean;
  brk: number;
  boss: boolean;
  hp: number;
  note: string;
  overReason: string;
  over: boolean;
}
