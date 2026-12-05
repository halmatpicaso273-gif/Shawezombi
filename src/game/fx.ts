export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  life: number;
}

export interface MuzzleFlash {
  x: number;
  y: number;
  ang: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface VisualFX {
  particles: Particle[];
  casings: ShellCasing[];
  flashes: MuzzleFlash[];
  shockwaves: Shockwave[];
  texts: FloatingText[];
  recoil: number;
  shake: number;
  shakeTime: number;
}

const MAX_PARTICLES = 72;
const MAX_CASINGS = 22;
const MAX_FLASHES = 3;
const MAX_SHOCKWAVES = 4;
const MAX_TEXTS = 10;

export function createVisualFX(): VisualFX {
  return {
    particles: [],
    casings: [],
    flashes: [],
    shockwaves: [],
    texts: [],
    recoil: 0,
    shake: 0,
    shakeTime: 0,
  };
}

export function spawnParticles(
  fx: VisualFX,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  sizeMin: number,
  sizeMax: number,
  lifeMin: number,
  lifeMax: number,
  gravity = 240,
  angleCenter?: number,
  angleSpread = Math.PI * 2,
): void {
  for (let i = 0; i < count; i++) {
    if (fx.particles.length >= MAX_PARTICLES) {
      fx.particles.shift();
    }
    const base = angleCenter !== undefined ? angleCenter : 0;
    const angle = base + (Math.random() - 0.5) * angleSpread;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: maxLife,
      maxLife,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
      gravity,
    });
  }
}

export function spawnMuzzleShot(fx: VisualFX, x: number, y: number, ang: number, soldierX: number, soldierY: number): void {
  if (fx.flashes.length >= MAX_FLASHES) {
    fx.flashes.shift();
  }
  fx.flashes.push({
    x,
    y,
    ang,
    life: 0.065,
    maxLife: 0.065,
  });
  fx.recoil = 1;

  if (fx.casings.length >= MAX_CASINGS) {
    fx.casings.shift();
  }
  const backDir = -Math.cos(ang);
  fx.casings.push({
    x: soldierX + Math.cos(ang) * 7,
    y: soldierY + Math.sin(ang) * 7 - 2,
    vx: backDir * (28 + Math.random() * 25) - 18,
    vy: -55 - Math.random() * 45,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 20,
    life: 0.85,
  });
}

export function triggerShake(fx: VisualFX, amount: number): void {
  fx.shake = Math.max(fx.shake, amount);
}

export function spawnShockwave(fx: VisualFX, x: number, y: number, maxRadius = 78): void {
  if (fx.shockwaves.length >= MAX_SHOCKWAVES) {
    fx.shockwaves.shift();
  }
  fx.shockwaves.push({
    x,
    y,
    maxRadius,
    life: 0.28,
    maxLife: 0.28,
  });
}

export function spawnFloatingText(
  fx: VisualFX,
  x: number,
  y: number,
  text: string,
  color = '#ffd740',
): void {
  if (fx.texts.length >= MAX_TEXTS) {
    fx.texts.shift();
  }
  fx.texts.push({
    x,
    y,
    vy: -28,
    text,
    color,
    life: 0.7,
    maxLife: 0.7,
  });
}

export function stepVisualFX(fx: VisualFX, dt: number, groundY: number): void {
  fx.recoil = Math.max(0, fx.recoil - dt * 11);
  if (fx.shake > 0.05) {
    fx.shake *= Math.pow(0.015, dt);
    fx.shakeTime += dt * 55;
  } else {
    fx.shake = 0;
  }

  // Update flashes
  let flashWrite = 0;
  for (let i = 0; i < fx.flashes.length; i++) {
    const f = fx.flashes[i];
    f.life -= dt;
    if (f.life > 0) {
      fx.flashes[flashWrite++] = f;
    }
  }
  fx.flashes.length = flashWrite;

  // Update casings
  let casingWrite = 0;
  for (let i = 0; i < fx.casings.length; i++) {
    const c = fx.casings[i];
    c.life -= dt;
    if (c.life <= 0) continue;
    c.vy += 320 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.angle += c.spin * dt;
    if (c.y > groundY) {
      c.y = groundY;
      c.vy = -c.vy * 0.35;
      c.vx *= 0.7;
      c.spin *= 0.5;
    }
    fx.casings[casingWrite++] = c;
  }
  fx.casings.length = casingWrite;

  // Update particles
  let partWrite = 0;
  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    fx.particles[partWrite++] = p;
  }
  fx.particles.length = partWrite;

  // Update shockwaves
  let waveWrite = 0;
  for (let i = 0; i < fx.shockwaves.length; i++) {
    const sw = fx.shockwaves[i];
    sw.life -= dt;
    if (sw.life > 0) {
      fx.shockwaves[waveWrite++] = sw;
    }
  }
  fx.shockwaves.length = waveWrite;

  // Update floating texts
  let textWrite = 0;
  for (let i = 0; i < fx.texts.length; i++) {
    const t = fx.texts[i];
    t.life -= dt;
    if (t.life > 0) {
      t.y += t.vy * dt;
      fx.texts[textWrite++] = t;
    }
  }
  fx.texts.length = textWrite;
}
