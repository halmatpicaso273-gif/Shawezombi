import type { GameState, Zombie } from './types';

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

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.2,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function strokePath(ctx: CanvasRenderingContext2D, pts: number[], width: number, stroke: string): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.stroke();
}

function fillPoly(
  ctx: CanvasRenderingContext2D,
  pts: number[],
  fill: string,
  stroke?: string,
  lineWidth = 1.1,
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  pts: number[],
  width: number,
  fill: string,
  outline = '#090d16',
): void {
  strokePath(ctx, pts, width + 2.2, outline);
  strokePath(ctx, pts, width, fill);
}

/**
 * Renders the Kurdish Special-Forces Soldier matching the reference sprite sheet:
 * - Dark green beret with golden crest badge
 * - Bearded, determined face with thick dark brows
 * - Olive-green tactical shirt with rolled sleeves & Kurdistan Flag shoulder patch
 * - Tan MOLLE plate carrier vest & tan tactical backpack with radio antenna
 * - Olive camo pants with black knee pads, thigh holster & black combat boots
 * - Black tactical gloves dynamically aiming Pistol, Shotgun, or Rifle
 */
export function drawSoldierCharacter(
  ctx: CanvasRenderingContext2D,
  S: GameState,
  soldierX: number,
  soldierY: number,
  ang: number,
  breath: number,
  recoilPush: number,
  reloadTime: number,
): void {
  const b = breath;
  const cx = soldierX;
  const cy = soldierY;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Tan Tactical Backpack behind back + radio antenna
  rect(ctx, cx - 12.8, cy - 9 + b, 1.4, 7.5, '#1e293b');
  circle(ctx, cx - 12.1, cy - 9.4 + b, 1.1, '#475569');
  fillPoly(
    ctx,
    [cx - 14.5, cy - 4 + b, cx - 6.5, cy - 4 + b, cx - 6.5, cy + 9.5 + b, cx - 14.2, cy + 9.5 + b],
    '#7f6b46',
    '#090d16',
    1.2,
  );
  // Backpack top flap & side pocket
  fillPoly(
    ctx,
    [cx - 14.2, cy - 3.5 + b, cx - 7, cy - 3.5 + b, cx - 7, cy + 1.2 + b, cx - 14.2, cy + 1.2 + b],
    '#a38c5e',
  );
  rect(ctx, cx - 13.5, cy + 2.5 + b, 5.5, 5.5, '#927c51');
  rect(ctx, cx - 13.5, cy + 1.8 + b, 6, 1.1, '#433824');

  // 2. Legs (Wide combat stance) — Camo olive pants, black knee pads & black tactical boots
  // Back leg
  drawLimb(ctx, [cx - 3.5, cy + 9, cx - 5.5, cy + 14.5, cx - 6.2, cy + 18.5], 5.6, '#394f28');
  // Front leg
  drawLimb(ctx, [cx + 3.2, cy + 9, cx + 5.2, cy + 14.2, cx + 5.8, cy + 18.5], 5.8, '#4d6a36');
  // Subtle camo blotch & thigh holster
  rect(ctx, cx - 6.8, cy + 9.5, 3.2, 4.5, '#1a1e26');
  // Black knee pads
  ellipse(ctx, cx - 5.2, cy + 14.3, 2.7, 2.3, 0, '#1e2430', '#090d16', 1);
  ellipse(ctx, cx + 5.2, cy + 14.1, 2.9, 2.3, 0, '#272f3d', '#090d16', 1);
  circle(ctx, cx + 5.4, cy + 14.1, 0.9, '#475569');
  // Heavy black tactical combat boots
  fillPoly(
    ctx,
    [cx - 9, cy + 17.4, cx - 3.4, cy + 17.4, cx - 3.2, cy + 20.5, cx - 9.4, cy + 20.5],
    '#141820',
    '#05070b',
    1,
  );
  fillPoly(
    ctx,
    [cx + 3, cy + 17.4, cx + 9.4, cy + 18.2, cx + 9.4, cy + 20.5, cx + 2.8, cy + 20.5],
    '#1b202b',
    '#05070b',
    1,
  );

  // 3. Torso — Olive combat shirt + Tan MOLLE plate carrier vest & ammo pouches
  fillPoly(
    ctx,
    [
      cx - 8,
      cy - 7 + b,
      cx + 7.5,
      cy - 7 + b,
      cx + 8.5,
      cy + 10.5 + b,
      cx - 8,
      cy + 10.5 + b,
    ],
    '#4d6c37',
    '#090d16',
    1.3,
  );
  // Tan tactical vest body
  fillPoly(
    ctx,
    [
      cx - 6.8,
      cy - 6 + b,
      cx + 6.8,
      cy - 6 + b,
      cx + 7.4,
      cy + 9 + b,
      cx - 7,
      cy + 9 + b,
    ],
    '#8f794f',
    '#1c1710',
    1.1,
  );
  // Shoulder straps & upper chest plate highlight
  rect(ctx, cx - 5.2, cy - 6.6 + b, 3.2, 4.2, '#b09664');
  rect(ctx, cx + 2.2, cy - 6.6 + b, 3.2, 4.2, '#b09664');
  // Three tan magazine pouches across front vest + tactical belt
  for (let p = 0; p < 3; p++) {
    const px = cx - 5.2 + p * 4.1;
    rect(ctx, px, cy + 1.8 + b, 3.5, 5.4, '#a68d5d');
    rect(ctx, px, cy + 1.8 + b, 3.5, 1.4, '#c7ad78');
    rect(ctx, px + 3.4, cy + 1.8 + b, 0.7, 5.4, '#2a2216');
  }
  rect(ctx, cx - 7.5, cy + 7.8 + b, 15.2, 2.2, '#27221b');

  // 4. Head, Dark Beard, Expressive Brow & Green Beret with Gold Badge
  // Neck
  rect(ctx, cx - 2.6, cy - 9.5 + b, 5.2, 3.5, '#d1936a');
  // Head oval
  ellipse(ctx, cx + 0.5, cy - 13.5 + b, 6.8, 7.2, 0, '#e6ac82', '#090d16', 1.2);
  // Dark thick beard & moustache along jaw & chin
  fillPoly(
    ctx,
    [
      cx - 5.8,
      cy - 14.5 + b,
      cx - 4,
      cy - 14 + b,
      cx - 2.8,
      cy - 11 + b,
      cx + 1.5,
      cy - 10.6 + b,
      cx + 6.6,
      cy - 11.4 + b,
      cx + 6.9,
      cy - 9.2 + b,
      cx + 4.8,
      cy - 6.8 + b,
      cx + 0.2,
      cy - 6.2 + b,
      cx - 4.4,
      cy - 7.4 + b,
      cx - 6.1,
      cy - 10.8 + b,
    ],
    '#1c130e',
  );
  // Mouth gap & crisp moustache
  rect(ctx, cx + 1.6, cy - 9.6 + b, 3.8, 1.1, '#d99a74');
  rect(ctx, cx + 1.1, cy - 11.1 + b, 5.1, 1.5, '#1c130e');
  // Eye + sharp eyebrow + nose bridge
  circle(ctx, cx + 3.9, cy - 14 + b, 1.15, '#18100c');
  circle(ctx, cx + 4.1, cy - 14.2 + b, 0.45, '#ffffff');
  strokePath(ctx, [cx + 1.4, cy - 15.8 + b, cx + 5.9, cy - 15.1 + b], 1.4, '#18100c');
  strokePath(ctx, [cx + 6.4, cy - 13.8 + b, cx + 7.4, cy - 11.8 + b, cx + 6.1, cy - 11.4 + b], 1, '#9f6342');
  // Ear
  ellipse(ctx, cx - 4.6, cy - 13.2 + b, 1.5, 2.2, 0, '#d89b72', '#6b422b', 0.8);

  // Iconic Tactical Green Beret + Golden Crest
  fillPoly(
    ctx,
    [
      cx - 9.5,
      cy - 17.2 + b,
      cx - 7.8,
      cy - 22.8 + b,
      cx - 1,
      cy - 24.4 + b,
      cx + 6.2,
      cy - 22.8 + b,
      cx + 8.5,
      cy - 18.2 + b,
      cx + 6.8,
      cy - 16.3 + b,
      cx - 7.4,
      cy - 16.3 + b,
    ],
    '#166534',
    '#052e16',
    1.2,
  );
  // Top beret specular fold highlight
  strokePath(ctx, [cx - 5.5, cy - 22 + b, cx + 3.5, cy - 22.3 + b], 1.6, '#22c55e');
  // Dark beret band
  rect(ctx, cx - 7.4, cy - 17.5 + b, 14.3, 1.9, '#0a361a');
  // Golden circular military crest
  circle(ctx, cx + 2.8, cy - 19.9 + b, 1.85, '#eab308');
  circle(ctx, cx + 2.8, cy - 19.9 + b, 1.0, '#fef08a');

  // 5. Right Shoulder Sleeve with Kurdistan Flag Patch + Rolled-Up Sleeve & Forearm
  // Shoulder sleeve base
  fillPoly(
    ctx,
    [cx - 6.8, cy - 5.5 + b, cx - 1, cy - 5.5 + b, cx - 0.5, cy + 2.2 + b, cx - 7.2, cy + 2.2 + b],
    '#55763c',
    '#090d16',
    1.1,
  );
  // Mini Kurdistan Flag Patch on shoulder sleeve (Red / White / Green + Golden Sun)
  rect(ctx, cx - 5.8, cy - 3.9 + b, 4.4, 3.2, '#0f172a');
  rect(ctx, cx - 5.5, cy - 3.6 + b, 3.8, 0.9, '#e52428');
  rect(ctx, cx - 5.5, cy - 2.7 + b, 3.8, 0.9, '#ffffff');
  rect(ctx, cx - 5.5, cy - 1.8 + b, 3.8, 0.9, '#259143');
  circle(ctx, cx - 3.6, cy - 2.25 + b, 0.55, '#fbbf24');

  // 6. Weapon + Black Tactical Gloved Hands + Recoil + Animated Reload
  ctx.save();
  ctx.translate(cx - Math.cos(ang) * recoilPush, cy - 0.5 + b - Math.sin(ang) * recoilPush);
  ctx.rotate(ang);
  const magOffset = S.load > 0 ? Math.sin((S.load / reloadTime) * Math.PI) * 5.5 : 0;

  // Exposed muscular forearm reaching toward grip
  strokePath(ctx, [-4.5, 1.5, 2.5, 3.8], 4.2, '#090d16');
  strokePath(ctx, [-4.5, 1.5, 2.5, 3.8], 2.7, '#e2a67d');

  if (S.weapon === 'pistol') {
    // Detailed tactical pistol
    fillPoly(ctx, [-2, -2.5, 4.5, -2.5, 3.5, 5.5, -2.5, 5.5], '#1e293b', '#05070b', 0.9);
    rect(ctx, -1.5, -3.5, 19.5, 4.8, '#334155');
    rect(ctx, 0, -3.5, 17, 1.8, '#94a3b8');
    rect(ctx, 5, 1 + magOffset, 4, S.load ? 4 : 7.5, '#0f172a');
    // Black gloved hands gripping pistol
    circle(ctx, 1.5, 2.6, 2.6, '#141820');
    circle(ctx, 1.5, 2.6, 1.4, '#334155');
  } else if (S.weapon === 'shotgun') {
    // Pump-action tactical shotgun
    fillPoly(ctx, [-8, -2, 3.5, -2.5, 3.5, 2.2, -7.5, 4], '#6d4c41', '#090d16', 1);
    rect(ctx, 2.5, -3.6, 24.5, 4.2, '#1f2937');
    rect(ctx, 4, -4.4, 21.5, 1.7, '#64748b');
    rect(ctx, 11.5, 0.4 + magOffset * 0.4, 8.2, 3, '#9a5b32');
    // Gloved hands
    circle(ctx, 3.5, 2.2, 2.4, '#141820');
    circle(ctx, 14.8, 2.4, 2.3, '#141820');
  } else {
    // Tactical Assault Rifle (matches reference sheet tactical carbine + curved mag & optic)
    // Buttstock
    fillPoly(ctx, [-9.5, -2.2, -1.5, -2.8, -1.5, 1.8, -9.5, 3.4], '#1e293b', '#05070b', 0.9);
    // Receiver & railed handguard
    rect(ctx, -2, -3.4, 19.5, 4.4, '#1e293b');
    rect(ctx, -1, -3.5, 16, 1.4, '#64748b');
    // Optic sight on top rail
    rect(ctx, 3.5, -6, 6.2, 2.5, '#0f172a');
    circle(ctx, 9.2, -4.8, 0.9, '#38bdf8');
    // Long barrel & front triangle sight
    rect(ctx, 17, -2.6, 10, 2.2, '#334155');
    fillPoly(ctx, [21.5, -2.6, 23.8, -5.6, 24.6, -2.6], '#0f172a');
    // Curved banana magazine
    fillPoly(
      ctx,
      [7.2, 1 + magOffset, 11.4, 1 + magOffset, 13.6, 9.5 + magOffset, 9.2, 9.5 + magOffset],
      '#334155',
      '#090d16',
      0.9,
    );
    // Black tactical gloved hands
    circle(ctx, 2.8, 2.6, 2.4, '#141820');
    circle(ctx, 13.8, 2.1, 2.3, '#141820');
  }
  ctx.restore();

  // 7. Bright Green Soldier HP & Gold Reload Bar
  rect(ctx, cx - 20, cy - 33, 40, 4.8, '#0b101b');
  rect(ctx, cx - 19, cy - 32, (38 * Math.max(0, S.hp)) / 100, 3, S.hp > 35 ? '#22c55e' : '#ef4444');
  if (S.load > 0) {
    rect(ctx, cx - 20, cy - 39.5, 40, 4, '#0b101b');
    rect(ctx, cx - 19, cy - 38.5, 38 * (1 - S.load / reloadTime), 2.5, '#fbbf24');
  }

  ctx.restore();
}

