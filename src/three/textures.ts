import * as THREE from 'three';

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Metallic gold gradient used for foil lines & carved lettering. */
function goldStroke(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#B9822E');
  g.addColorStop(0.22, '#F6DA96');
  g.addColorStop(0.5, '#FFF2CE');
  g.addColorStop(0.74, '#E7B75E');
  g.addColorStop(1, '#A9741F');
  return g;
}

/** A small auspicious cloud (祥云) motif. */
function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
  lineWidth = 2,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth / s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, 6);
  ctx.bezierCurveTo(-30, 6, -30, -6, -20, -6);
  ctx.bezierCurveTo(-18, -18, -2, -20, 2, -9);
  ctx.bezierCurveTo(10, -18, 24, -12, 22, -2);
  ctx.bezierCurveTo(34, -2, 34, 8, 22, 8);
  ctx.lineTo(-22, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-11, -1, 4.2, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, -2, 4.6, Math.PI, Math.PI * 2.5);
  ctx.stroke();
  ctx.restore();
}

/** A stylised plum blossom with five petals. */
function drawBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: string,
  heart: string,
  rot = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.52, r * 0.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Kongming translucent rice-paper sky lantern texture
// ---------------------------------------------------------------------------

export function createLanternTexture(
  emblemChar = '福',
  tintHex = '#f5e2ba',
): THREE.CanvasTexture {
  const canvas = createCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  if (ctx) drawLanternCanvas(ctx, emblemChar, tintHex);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawLanternCanvas(
  ctx: CanvasRenderingContext2D,
  emblemChar = '福',
  tintHex = '#f5e2ba',
): void {
  const W = 512;
  const H = 256;
  const rng = makeRng(111 + emblemChar.charCodeAt(0) * 17);

  // Translucent hand-dyed Kongming rice paper with warm bottom-up flame glow
  const tintCol = new THREE.Color(tintHex);
  const topCol = tintCol.clone().multiplyScalar(0.82);
  const midCol = tintCol.clone().lerp(new THREE.Color('#fff5e0'), 0.14);
  const lowerGlowCol = tintCol.clone().lerp(new THREE.Color('#ffe09a'), 0.56);
  const mouthGlowCol = tintCol.clone().lerp(new THREE.Color('#fff4c8'), 0.78);

  const body = ctx.createLinearGradient(0, 0, 0, H);
  body.addColorStop(0.0, `#${topCol.getHexString()}`);
  body.addColorStop(0.28, `#${tintCol.getHexString()}`);
  body.addColorStop(0.56, `#${midCol.getHexString()}`);
  body.addColorStop(0.80, `#${lowerGlowCol.getHexString()}`);
  body.addColorStop(0.95, `#${mouthGlowCol.getHexString()}`);
  body.addColorStop(1.0, `#${lowerGlowCol.getHexString()}`);
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, W, H);

  // Soft radial flame bloom rising from the open bottom hoop on front & back panels
  for (const cx of [128, 384]) {
    const flameBloom = ctx.createRadialGradient(cx, H * 0.94, 10, cx, H * 0.82, 165);
    flameBloom.addColorStop(0, 'rgba(255, 246, 200, 0.55)');
    flameBloom.addColorStop(0.42, 'rgba(255, 198, 108, 0.24)');
    flameBloom.addColorStop(1, 'rgba(255, 165, 80, 0)');
    ctx.fillStyle = flameBloom;
    ctx.fillRect(0, 0, W, H);
  }

  // Organic handmade rice-paper fiber grain
  for (let i = 0; i < 650; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 3 + rng() * 14;
    const ang = rng() * Math.PI;
    ctx.strokeStyle =
      i % 3 === 0
        ? `rgba(255, 248, 232, ${0.04 + rng() * 0.06})`
        : `rgba(120, 74, 42, ${0.025 + rng() * 0.045})`;
    ctx.lineWidth = 0.7 + rng() * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 4 subtle vertical paper-gore panel overlap seams (positioned between front/back faces)
  const seams = [64, 192, 320, 448];
  for (const sx of seams) {
    const seamGrad = ctx.createLinearGradient(sx - 6, 0, sx + 6, 0);
    seamGrad.addColorStop(0, 'rgba(92, 46, 24, 0)');
    seamGrad.addColorStop(0.45, 'rgba(92, 46, 24, 0.14)');
    seamGrad.addColorStop(0.55, 'rgba(255, 244, 218, 0.12)');
    seamGrad.addColorStop(1, 'rgba(92, 46, 24, 0)');
    ctx.fillStyle = seamGrad;
    ctx.fillRect(sx - 6, 0, 12, H);
  }

  // Very fine glued edge along the open bamboo bottom hoop
  const botRim = ctx.createLinearGradient(0, H, 0, H - 10);
  botRim.addColorStop(0, 'rgba(86, 48, 22, 0.52)');
  botRim.addColorStop(1, 'rgba(86, 48, 22, 0)');
  ctx.fillStyle = botRim;
  ctx.fillRect(0, H - 10, W, 10);

  // Expressive dark sepia-ink Chinese brush calligraphy painted directly on the rice paper
  for (const cx of [128, 384]) {
    ctx.save();
    ctx.translate(cx, H * 0.49);
    // Compensate horizontal UV stretch so brush proportions feel tall & calligraphic
    ctx.scale(0.76, 1.0);
    const ch = cx === 128 ? emblemChar : emblemChar;
    ctx.font = '106px "Ma Shan Zheng", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle porous-paper ink bleed halo
    ctx.fillStyle = 'rgba(78, 34, 14, 0.18)';
    ctx.fillText(ch, 0, 2);
    ctx.fillText(ch, 1.5, 1);

    // Rich dark walnut-sepia sumi ink
    ctx.fillStyle = '#33170a';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
}

export async function refreshLanternTextureFont(
  tex: THREE.CanvasTexture,
  emblemChar = '福',
  tintHex = '#f5e2ba',
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.load('106px "Ma Shan Zheng"', `${emblemChar}福`);
  } catch {
    return;
  }
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawLanternCanvas(ctx, emblemChar, tintHex);
  tex.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Radial glow, sparks, soft dots
// ---------------------------------------------------------------------------

export function createRadialGlowTexture(
  innerHex = '#FFE3A3',
  midHex = '#FF9C47',
  size = 256,
): THREE.CanvasTexture {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.16, midHex);
    grad.addColorStop(0.36, 'rgba(255, 150, 70, 0.42)');
    grad.addColorStop(0.62, 'rgba(255, 120, 60, 0.14)');
    grad.addColorStop(1, 'rgba(255, 100, 50, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSparkTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = S / 2;
    // Soft halo core
    const core = ctx.createRadialGradient(c, c, 0, c, c, c);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.14, 'rgba(255,255,255,0.95)');
    core.addColorStop(0.34, 'rgba(255,240,210,0.38)');
    core.addColorStop(0.62, 'rgba(255,220,170,0.1)');
    core.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, S, S);

    // Four-point glitter flare
    ctx.globalCompositeOperation = 'lighter';
    const flare = (len: number, wid: number) => {
      const g = ctx.createLinearGradient(c - len, 0, c + len, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.42, 'rgba(255,248,230,0.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,1)');
      g.addColorStop(0.58, 'rgba(255,248,230,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(c, c, len, wid, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    flare(c * 0.96, 2.6);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-c, -c);
    flare(c * 0.96, 2.6);
    ctx.restore();
    // Diagonal shorter rays
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(Math.PI / 4);
    ctx.translate(-c, -c);
    flare(c * 0.5, 1.6);
    ctx.restore();
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate((Math.PI * 3) / 4);
    ctx.translate(-c, -c);
    flare(c * 0.5, 1.6);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft round particle used for fireflies, embers, snow-like motes. */
export function createSoftDotTexture(): THREE.CanvasTexture {
  const S = 64;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,250,235,0.85)');
    g.addColorStop(0.55, 'rgba(255,225,170,0.28)');
    g.addColorStop(1, 'rgba(255,210,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Envelope
// ---------------------------------------------------------------------------

export function createEnvelopeTexture(name: string): THREE.CanvasTexture {
  const canvas = createCanvas(768, 1080);
  const ctx = canvas.getContext('2d');
  if (ctx) drawEnvelopeCanvas(ctx, name);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawEnvelopeCanvas(ctx: CanvasRenderingContext2D, name: string): void {
  const W = 768;
  const H = 1080;
  const rng = makeRng(4242);

  // Handmade wine-red stationery with quiet pigment variation and visible fibre.
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#7b4244');
  bg.addColorStop(0.32, '#69363b');
  bg.addColorStop(0.68, '#5c3036');
  bg.addColorStop(1, '#47262c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Warm lamp light spill from the upper left
  const spill = ctx.createRadialGradient(W * 0.24, H * 0.18, 10, W * 0.24, H * 0.18, W * 0.85);
  spill.addColorStop(0, 'rgba(242, 178, 133, 0.18)');
  spill.addColorStop(0.5, 'rgba(255, 166, 126, 0.05)');
  spill.addColorStop(1, 'rgba(255, 70, 50, 0)');
  ctx.fillStyle = spill;
  ctx.fillRect(0, 0, W, H);

  // Woven silk brocade: tiny repeating diamond & cloud diaper
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = '#f0d8bb';
  ctx.lineWidth = 1.1;
  for (let y = -24; y < H + 24; y += 46) {
    for (let x = -24; x < W + 24; x += 46) {
      const ox = x + ((Math.floor(y / 46) % 2) * 23);
      ctx.beginPath();
      ctx.moveTo(ox, y - 12);
      ctx.lineTo(ox + 12, y);
      ctx.lineTo(ox, y + 12);
      ctx.lineTo(ox - 12, y);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox, y, 2.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Paper fiber grain
  for (let i = 0; i < 2600; i += 1) {
    ctx.fillStyle = rng() < 0.5 ? `rgba(255, 220, 180, ${0.015 + rng() * 0.035})` : `rgba(40, 0, 10, ${0.02 + rng() * 0.05})`;
    ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 2, 1 + rng() * 6);
  }

  // Upper panel hidden under the flap: a gold 福 roundel with radiating rays
  ctx.save();
  ctx.translate(W / 2, 250);
  ctx.strokeStyle = 'rgba(248, 210, 138, 0.32)';
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 108, Math.sin(a) * 108);
    ctx.lineTo(Math.cos(a) * (i % 2 === 0 ? 148 : 126), Math.sin(a) * (i % 2 === 0 ? 148 : 126));
    ctx.stroke();
  }
  ctx.strokeStyle = goldStroke(ctx, -100, -100, 100, 100);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(248, 210, 138, 0.7)';
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '128px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40, 0, 8, 0.5)';
  ctx.fillText('福', 3, 12);
  ctx.fillStyle = goldStroke(ctx, -60, -60, 60, 60);
  ctx.fillText('福', 0, 8);
  ctx.restore();

  // Plum sprigs in the lower corners
  const sprig = (flip: number) => {
    ctx.save();
    ctx.translate(flip > 0 ? 56 : W - 56, H - 48);
    ctx.scale(flip, 1);
    ctx.strokeStyle = 'rgba(228, 192, 148, 0.48)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(34, -30, 58, -74, 118, -96);
    ctx.stroke();
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(46, -40);
    ctx.bezierCurveTo(60, -16, 88, -8, 112, -14);
    ctx.stroke();
    const blossoms: Array<[number, number, number, string]> = [
      [28, -26, 17, 'rgba(255, 190, 198, 0.85)'],
      [76, -66, 21, 'rgba(255, 214, 164, 0.85)'],
      [116, -94, 16, 'rgba(255, 190, 198, 0.82)'],
      [88, -14, 13, 'rgba(255, 220, 190, 0.72)'],
    ];
    for (const [bx, by, br, pc] of blossoms) drawBlossom(ctx, bx, by, br, pc, '#B3122B', rng() * 3);
    ctx.restore();
  };
  sprig(1);
  sprig(-1);

  // Outer gold foil frame with double rule
  ctx.strokeStyle = goldStroke(ctx, 0, 0, W, H);
  ctx.lineWidth = 6;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(232, 205, 165, 0.58)';
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // Corner fretwork (回纹) in each corner
  const drawCorner = (cx: number, cy: number, sx: number, sy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = goldStroke(ctx, 0, 0, 96, 96);
    ctx.lineWidth = 4;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.lineTo(0, 0);
    ctx.lineTo(96, 0);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(232, 205, 165, 0.62)';
    ctx.beginPath();
    ctx.moveTo(18, 76);
    ctx.lineTo(18, 18);
    ctx.lineTo(76, 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(36, 58);
    ctx.lineTo(36, 36);
    ctx.lineTo(58, 36);
    ctx.stroke();
    ctx.restore();
  };
  drawCorner(54, 54, 1, 1);
  drawCorner(W - 54, 54, -1, 1);
  drawCorner(54, H - 54, 1, -1);
  drawCorner(W - 54, H - 54, -1, -1);

  // Divider lines with diamond finials
  const divider = (y: number, half: number) => {
    ctx.strokeStyle = goldStroke(ctx, W / 2 - half, 0, W / 2 + half, 0);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - half, y);
    ctx.lineTo(W / 2 - 16, y);
    ctx.moveTo(W / 2 + 16, y);
    ctx.lineTo(W / 2 + half, y);
    ctx.stroke();
  ctx.fillStyle = '#d7bc8d';
    ctx.beginPath();
    ctx.moveTo(W / 2, y - 8);
    ctx.lineTo(W / 2 + 8, y);
    ctx.lineTo(W / 2, y + 8);
    ctx.lineTo(W / 2 - 8, y);
    ctx.closePath();
    ctx.fill();
  };
  divider(716, 214);
  divider(884, 174);

  // Recipient name in embossed gold-foil serif
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 94px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(38, 15, 18, 0.45)';
  ctx.fillText(name, W / 2 + 2, 804 + 4);
  const nameGrad = ctx.createLinearGradient(0, 754, 0, 852);
  nameGrad.addColorStop(0, '#f4e7d0');
  nameGrad.addColorStop(0.42, '#ddc69e');
  nameGrad.addColorStop(0.72, '#c7a977');
  nameGrad.addColorStop(1, '#e8d6b5');
  ctx.fillStyle = nameGrad;
  ctx.fillText(name, W / 2, 804);

  // 亲启 in brush gold, flanked by tiny cloud scrolls
  ctx.font = '52px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillStyle = 'rgba(38, 15, 18, 0.38)';
  ctx.fillText('亲启', W / 2 + 1.5, 952 + 2);
  ctx.fillStyle = goldStroke(ctx, W / 2 - 60, 920, W / 2 + 60, 980);
  ctx.fillText('亲启', W / 2, 952);
  drawCloud(ctx, W / 2 - 98, 950, 0.6, 'rgba(248, 210, 138, 0.6)', 2.2);
  ctx.save();
  ctx.translate(W / 2 + 98, 950);
  ctx.scale(-1, 1);
  drawCloud(ctx, 0, 0, 0.6, 'rgba(248, 210, 138, 0.6)', 2.2);
  ctx.restore();

  // Soft inner vignette for printed-card depth
  const vg = ctx.createLinearGradient(0, H - 260, 0, H);
  vg.addColorStop(0, 'rgba(30, 0, 8, 0)');
  vg.addColorStop(1, 'rgba(30, 13, 15, 0.24)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, H - 260, W, 260);
}

export async function refreshEnvelopeTextureFont(
  tex: THREE.CanvasTexture,
  name: string,
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('600 94px "Cormorant Garamond"', name),
      document.fonts.load('52px "Ma Shan Zheng"', '亲启福'),
    ]);
  } catch {
    return;
  }
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawEnvelopeCanvas(ctx, name);
  tex.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Cake plaque
// ---------------------------------------------------------------------------

export function createCakePlaqueTexture(name: string): THREE.CanvasTexture {
  const canvas = createCanvas(768, 288);
  const ctx = canvas.getContext('2d');
  if (ctx) drawPlaqueCanvas(ctx, name);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawPlaqueCanvas(ctx: CanvasRenderingContext2D, name: string): void {
  const W = 768;
  const H = 288;
  const rng = makeRng(77);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#B0142C');
  bg.addColorStop(0.5, '#8C0E24');
  bg.addColorStop(1, '#66091A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Lacquer sheen streaks
  for (let i = 0; i < 60; i += 1) {
    ctx.fillStyle = `rgba(255, 190, 150, ${0.015 + rng() * 0.03})`;
    ctx.fillRect(0, rng() * H, W, 1 + rng() * 2);
  }

  // Gold double border & corner studs
  ctx.strokeStyle = goldStroke(ctx, 0, 0, W, H);
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(250, 220, 156, 0.86)';
  ctx.strokeRect(38, 38, W - 76, H - 76);

  // Beaded inner border
  ctx.fillStyle = '#F3CE84';
  for (let x = 62; x <= W - 62; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 54, 2.2, 0, Math.PI * 2);
    ctx.arc(x, H - 54, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 76; y <= H - 76; y += 22) {
    ctx.beginPath();
    ctx.arc(54, y, 2.2, 0, Math.PI * 2);
    ctx.arc(W - 54, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [cx, cy] of [
    [54, 54],
    [W - 54, 54],
    [54, H - 54],
    [W - 54, H - 54],
  ]) {
    ctx.fillStyle = '#F6DB9A';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name in raised gold lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 112px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(30, 0, 8, 0.6)';
  ctx.fillText(name, W / 2 + 2, H / 2 + 6);
  const tg = ctx.createLinearGradient(0, H / 2 - 54, 0, H / 2 + 54);
  tg.addColorStop(0, '#FFF8E6');
  tg.addColorStop(0.45, '#F6DB9E');
  tg.addColorStop(1, '#E0B062');
  ctx.fillStyle = tg;
  ctx.fillText(name, W / 2, H / 2 + 2);

  // Small flourishes left and right of the name
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(W / 2 + dir * 270, H / 2);
    ctx.scale(dir, 1);
    ctx.strokeStyle = 'rgba(246, 214, 148, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.bezierCurveTo(-32, -18, -8, -16, 0, 0);
    ctx.bezierCurveTo(8, 16, 32, 18, 54, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-14, -12, 5, 0.4, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();
  }
}

export async function refreshCakePlaqueFont(
  tex: THREE.CanvasTexture,
  name: string,
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.load('600 112px "Cormorant Garamond"', name);
  } catch {
    return;
  }
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawPlaqueCanvas(ctx, name);
  tex.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Porcelain bowl (blue-and-white underglaze with gold rim)
// ---------------------------------------------------------------------------

export function createPorcelainTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(919);

    // Glossy obsidian-black imperial lacquer glaze (matching image_544057.jpg)
    const body = ctx.createLinearGradient(0, 0, 0, H);
    body.addColorStop(0.0, '#101218');
    body.addColorStop(0.22, '#171920');
    body.addColorStop(0.65, '#121319');
    body.addColorStop(1.0, '#0a0b0f');
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, W, H);

    // Subtle lacquer specular glaze sheen
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = `rgba(255, 224, 168, ${0.006 + rng() * 0.012})`;
      ctx.fillRect(0, rng() * H, W, 1 + rng() * 2);
    }

    // Upper rim gold + crimson band with crisp Greek-key / huiwen (回纹) fretwork
    ctx.fillStyle = '#d4a652';
    ctx.fillRect(0, 12, W, 8);
    ctx.fillStyle = '#7e141c';
    ctx.fillRect(0, 22, W, 44);
    ctx.fillStyle = '#d4a652';
    ctx.fillRect(0, 68, W, 6);

    // Geometric gold huiwen key-fret pattern inside the crimson upper band
    ctx.strokeStyle = '#ebc46e';
    ctx.lineWidth = 3.2;
    const step = 32;
    for (let x = 0; x < W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 3, 59);
      ctx.lineTo(x + 3, 29);
      ctx.lineTo(x + step - 4, 29);
      ctx.lineTo(x + step - 4, 53);
      ctx.lineTo(x + 11, 53);
      ctx.lineTo(x + 11, 38);
      ctx.lineTo(x + step - 11, 38);
      ctx.lineTo(x + step - 11, 46);
      ctx.lineTo(x + 17, 46);
      ctx.stroke();
    }

    // Lower foot gold & crimson trim band
    ctx.fillStyle = '#7e141c';
    ctx.fillRect(0, H - 54, W, 24);
    ctx.fillStyle = '#d4a652';
    ctx.fillRect(0, H - 56, W, 5);
    ctx.fillRect(0, H - 30, W, 5);

    // 4 ornate crimson-and-gold imperial lotus medallions (front, back, left, right) with golden scrollwork
    for (let m = 0; m < 4; m += 1) {
      const cx = (m + 0.5) * (W / 4);
      const cy = H * 0.52;
      ctx.save();
      ctx.translate(cx, cy);

      // Sweeping golden floral-cloud tendrils flanking each medallion
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.strokeStyle = '#d9ae5a';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(64, -18);
        ctx.bezierCurveTo(92, -52, 118, -32, 108, -4);
        ctx.bezierCurveTo(100, 18, 76, 14, 84, -8);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(64, 20);
        ctx.bezierCurveTo(96, 56, 122, 30, 112, 6);
        ctx.stroke();

        ctx.fillStyle = 'rgba(154, 26, 36, 0.72)';
        ctx.beginPath();
        ctx.ellipse(98, -28, 12, 6, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(96, 30, 11, 5.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Scalloped crimson-and-gold longevity medallion
      ctx.fillStyle = '#7c121b';
      ctx.strokeStyle = '#e5be6c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let p = 0; p < 16; p += 1) {
        const a = (p / 16) * Math.PI * 2;
        const r = p % 2 === 0 ? 64 : 52;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.86;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner gold ring & stylized longevity character (寿)
      ctx.strokeStyle = 'rgba(244, 212, 134, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 35, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f2cc7c';
      ctx.font = '48px "Ma Shan Zheng", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('寿', 0, 3);
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createBrothTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(2828);
    const base = ctx.createRadialGradient(S * 0.45, S * 0.42, 18, S * 0.5, S * 0.5, S * 0.7);
    base.addColorStop(0, '#b67537');
    base.addColorStop(0.48, '#965323');
    base.addColorStop(1, '#60341b');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);

    // Broad, uneven oil blooms stay soft so the broth does not look metallic.
    for (let i = 0; i < 95; i += 1) {
      const x = rng() * S;
      const y = rng() * S;
      const r = 7 + rng() * 29;
      const oil = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, 1, x, y, r);
      oil.addColorStop(0, `rgba(241,174,78,${0.08 + rng() * 0.1})`);
      oil.addColorStop(0.45, `rgba(207,91,27,${0.08 + rng() * 0.08})`);
      oil.addColorStop(1, 'rgba(80,35,17,0)');
      ctx.fillStyle = oil;
      ctx.beginPath();
      ctx.ellipse(x, y, r * (0.8 + rng() * 0.65), r * (0.42 + rng() * 0.42), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 1200; i += 1) {
      const alpha = 0.025 + rng() * 0.065;
      ctx.fillStyle = rng() < 0.58
        ? `rgba(255,211,131,${alpha})`
        : `rgba(45,21,12,${alpha})`;
      const x = rng() * S;
      const y = rng() * S;
      ctx.beginPath();
      ctx.ellipse(x, y, 0.8 + rng() * 3.5, 0.7 + rng() * 2.1, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // A soft edge darkening keeps the toppings visually seated in the liquid.
    const rim = ctx.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.62);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(0.76, 'rgba(20,10,5,0.08)');
    rim.addColorStop(1, 'rgba(20,10,5,0.3)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, S, S);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