/**
 * Renders all 6 distinct Zombie variants matching the reference poster:
 * - 'n' : زۆمبی ئاسایی (Tattered white shirt, bloody torn jeans, brown boots)
 * - 'j' : زۆمبی بازدەر (Spiky dark hair, tattered red shirt, torn blue jeans, red/white sneakers)
 * - 'f' : زۆمبی باڵدار (Large purple bat wings, hunched muscular body, claws, glowing red eyes)
 * - 's' : زۆمبی بەرگریکار (Steel military helmet, shoulder armor, tactical vest, biohazard steel riot shield)
 * - 't' : زۆمبی ئاگر هاوێژ (Blazing skull flames, burnt red shirt, shredded jeans, fiery hand blast)
 * - 'B' : پۆۆس / بۆس (Hulking brute, spiked iron collar/shoulders, chest chains, iron wrist cuffs)
 */
export function drawZombieCharacter(
  ctx: CanvasRenderingContext2D,
  S: GameState,
  z: Zombie,
  groundY: number,
): void {
  const rate = z.k === 'B' ? 4 : z.k === 'j' ? 5.5 : 7;
  const phase = S.t * rate + z.o;
  const walk = Math.sin(phase) * 5;
  const bob = Math.abs(Math.cos(phase)) * (z.k === 'f' ? 0 : 1.7);
  const lean = z.k === 'f' ? -0.16 : z.k === 'j' ? -0.09 : Math.sin(phase * 0.5) * 0.04;
  const a = z.x;
  const y = z.y;

  const skinMap: Record<Zombie['k'], string> = {
    n: '#97b075',
    f: '#8da78e',
    j: '#a2b76e',
    t: '#845242',
    s: '#869e6d',
    B: '#8ca868',
  };
  const sk = skinMap[z.k];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(a, y);
  ctx.scale(z.s, z.s);
  if (z.k === 'j') {
    const airHeight = Math.max(0, groundY - y);
    const stretch = 1 + Math.min(0.12, airHeight / 750);
    ctx.scale(1 / Math.sqrt(stretch), stretch);
  }
  ctx.rotate(lean);
  ctx.translate(-a, -y);

  // Subtle ambient menace/fire aura
  if (z.k === 't') {
    const pulse = 0.85 + Math.sin(S.t * 14 + z.o) * 0.15;
    circle(ctx, a - 12, y - 44, 23 * pulse, 'rgba(255, 110, 20, 0.2)');
    circle(ctx, a - 26, y - 34, 15 * pulse, 'rgba(255, 185, 60, 0.24)');
  } else if (z.k === 'B') {
    const bp = 0.9 + Math.sin(S.t * 5 + z.o) * 0.1;
    circle(ctx, a - 4, y - 30, 32 * bp, 'rgba(180, 40, 60, 0.16)');
  }

  // Winged Zombie ('f') — Large articulated purple bat wings behind body
  if (z.k === 'f') {
    const flap = Math.sin(S.t * 14 + z.o) * 16;
    const flap2 = Math.cos(S.t * 14 + z.o) * 5;
    // Outer wide membrane
    fillPoly(
      ctx,
      [
        a - 2,
        y - 31,
        a + 18,
        y - 47 - flap * 0.55,
        a + 40,
        y - 57 - flap,
        a + 33,
        y - 38 - flap * 0.5,
        a + 44,
        y - 31 - flap * 0.45 + flap2,
        a + 26,
        y - 25 - flap * 0.2,
        a + 24,
        y - 16,
        a + 10,
        y - 22,
        a - 1,
        y - 21,
      ],
      '#8b35b8',
      '#2e074a',
      1.3,
    );
    // Inner purple gradient fold & dark wing bones + top wing claw
    fillPoly(
      ctx,
      [a + 2, y - 30, a + 19, y - 43 - flap * 0.45, a + 36, y - 51 - flap * 0.85, a + 22, y - 28],
      '#a855f7',
    );
    strokePath(ctx, [a - 2, y - 31, a + 18, y - 47 - flap * 0.55, a + 40, y - 57 - flap], 2.4, '#3b0764');
    strokePath(ctx, [a + 18, y - 46 - flap * 0.52, a + 34, y - 37 - flap * 0.45], 1.5, '#3b0764');
    strokePath(ctx, [a + 18, y - 46 - flap * 0.52, a + 26, y - 24], 1.4, '#3b0764');
    fillPoly(ctx, [a + 17, y - 47 - flap * 0.55, a + 20, y - 53 - flap * 0.55, a + 21, y - 46 - flap * 0.55], '#e5e7eb');
  }

  // Articulated Legs & Footwear per variant
  const jumpAir = z.k === 'j' ? Math.min(1, Math.max(0, groundY - y) / 40) : 0;
  const legLift1 = Math.max(0, Math.sin(phase)) * 3 + jumpAir * 5;
  const legLift2 = Math.max(0, -Math.sin(phase)) * 3 + jumpAir * 2;
  const legW = z.k === 'B' ? 7.5 : z.k === 'f' ? 4.2 : 5.4;
  const legColor =
    z.k === 'n'
      ? '#1e3a5f'
      : z.k === 'j'
        ? '#254b7c'
        : z.k === 'f'
          ? '#1e324a'
          : z.k === 's'
            ? '#2d333d'
            : z.k === 't'
              ? '#27272a'
              : '#323036';

  drawLimb(ctx, [a + 1, y - 18 - bob, a + walk * 0.55 + 1, y - 9 - legLift1, a + walk - 1, y - 2 - legLift1 * 0.5], legW, legColor);
  drawLimb(ctx, [a + 4, y - 18 - bob, a - walk * 0.55 + 6, y - 8 - legLift2, a - walk + 4, y - 2 - legLift2 * 0.5], legW, legColor);

  // Torn knee wound detail on jeans ('n', 'j', 't', 'B')
  if (z.k === 'n' || z.k === 'j' || z.k === 't' || z.k === 'B') {
    circle(ctx, a + walk * 0.55, y - 9 - legLift1, z.k === 'B' ? 2.5 : 1.7, '#b91c1c');
  }

  // Variant-accurate footwear
  if (z.k === 'j') {
    // Red & white sneakers
    ellipse(ctx, a + walk - 2, y - 1.5 - legLift1 * 0.5, 4.5, 2.5, 0, '#dc2626', '#090d16', 1);
    rect(ctx, a + walk - 5.5, y - 1 - legLift1 * 0.5, 6.5, 1.5, '#f8fafc');
    ellipse(ctx, a - walk + 3, y - 1.5 - legLift2 * 0.5, 4.5, 2.5, 0, '#b91c1c', '#090d16', 1);
    rect(ctx, a - walk - 0.5, y - 1 - legLift2 * 0.5, 6.5, 1.5, '#e2e8f0');
  } else if (z.k !== 'f') {
    const bootCol = z.k === 'n' ? '#5c3c24' : '#1b1d24';
    ellipse(ctx, a + walk - 2, y - 1.5 - legLift1 * 0.5, z.k === 'B' ? 5.8 : 4.2, 2.4, 0, bootCol, '#090d16', 1);
    ellipse(ctx, a - walk + 3, y - 1.5 - legLift2 * 0.5, z.k === 'B' ? 5.8 : 4.2, 2.4, 0, bootCol, '#090d16', 1);
  }

  // Torso & Clothing per variant
  if (z.k === 'B') {
    // Hulking shirtless muscular torso
    fillPoly(
      ctx,
      [
        a - 16,
        y - 39 - bob,
        a + 12,
        y - 40 - bob,
        a + 15,
        y - 16 - bob,
        a + 6,
        y - 13 - bob,
        a - 11,
        y - 14 - bob,
      ],
      sk,
      '#090d16',
      1.3,
    );
    // Muscular chest definition + bloodied wounds
    strokePath(ctx, [a - 11, y - 27 - bob, a - 1, y - 26 - bob, a + 6, y - 29 - bob], 1.5, '#596e3f');
    circle(ctx, a + 4, y - 23 - bob, 3, '#991b1b');
    circle(ctx, a - 9, y - 31 - bob, 2.4, '#991b1b');
    // Spiked iron shoulder collar & diagonal chest chains
    fillPoly(
      ctx,
      [a - 15, y - 37 - bob, a + 11, y - 38 - bob, a + 13, y - 32 - bob, a - 14, y - 32 - bob],
      '#374151',
      '#090d16',
      1.2,
    );
    // Sharp metal spikes
    fillPoly(ctx, [a - 13, y - 37 - bob, a - 16, y - 46 - bob, a - 9, y - 37 - bob], '#cbd5e1', '#090d16', 0.9);
    fillPoly(ctx, [a + 3, y - 38 - bob, a + 7, y - 47 - bob, a + 9, y - 37 - bob], '#cbd5e1', '#090d16', 0.9);
    fillPoly(ctx, [a + 10, y - 36 - bob, a + 17, y - 43 - bob, a + 12, y - 33 - bob], '#94a3b8', '#090d16', 0.9);
    // Diagonal chain across chest
    strokePath(ctx, [a - 11, y - 33 - bob, a + 10, y - 19 - bob], 3, '#1f2937');
    strokePath(ctx, [a - 11, y - 33 - bob, a + 10, y - 19 - bob], 1.4, '#9ca3af');
    // Belt
    rect(ctx, a - 11, y - 17 - bob, 24, 3.5, '#1f1c18');
    rect(ctx, a - 4, y - 17.5 - bob, 4, 4.5, '#94a3b8');
  } else if (z.k === 's') {
    // Defender ('s') — Olive tactical jacket + khaki MOLLE chest vest + steel pauldrons
    fillPoly(
      ctx,
      [a - 12, y - 36 - bob, a + 8, y - 38 - bob, a + 11, y - 16 - bob, a - 9, y - 16 - bob],
      '#4f6234',
      '#090d16',
      1.2,
    );
    // Khaki MOLLE chest rig
    fillPoly(
      ctx,
      [a - 10, y - 33 - bob, a + 5, y - 34 - bob, a + 6, y - 20 - bob, a - 9, y - 20 - bob],
      '#84764c',
      '#1e1a10',
      1,
    );
    rect(ctx, a - 7, y - 25 - bob, 11, 1.5, '#3b3421');
    // Heavy steel shoulder pauldron
    ellipse(ctx, a + 5, y - 34 - bob, 6.2, 5.2, -0.2, '#475569', '#090d16', 1.2);
    circle(ctx, a + 5, y - 35 - bob, 1.1, '#cbd5e1');
  } else if (z.k === 'f') {
    // Winged ('f') — Lean shirtless pale torso with exposed ribs
    fillPoly(
      ctx,
      [a - 10, y - 34 - bob, a + 6, y - 36 - bob, a + 8, y - 17 - bob, a - 7, y - 17 - bob],
      sk,
      '#090d16',
      1.2,
    );
    for (let i = 0; i < 3; i++) {
      strokePath(ctx, [a - 5, y - 30 + i * 3.8 - bob, a + 2, y - 31 + i * 3.8 - bob], 1.4, '#475569');
    }
  } else {
    // Shirted zombies: 'n' (Tattered white shirt), 'j' (Tattered red shirt), 't' (Burnt dark-red shirt)
    const shirtFill = z.k === 'n' ? '#e5e7eb' : z.k === 'j' ? '#dc2626' : '#8f1d1d';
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
      shirtFill,
      '#090d16',
      1.2,
    );
    if (z.k === 'n') {
      // Blood splatters & collar tear on white shirt
      circle(ctx, a - 4, y - 27 - bob, 2.3, '#991b1b');
      circle(ctx, a + 3, y - 22 - bob, 1.8, '#991b1b');
      strokePath(ctx, [a - 3, y - 35 - bob, a - 2, y - 24 - bob], 1.2, '#9ca3af');
    } else if (z.k === 'j') {
      strokePath(ctx, [a - 6, y - 29 - bob, a + 2, y - 24 - bob], 1.4, '#7f1d1d');
    } else {
      // Glowing ember veins on fire-thrower torso
      strokePath(ctx, [a - 5, y - 30 - bob, a, y - 24 - bob], 1.3, '#ff7b00');
    }
  }

  // Outstretched Arms & Claws / Boss Iron Cuffs
  for (const k of [0, 6]) {
    const hx = a - 24 + k / 2;
    const hy = y - 30 + k + walk / 3 - bob;
    const armW = z.k === 'B' ? 6.5 : 3.8;
    const armFill = z.k === 's' ? '#475569' : sk;
    drawLimb(ctx, [a - 5, y - 33 + k / 2 - bob, a - 15, y - 26 + k - bob, hx, hy], armW, armFill);

    if (z.k === 'B') {
      // Heavy iron wrist bracer
      rect(ctx, hx - 1, hy - 3.5, 5.5, 6.5, '#374151');
      circle(ctx, hx + 1.5, hy, 1.1, '#cbd5e1');
    }

    if (z.k !== 's') {
      for (let i = -1; i < 2; i++) {
        strokePath(ctx, [hx, hy, hx - 5.5, hy + i * 2.8 + 1.5], 1.2, z.k === 't' ? '#ff9800' : '#e5e0c8');
      }
    }
  }

  // Head & Skull
  const headX = a - 9;
  const headY = y - 43 - bob;
  ellipse(ctx, headX, headY, z.k === 'B' ? 11 : 9.8, z.k === 'B' ? 11.2 : 10.2, 0, sk, '#090d16', 1.2);
  if (z.k === 'f') {
    // Pointed bat ears
    fillPoly(ctx, [headX + 5, headY - 4, headX + 12, headY - 12, headX + 9, headY + 1], sk, '#090d16', 1);
  }
  if (z.k !== 's' && z.k !== 't') {
    circle(ctx, headX + 4.5, headY - 4.5, 2.6, '#8b1a1a');
  }

  // Spiky messy dark hair on Jumping Zombie ('j')
  if (z.k === 'j') {
    fillPoly(
      ctx,
      [
        headX - 8,
        headY - 7,
        headX - 9,
        headY - 15,
        headX - 4,
        headY - 11,
        headX - 2,
        headY - 18,
        headX + 2,
        headY - 12,
        headX + 7,
        headY - 17,
        headX + 7,
        headY - 9,
        headX + 11,
        headY - 12,
        headX + 8,
        headY - 4,
      ],
      '#1c1411',
      '#090d16',
      1,
    );
  }

  // Steel military helmet on Defender Zombie ('s')
  if (z.k === 's') {
    fillPoly(
      ctx,
      [
        headX - 11.5,
        headY - 3,
        headX - 10,
        headY - 11.5,
        headX,
        headY - 13.5,
        headX + 9.5,
        headY - 10.5,
        headX + 11,
        headY - 2,
      ],
      '#334155',
      '#090d16',
      1.2,
    );
    strokePath(ctx, [headX - 7, headY - 9.5, headX + 4, headY - 10.5], 1.6, '#94a3b8');
  }

  // Blazing fire crown & fiery outstretched fireball on Fire-Thrower ('t')
  if (z.k === 't') {
    const flicker = Math.sin(S.t * 18 + z.o) * 2.5;
    fillPoly(
      ctx,
      [
        headX - 9,
        headY - 6,
        headX - 6,
        headY - 21 - flicker,
        headX - 1,
        headY - 12,
        headX + 4,
        headY - 24 + flicker * 0.6,
        headX + 8,
        headY - 7,
      ],
      '#ff6a00',
    );
    fillPoly(
      ctx,
      [
        headX - 6,
        headY - 7,
        headX - 3,
        headY - 16 - flicker * 0.5,
        headX + 1,
        headY - 10,
        headX + 4,
        headY - 17,
        headX + 6,
        headY - 7,
      ],
      '#fde047',
    );
    const orbScale = z.cd < 0.6 ? 1.25 : 1;
    circle(ctx, a - 26, y - 34 - bob, 6.5 * orbScale, '#ff5a00');
    circle(ctx, a - 26, y - 34 - bob, 3.2 * orbScale, '#fef08a');
  }

  // Glowing Fiery Red-Orange Eyes (signature look across all 6 variants in poster)
  circle(ctx, headX - 4.8, headY - 2.6, 3.8, 'rgba(255, 35, 10, 0.36)');
  circle(ctx, headX - 4.8, headY - 2.6, 2.8, '#140505');
  circle(ctx, headX + 2.2, headY - 3.3, 2.4, '#140505');
  circle(ctx, headX - 4.8, headY - 2.6, 1.9, '#ff2a00');
  circle(ctx, headX + 2.2, headY - 3.3, 1.5, '#ff2a00');
  circle(ctx, headX - 5.1, headY - 2.9, 0.75, '#fef08a');
  circle(ctx, headX + 1.9, headY - 3.6, 0.65, '#fef08a');

  // Snarling Jaw & Sharp Fangs
  fillPoly(
    ctx,
    [headX - 7.5, headY + 1.5, headX + 3, headY + 1.5, headX + 2, headY + 8, headX - 7, headY + 8],
    '#3b070c',
    '#090d16',
    0.9,
  );
  for (let i = 0; i < 4; i++) {
    fillPoly(
      ctx,
      [headX - 7 + i * 2.6, headY + 1.5, headX - 5.8 + i * 2.6, headY + 1.5, headX - 6.4 + i * 2.6, headY + 4.3],
      '#f5f0d5',
    );
    fillPoly(
      ctx,
      [headX - 6.3 + i * 2.6, headY + 8, headX - 5.1 + i * 2.6, headY + 8, headX - 5.7 + i * 2.6, headY + 5.6],
      '#f5f0d5',
    );
  }

  // Defender ('s') Massive Dark Steel Riot Shield with Yellow Biohazard Symbol
  if (z.sh > 0) {
    const sx = a - 36;
    const sy = y - 54 - bob;
    const sw = 13.5;
    const sh = 48;
    // Chamfered steel shield plate
    fillPoly(
      ctx,
      [sx + 2, sy, sx + sw - 2, sy, sx + sw, sy + 4, sx + sw, sy + sh - 4, sx + sw - 2, sy + sh, sx + 2, sy + sh, sx, sy + sh - 4, sx, sy + 4],
      '#3f4856',
      '#090d16',
      1.3,
    );
    // Beveled metallic rim highlight
    rect(ctx, sx + 1, sy + 4, 2.6, sh - 8, '#94a3b8');
    rect(ctx, sx + sw - 2.6, sy + 4, 2, sh - 8, '#1e293b');
    // Corner rivets
    circle(ctx, sx + 3, sy + 5, 0.9, '#cbd5e1');
    circle(ctx, sx + sw - 3, sy + 5, 0.9, '#cbd5e1');
    circle(ctx, sx + 3, sy + sh - 5, 0.9, '#cbd5e1');
    circle(ctx, sx + sw - 3, sy + sh - 5, 0.9, '#cbd5e1');
    // Yellow Biohazard emblem painted on shield center
    const bx = sx + sw * 0.52;
    const by = sy + sh * 0.48;
    circle(ctx, bx, by - 3.6, 2.5, '#f59e0b');
    circle(ctx, bx - 3.1, by + 2.2, 2.5, '#f59e0b');
    circle(ctx, bx + 3.1, by + 2.2, 2.5, '#f59e0b');
    circle(ctx, bx, by - 3.6, 1.1, '#3f4856');
    circle(ctx, bx - 3.1, by + 2.2, 1.1, '#3f4856');
    circle(ctx, bx + 3.1, by + 2.2, 1.1, '#3f4856');
    circle(ctx, bx, by + 0.3, 1.4, '#fbbf24');
    // Impact battle cracks when shield damaged
    if (z.sh < 3) strokePath(ctx, [sx, sy + 12, sx + 6, sy + 20, sx + 3, sy + 29], 1.4, '#0f172a');
    if (z.sh < 2) strokePath(ctx, [sx + sw, sy + 30, sx + 5, sy + 37, sx + 9, sy + 44], 1.5, '#0f172a');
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
