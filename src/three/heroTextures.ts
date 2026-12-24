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

function goldGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#A9741F');
  g.addColorStop(0.25, '#F2CE84');
  g.addColorStop(0.5, '#FFF1CC');
  g.addColorStop(0.78, '#E3B158');
  g.addColorStop(1, '#9C6A1C');
  return g;
}

function drawCloudMotif(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
  lw = 3,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw / s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, 8);
  ctx.bezierCurveTo(-36, 8, -36, -8, -23, -8);
  ctx.bezierCurveTo(-20, -23, 0, -25, 4, -11);
  ctx.bezierCurveTo(14, -22, 30, -14, 27, -2);
  ctx.bezierCurveTo(40, -2, 40, 10, 26, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-12, -1, 5, 0, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(13, -3, 5.6, Math.PI, Math.PI * 2.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, 14);
  ctx.bezierCurveTo(-10, 20, 12, 20, 26, 14);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Fortune cylinder wrap: honey bamboo + crimson lacquer bands with gold work
// ---------------------------------------------------------------------------

export function createFortuneTubeTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 768;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) drawFortuneTube(ctx, W, H);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawFortuneTube(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const rng = makeRng(606);

  // Warm golden-honey vertical-staved bamboo body
  const body = ctx.createLinearGradient(0, 0, 0, H);
  body.addColorStop(0, '#8A5A28');
  body.addColorStop(0.18, '#B88142');
  body.addColorStop(0.5, '#CFA05D');
  body.addColorStop(0.82, '#B0793B');
  body.addColorStop(1, '#7D4F22');
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, W, H);

  // 24 handcrafted vertical bamboo staves with subtle tonal variation & dark stave seams
  const staves = 24;
  const sw = W / staves;
  for (let s = 0; s < staves; s += 1) {
    const sx = s * sw;
    const tone = (rng() - 0.5) * 18;
    const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    sg.addColorStop(0, 'rgba(64, 32, 10, 0.34)');
    sg.addColorStop(0.12, `rgba(255, 226, 174, ${0.12 + (tone > 0 ? 0.06 : 0)})`);
    sg.addColorStop(0.5, `rgba(${180 + tone}, ${126 + tone * 0.7}, ${66 + tone * 0.4}, 0.12)`);
    sg.addColorStop(0.88, 'rgba(72, 38, 12, 0.14)');
    sg.addColorStop(1, 'rgba(42, 20, 6, 0.45)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, sw, H);
  }

  // Fine vertical wood grain fibres
  for (let i = 0; i < 320; i += 1) {
    const x = rng() * W;
    ctx.fillStyle =
      rng() < 0.5
        ? `rgba(255, 230, 180, ${0.03 + rng() * 0.07})`
        : `rgba(68, 34, 10, ${0.04 + rng() * 0.09})`;
    ctx.fillRect(x, 0, 1 + rng() * 2, H);
  }

  // Two crisp horizontal carved binding grooves on the bamboo barrel
  for (const gy of [H * 0.31, H * 0.69]) {
    ctx.fillStyle = 'rgba(46, 22, 8, 0.72)';
    ctx.fillRect(0, gy - 4, W, 8);
    ctx.fillStyle = 'rgba(248, 212, 148, 0.36)';
    ctx.fillRect(0, gy + 4, W, 3);
  }

  // Rich crimson-vermilion lacquer top & bottom bands with raised gold clouds & gold studs
  const band = (y0: number, y1: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#620a12');
    g.addColorStop(0.25, '#9d141c');
    g.addColorStop(0.55, '#b21922');
    g.addColorStop(0.85, '#861018');
    g.addColorStop(1, '#58080e');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, y1 - y0);

    // Double gold trim lines framing the red lacquer band
    ctx.fillStyle = goldGrad(ctx, 0, y0, 0, y1);
    ctx.fillRect(0, y0, W, 7);
    ctx.fillRect(0, y1 - 7, W, 7);

    // Alternating ornate gold auspicious clouds & embossed brass studs
    const mid = (y0 + y1) * 0.5;
    for (let x = 64; x < W; x += 128) {
      drawCloudMotif(ctx, x, mid + 1, 0.78, '#f0c978', 3.4);
      ctx.fillStyle = '#e8ba62';
      ctx.beginPath();
      ctx.arc(x + 64, mid, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#683c10';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };
  band(0, 146);
  band(H - 146, H);

  // Subtle oval dark shadow where the 3D oval bronze medallion sits on front (u = 0.5)
  for (const cx of [W * 0.5, 0, W]) {
    ctx.save();
    ctx.translate(cx, H * 0.5);
    ctx.scale(1.24, 0.94);
    // Outer antique bronze-gold beaded rim
    ctx.fillStyle = '#4e3518';
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = goldGrad(ctx, -96, -96, 96, 96);
    ctx.lineWidth = 10;
    ctx.stroke();

    // Recessed antique dark bronze interior
    const innerG = ctx.createRadialGradient(-16, -18, 10, 0, 0, 86);
    innerG.addColorStop(0, '#785a2e');
    innerG.addColorStop(0.55, '#543c1c');
    innerG.addColorStop(1, '#36240e');
    ctx.fillStyle = innerG;
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.fill();

    // Fine inner gold bead ring
    ctx.fillStyle = '#f2cc7c';
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 76, Math.sin(a) * 76, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embossed gold calligraphic 签
    ctx.font = '106px "Ma Shan Zheng", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(26, 14, 4, 0.72)';
    ctx.fillText('签', 3, 9);
    ctx.fillStyle = goldGrad(ctx, -48, -48, 48, 48);
    ctx.fillText('签', 0, 5);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Fortune sticks
// ---------------------------------------------------------------------------

export function createFortuneStickTexture(seed = 1): THREE.CanvasTexture {
  const W = 96;
  const H = 512;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) drawFortuneStick(ctx, W, H, seed);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawFortuneStick(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  seed: number,
): void {
  const rng = makeRng(seed * 97 + 13);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#D9BE8C');
  g.addColorStop(0.32, '#F7E7C2');
  g.addColorStop(0.62, '#EFD8A9');
  g.addColorStop(1, '#C8A773');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i += 1) {
    ctx.fillStyle = `rgba(120, 84, 38, ${0.04 + rng() * 0.08})`;
    ctx.fillRect(rng() * W, 0, 1 + rng() * 2, H);
  }
  // Crimson lacquered tip
  const tip = ctx.createLinearGradient(0, 0, 0, 118);
  tip.addColorStop(0, '#8A0E20');
  tip.addColorStop(0.5, '#C41A30');
  tip.addColorStop(1, '#961026');
  ctx.fillStyle = tip;
  ctx.fillRect(0, 0, W, 108);
  ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
  ctx.fillRect(0, 108, W, 9);
  ctx.fillRect(0, 18, W, 4);

  // Ink inscription
  ctx.fillStyle = 'rgba(110, 28, 22, 0.82)';
  ctx.font = '48px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = seed % 2 === 0 ? ['吉', '祥'] : ['如', '意'];
  chars.forEach((ch, i) => ctx.fillText(ch, W / 2, 196 + i * 78));
  ctx.fillStyle = 'rgba(150, 40, 30, 0.55)';
  ctx.fillRect(W / 2 - 3, 320, 6, 6);
  ctx.fillRect(W / 2 - 3, 338, 6, 6);
}

export function createHeroStickTexture(): THREE.CanvasTexture {
  const W = 160;
  const H = 768;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) drawHeroStick(ctx, W, H);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawHeroStick(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#D8BC88');
  g.addColorStop(0.3, '#FDF2D6');
  g.addColorStop(0.6, '#F4E0B4');
  g.addColorStop(1, '#C9A671');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // fine grain
  for (let i = 0; i < 30; i += 1) {
    ctx.fillStyle = `rgba(120, 84, 38, ${0.03 + (i % 5) * 0.014})`;
    ctx.fillRect((i * 37) % W, 0, 1.5, H);
  }
  // Gilded side rails
  ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
  ctx.fillRect(0, 0, 7, H);
  ctx.fillRect(W - 7, 0, 7, H);

  // Crimson head with gold cap lines
  const tip = ctx.createLinearGradient(0, 0, 0, 190);
  tip.addColorStop(0, '#7C0A1B');
  tip.addColorStop(0.42, '#C81A31');
  tip.addColorStop(1, '#8C0E22');
  ctx.fillStyle = tip;
  ctx.fillRect(7, 0, W - 14, 170);
  ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
  ctx.fillRect(7, 170, W - 14, 14);
  ctx.fillRect(7, 26, W - 14, 5);
  // Gold 签 on the crimson head
  ctx.font = '86px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40, 0, 8, 0.45)';
  ctx.fillText('签', W / 2 + 2, 102);
  ctx.fillStyle = goldGrad(ctx, 20, 40, W - 20, 160);
  ctx.fillText('签', W / 2, 98);

  // Vertical inscription 上上签 in vermilion ink
  ctx.fillStyle = 'rgba(150, 16, 34, 0.92)';
  ctx.font = '104px "Ma Shan Zheng", "Noto Serif SC", serif';
  ['上', '上', '签'].forEach((ch, i) => {
    ctx.fillText(ch, W / 2, 292 + i * 142);
  });

  // Small gold ornament dots
  ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
  for (const y of [418, 678] as const) {
    ctx.beginPath();
    ctx.arc(W / 2, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bottom band
  ctx.fillStyle = '#9A1026';
  ctx.fillRect(7, H - 46, W - 14, 46);
  ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
  ctx.fillRect(7, H - 56, W - 14, 8);
}

/** Redraws fortune textures once the calligraphic subset has loaded. */
export async function refreshFortuneFonts(
  tubeTex: THREE.CanvasTexture,
  stickTextures: Array<{ tex: THREE.CanvasTexture; seed: number }>,
  heroTex: THREE.CanvasTexture,
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.load('104px "Ma Shan Zheng"', '签上吉祥如意');
  } catch {
    return;
  }
  const tubeCanvas = tubeTex.image as HTMLCanvasElement;
  const tubeCtx = tubeCanvas.getContext('2d');
  if (tubeCtx) {
    drawFortuneTube(tubeCtx, tubeCanvas.width, tubeCanvas.height);
    tubeTex.needsUpdate = true;
  }
  const heroCanvas = heroTex.image as HTMLCanvasElement;
  const heroCtx = heroCanvas.getContext('2d');
  if (heroCtx) {
    drawHeroStick(heroCtx, heroCanvas.width, heroCanvas.height);
    heroTex.needsUpdate = true;
  }
  for (const { tex, seed } of stickTextures) {
    const canvas = tex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    drawFortuneStick(ctx, canvas.width, canvas.height, seed);
    tex.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Envelope flap brocade
// ---------------------------------------------------------------------------

export function createFlapTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(5151);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#754146');
    g.addColorStop(0.45, '#63363c');
    g.addColorStop(1, '#4d2a31');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Top light catch
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, 'rgba(255, 218, 184, 0.14)');
    sheen.addColorStop(0.5, 'rgba(255, 210, 180, 0.025)');
    sheen.addColorStop(1, 'rgba(35, 18, 20, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    // Brocade diaper
    ctx.strokeStyle = 'rgba(244, 222, 191, 0.055)';
    ctx.lineWidth = 1.6;
    for (let y = -20; y < H + 20; y += 40) {
      for (let x = -20; x < W + 20; x += 40) {
        const ox = x + ((Math.floor(y / 40) % 2) * 20);
        ctx.beginPath();
        ctx.moveTo(ox, y - 10);
        ctx.lineTo(ox + 10, y);
        ctx.lineTo(ox, y + 10);
        ctx.lineTo(ox - 10, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    // Quiet champagne edge on the paper flap.
    const edge = (inset: number, lw: number, alpha: number) => {
      ctx.strokeStyle = goldGrad(ctx, 0, 0, W, H);
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(inset, 0);
      ctx.lineTo(W / 2, H - inset * 0.9);
      ctx.lineTo(W - inset, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    edge(10, 5, 0.62);
    edge(26, 1.8, 0.46);
    // Cloud ornament near the hinge
    drawCloudMotif(ctx, W / 2 - 34, 34, 0.62, 'rgba(232, 205, 165, 0.38)', 2);
    drawCloudMotif(ctx, W / 2 + 34, 34, 0.62, 'rgba(232, 205, 165, 0.38)', 2);
    // Fine fiber
    for (let i = 0; i < 700; i += 1) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255, 220, 180, 0.04)' : 'rgba(30, 0, 8, 0.06)';
      ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 2, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** A richly illustrated antique xuan-paper handscroll for the opening greeting. */
export function createScrollPaperTexture(name: string): THREE.CanvasTexture {
  const W = 1024;
  const H = 1280;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) drawScrollPaper(ctx, W, H, name);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawCornerBlossomBranch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  sx: number,
  sy: number,
): void {
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale(sx, sy);

  // Graceful sepia-umber cherry branch & twigs
  ctx.strokeStyle = 'rgba(92, 58, 42, 0.85)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-12, 16);
  ctx.bezierCurveTo(68, 42, 142, 86, 232, 124);
  ctx.stroke();

  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.bezierCurveTo(64, 118, 92, 178, 126, 258);
  ctx.stroke();

  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(118, 74);
  ctx.bezierCurveTo(166, 46, 212, 34, 266, 42);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(74, 142);
  ctx.bezierCurveTo(118, 168, 152, 182, 186, 198);
  ctx.stroke();

  const drawFlower = (fx: number, fy: number, r: number, rot: number) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      const pg = ctx.createRadialGradient(0, -r * 0.4, 2, 0, -r * 0.55, r * 0.9);
      pg.addColorStop(0, '#f59ab2');
      pg.addColorStop(0.55, '#ffd4e0');
      pg.addColorStop(1, '#fff3f6');
      ctx.fillStyle = pg;
      ctx.strokeStyle = 'rgba(176, 84, 106, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.44, -r * 0.34, -r * 0.46, -r * 0.92, -r * 0.08, -r);
      ctx.lineTo(0, -r * 0.82);
      ctx.lineTo(r * 0.08, -r);
      ctx.bezierCurveTo(r * 0.46, -r * 0.92, r * 0.44, -r * 0.34, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#c84b68';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c868';
    for (let s = 0; s < 6; s += 1) {
      const sa = (s / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * r * 0.28, Math.sin(sa) * r * 0.28, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const blooms: Array<[number, number, number, number]> = [
    [52, 42, 26, 0.3],
    [104, 68, 30, 1.1],
    [164, 96, 25, 0.7],
    [224, 122, 22, 1.8],
    [186, 46, 24, 0.2],
    [248, 42, 19, 1.4],
    [68, 118, 28, 0.9],
    [98, 182, 24, 2.1],
    [122, 244, 20, 0.5],
    [156, 178, 22, 1.3],
    [34, 92, 20, 0.4],
  ];
  for (const [fx, fy, fr, rot] of blooms) drawFlower(fx, fy, fr, rot);

  // Small pink buds
  ctx.fillStyle = '#e888a2';
  for (const [bx, by] of [[274, 46], [244, 134], [136, 268], [198, 204]]) {
    ctx.beginPath();
    ctx.ellipse(bx, by, 7, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScrollPaper(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  name: string,
): void {
  const rng = makeRng(8732);

  // Warm luminous ivory-cream antique xuan rice paper (matching image_54435d.jpg)
  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, '#efe3c6');
  paper.addColorStop(0.18, '#f8f0dc');
  paper.addColorStop(0.5, '#fbf5e6');
  paper.addColorStop(0.84, '#f5ead0');
  paper.addColorStop(1, '#e8d6b2');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // Delicate organic rice-paper fibers & soft antique warmth
  for (let i = 0; i < 3600; i += 1) {
    const light = rng() > 0.48;
    ctx.fillStyle = light
      ? `rgba(255,254,244,${0.016 + rng() * 0.036})`
      : `rgba(116,84,48,${0.012 + rng() * 0.028})`;
    ctx.fillRect(rng() * W, rng() * H, 0.8 + rng() * 2.2, 1 + rng() * 12);
  }

  // Soft gold-ink auspicious clouds (祥云) drifting gently along left & right inner edges
  const cloudColor = 'rgba(188, 152, 92, 0.46)';
  drawCloudMotif(ctx, 138, H * 0.47, 1.32, cloudColor, 2.5);
  drawCloudMotif(ctx, 148, H * 0.65, 1.18, cloudColor, 2.3);
  drawCloudMotif(ctx, 178, H * 0.78, 1.05, cloudColor, 2.1);
  drawCloudMotif(ctx, W - 132, H * 0.38, 1.25, cloudColor, 2.4);
  drawCloudMotif(ctx, W - 142, H * 0.62, 1.3, cloudColor, 2.5);

  // Hand-painted cherry blossom branches draping gracefully into ALL 4 corners
  drawCornerBlossomBranch(ctx, 64, 12, 1.05, 1.05);
  drawCornerBlossomBranch(ctx, W - 64, 12, -1.05, 1.05);
  drawCornerBlossomBranch(ctx, 64, H - 18, 0.85, -0.78);
  drawCornerBlossomBranch(ctx, W - 64, H - 18, -0.85, -0.78);

  // Ornate woven gold silk brocade side borders (绫边) on left & right edges
  const bw = 58;
  for (const bx of [0, W - bw]) {
    const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bg.addColorStop(0, '#c2a467');
    bg.addColorStop(0.5, '#e2ca90');
    bg.addColorStop(1, '#b89858');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, 0, bw, H);

    // Subtle woven diamond brocade pattern
    ctx.strokeStyle = 'rgba(128, 94, 42, 0.28)';
    ctx.lineWidth = 1.4;
    for (let y = -bw; y < H + bw; y += 22) {
      ctx.beginPath();
      ctx.moveTo(bx, y);
      ctx.lineTo(bx + bw, y + bw);
      ctx.moveTo(bx + bw, y);
      ctx.lineTo(bx, y + bw);
      ctx.stroke();
    }
  }
  // Fine double gold-bronze inner trim lines separating silk brocade from rice paper
  ctx.strokeStyle = '#a88444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bw, 0);
  ctx.lineTo(bw, H);
  ctx.moveTo(W - bw, 0);
  ctx.lineTo(W - bw, H);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(182, 144, 78, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bw + 9, 0);
  ctx.lineTo(bw + 9, H);
  ctx.moveTo(W - bw - 9, 0);
  ctx.lineTo(W - bw - 9, H);
  ctx.stroke();

  // Top & bottom subtle roller shadows
  const topSh = ctx.createLinearGradient(0, 0, 0, 56);
  topSh.addColorStop(0, 'rgba(64, 38, 16, 0.34)');
  topSh.addColorStop(1, 'rgba(64, 38, 16, 0)');
  ctx.fillStyle = topSh;
  ctx.fillRect(0, 0, W, 56);

  const botSh = ctx.createLinearGradient(0, H - 56, 0, H);
  botSh.addColorStop(0, 'rgba(64, 38, 16, 0)');
  botSh.addColorStop(1, 'rgba(64, 38, 16, 0.34)');
  ctx.fillStyle = botSh;
  ctx.fillRect(0, H - 56, W, 56);

  // Main brushed metallic-gold calligraphy: 生日快乐 (matching image_54435d.jpg)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '156px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillStyle = 'rgba(104, 68, 22, 0.26)';
  ctx.fillText('生日快乐', W * 0.5 + 3, H * 0.42 + 5);
  const titleG = ctx.createLinearGradient(W * 0.25, H * 0.36, W * 0.75, H * 0.48);
  titleG.addColorStop(0, '#966d26');
  titleG.addColorStop(0.35, '#c4963c');
  titleG.addColorStop(0.55, '#dfb65c');
  titleG.addColorStop(0.8, '#b38330');
  titleG.addColorStop(1, '#8c611e');
  ctx.fillStyle = titleG;
  ctx.fillText('生日快乐', W * 0.5, H * 0.42);

  // Refined italic crimson-burgundy English greeting: Happy Birthday, Feng Meng
  ctx.fillStyle = '#841822';
  ctx.font = 'italic 600 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Happy Birthday, ${name}`, W * 0.5, H * 0.545);

  // Authentic carved vermilion square seal stamp (寿) centered below
  const sx = W * 0.5 - 38;
  const sy = H * 0.655;
  ctx.fillStyle = '#a81c22';
  ctx.fillRect(sx, sy, 76, 76);
  ctx.strokeStyle = 'rgba(252, 240, 214, 0.88)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(sx + 7, sy + 7, 62, 62);
  ctx.fillStyle = '#fbf3e2';
  ctx.font = '46px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText('寿', W * 0.5, sy + 40);
}

let cachedScrollBgImg: HTMLImageElement | null = null;

function loadScrollBgImage(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedScrollBgImg && cachedScrollBgImg.complete && cachedScrollBgImg.naturalWidth > 0) {
    return Promise.resolve(cachedScrollBgImg);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedScrollBgImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = '/art/scroll-bg.jpg';
  });
}

function drawScrollWithArtBg(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  name: string,
  bgImg: HTMLImageElement | null,
): void {
  if (!bgImg) {
    drawScrollPaper(ctx, W, H, name);
    return;
  }
  ctx.save();
  // Draw our custom Gongbi cherry-blossom & gold-brocade antique scroll artwork edge-to-edge
  ctx.drawImage(bgImg, 0, 0, W, H);

  // Subtle top & bottom roller shadows for authentic 3D hanging scroll depth
  const topSh = ctx.createLinearGradient(0, 0, 0, 52);
  topSh.addColorStop(0, 'rgba(54, 32, 14, 0.34)');
  topSh.addColorStop(1, 'rgba(54, 32, 14, 0)');
  ctx.fillStyle = topSh;
  ctx.fillRect(0, 0, W, 52);

  const botSh = ctx.createLinearGradient(0, H - 52, 0, H);
  botSh.addColorStop(0, 'rgba(54, 32, 14, 0)');
  botSh.addColorStop(1, 'rgba(54, 32, 14, 0.34)');
  ctx.fillStyle = botSh;
  ctx.fillRect(0, H - 52, W, 52);

  // Main brushed metallic-gold calligraphy: 生日快乐
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '156px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillStyle = 'rgba(104, 68, 22, 0.28)';
  ctx.fillText('生日快乐', W * 0.5 + 3, H * 0.42 + 5);
  const titleG = ctx.createLinearGradient(W * 0.25, H * 0.36, W * 0.75, H * 0.48);
  titleG.addColorStop(0, '#966d26');
  titleG.addColorStop(0.35, '#c4963c');
  titleG.addColorStop(0.55, '#dfb65c');
  titleG.addColorStop(0.8, '#b38330');
  titleG.addColorStop(1, '#8c611e');
  ctx.fillStyle = titleG;
  ctx.fillText('生日快乐', W * 0.5, H * 0.42);

  // Refined italic crimson-burgundy English greeting
  ctx.fillStyle = '#841822';
  ctx.font = 'italic 600 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Happy Birthday, ${name}`, W * 0.5, H * 0.545);

  // Authentic carved vermilion square seal stamp (寿)
  const sx = W * 0.5 - 38;
  const sy = H * 0.655;
  ctx.fillStyle = '#a81c22';
  ctx.fillRect(sx, sy, 76, 76);
  ctx.strokeStyle = 'rgba(252, 240, 214, 0.88)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(sx + 7, sy + 7, 62, 62);
  ctx.fillStyle = '#fbf3e2';
  ctx.font = '46px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText('寿', W * 0.5, sy + 40);
  ctx.restore();
}

export async function refreshScrollPaperFont(
  tex: THREE.CanvasTexture,
  name: string,
): Promise<void> {
  const bgImg = await loadScrollBgImage();
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('148px "Ma Shan Zheng"', '生日快乐寿'),
        document.fonts.load('italic 600 56px "Cormorant Garamond"', `Happy Birthday, ${name}`),
      ]);
    } catch {
      // continue with available fonts
    }
  }
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawScrollWithArtBg(ctx, canvas.width, canvas.height, name, bgImg);
  tex.needsUpdate = true;
}

/**
 * Ornate imperial Chinese woven brocade texture for the exterior of the closed scroll:
 * warm silk-cream damask, repeating carved golden auspicious clouds (祥云),
 * key-fret (回纹) end borders, and subtle plum-blossom medallions.
 */
export function createClosedScrollBrocadeTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(6129);
    // Warm antique ivory-silk brocade base
    const base = ctx.createLinearGradient(0, 0, W, 0);
    base.addColorStop(0, '#c8b08a');
    base.addColorStop(0.14, '#e5d4b2');
    base.addColorStop(0.5, '#ede0c2');
    base.addColorStop(0.86, '#e5d4b2');
    base.addColorStop(1, '#c8b08a');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Fine diagonal woven silk damask grain
    ctx.strokeStyle = 'rgba(138, 102, 54, 0.09)';
    ctx.lineWidth = 1;
    for (let x = -H; x < W + H; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + H, H);
      ctx.stroke();
    }

    // Ornate carved burgundy-and-gold end brocade bands (left & right scroll edges)
    for (const bx of [0, W - 96]) {
      ctx.fillStyle = '#7c2432';
      ctx.fillRect(bx, 0, 96, H);
      ctx.fillStyle = goldGrad(ctx, bx, 0, bx + 96, 0);
      ctx.fillRect(bx === 0 ? 86 : bx, 0, 10, H);
      ctx.fillRect(bx === 0 ? 12 : bx + 78, 0, 5, H);

      // Key-fret (回纹) gold border pattern along the crimson silk cuffs
      ctx.strokeStyle = 'rgba(242, 206, 134, 0.72)';
      ctx.lineWidth = 2.6;
      const fx = bx === 0 ? 28 : bx + 22;
      for (let y = 12; y < H - 12; y += 44) {
        ctx.strokeRect(fx, y, 42, 34);
        ctx.strokeRect(fx + 9, y + 8, 24, 18);
      }
    }

    // Repeating carved golden auspicious clouds (祥云) & delicate sakura medallions across the rolled silk
    for (let row = 0; row < 4; row += 1) {
      const y = 66 + row * 124;
      for (let col = 0; col < 5; col += 1) {
        const x = 165 + col * 172 + (row % 2) * 82;
        if (x > W - 130) continue;
        drawCloudMotif(ctx, x, y, 0.92, 'rgba(176, 130, 62, 0.44)', 2.4);
        // Tiny delicate blossom medallion between clouds
        ctx.save();
        ctx.translate(x + 84, y + 48);
        ctx.fillStyle = 'rgba(196, 112, 128, 0.34)';
        for (let pt = 0; pt < 5; pt += 1) {
          const a = (pt / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(218, 174, 88, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Subtle paper aging speckles
    for (let i = 0; i < 260; i += 1) {
      ctx.fillStyle = `rgba(118, 84, 42, ${0.03 + rng() * 0.05})`;
      ctx.fillRect(rng() * W, rng() * H, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Cake tiers: crimson lacquer band & ivory fondant
// ---------------------------------------------------------------------------

export function createCrimsonBandTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(303);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4c3035');
    g.addColorStop(0.2, '#704149');
    g.addColorStop(0.55, '#684047');
    g.addColorStop(0.85, '#57353c');
    g.addColorStop(1, '#432a30');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Silk-lacquer vertical swirls
    for (let i = 0; i < 80; i += 1) {
      ctx.fillStyle = `rgba(242, 220, 199, ${0.012 + rng() * 0.025})`;
      ctx.fillRect(rng() * W, 0, 2 + rng() * 8, H);
    }
    // Gold trim lines
    ctx.fillStyle = goldGrad(ctx, 0, 0, W, 0);
    ctx.fillRect(0, 16, W, 9);
    ctx.fillRect(0, H - 25, W, 9);
    ctx.fillStyle = 'rgba(235, 211, 175, 0.34)';
    ctx.fillRect(0, 36, W, 3);
    ctx.fillRect(0, H - 46, W, 3);
    // Repeating gold cloud scrolls + blossoms
    for (let i = 0; i < 5; i += 1) {
      const cx = 102 + i * 205;
      drawCloudMotif(ctx, cx, H * 0.5 + 4, 1.08, 'rgba(235, 211, 175, 0.45)', 2.2);
      ctx.fillStyle = '#d9c197';
      ctx.beginPath();
      ctx.arc(cx + 102, H * 0.5, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createIvoryTierTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(404);
    // Soft blush-pink to creamy-ivory ombre buttercream frosting (matching image_54401f.jpg)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, '#fff9f4');
    g.addColorStop(0.36, '#fcebe7');
    g.addColorStop(0.68, '#f6cdd7');
    g.addColorStop(1.0, '#eba7ba');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Organic horizontal spatula buttercream wave swirls
    for (let w = 0; w < 14; w += 1) {
      const yBase = 18 + (w / 14) * (H - 36);
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      for (let x = 0; x <= W; x += 32) {
        const dy = Math.sin((x / W) * Math.PI * 4 + w * 1.3) * 9 + Math.cos((x / W) * Math.PI * 2 - w) * 5;
        ctx.lineTo(x, yBase + dy);
      }
      ctx.strokeStyle = w % 2 === 0 ? 'rgba(255, 255, 255, 0.36)' : 'rgba(222, 148, 168, 0.24)';
      ctx.lineWidth = 6 + rng() * 6;
      ctx.stroke();
    }

    // Subtle fine buttercream velvet grain
    for (let i = 0; i < 650; i += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(186, 114, 134, 0.04)';
      ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 3, 1 + rng() * 4);
    }

    // Scattered shimmering edible gold-leaf flakes (matching image_54401f.jpg)
    for (let k = 0; k < 28; k += 1) {
      const gx = rng() * W;
      const gy = 36 + rng() * (H - 72);
      const gs = 4 + rng() * 8;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(rng() * Math.PI * 2);
      const gg = ctx.createLinearGradient(-gs, -gs, gs, gs);
      gg.addColorStop(0, '#c8922c');
      gg.addColorStop(0.5, '#ffe89c');
      gg.addColorStop(1, '#b88220');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(-gs, -gs * 0.4);
      ctx.lineTo(gs * 0.6, -gs * 0.7);
      ctx.lineTo(gs, gs * 0.5);
      ctx.lineTo(-gs * 0.3, gs * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Soft rose petals pressed gently into the buttercream
    for (let p = 0; p < 16; p += 1) {
      ctx.save();
      ctx.translate(rng() * W, 38 + rng() * (H - 76));
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle = p % 2 === 0 ? 'rgba(244, 168, 190, 0.65)' : 'rgba(255, 224, 234, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8 + rng() * 5, 4.5 + rng() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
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

/** Ornate vintage ivory-cream porcelain charger plate with gold filigree scrolled border (image_54401f.jpg) */
export function createCakePlateTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = S * 0.5;
    const cy = S * 0.5;
    // Soft ivory porcelain base
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.5);
    bg.addColorStop(0, '#fcf6ec');
    bg.addColorStop(0.72, '#f5ebd9');
    bg.addColorStop(0.88, '#ebe0cb');
    bg.addColorStop(1, '#d4b572');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Concentric fine gold trim rings
    for (const [rad, lw, col] of [
      [S * 0.485, 8, '#c89b44'],
      [S * 0.462, 2.5, '#e8c778'],
      [S * 0.39, 3, '#b88b38'],
      [S * 0.376, 1.5, '#d8b262'],
    ] as Array<[number, number, string]>) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 24 delicate baroque gold-scrolled floral medallions around the rim band
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * S * 0.428, cy + Math.sin(a) * S * 0.428);
      ctx.rotate(a + Math.PI / 2);
      ctx.strokeStyle = 'rgba(184, 138, 56, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-8, 0, 7, Math.PI * 0.2, Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, 0, 7, -Math.PI * 0.6, Math.PI * 0.8);
      ctx.stroke();
      ctx.fillStyle = '#d6ac56';
      ctx.beginPath();
      ctx.arc(0, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Wax seal: crimson stamp with embossed gold 福
// ---------------------------------------------------------------------------

export function createWaxSealTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }
  const draw = () => {
    const c = S / 2;
    ctx.clearRect(0, 0, S, S);
    // Wax disc with irregular molten rim
    const wax = ctx.createRadialGradient(c - 16, c - 20, 6, c, c, c);
    wax.addColorStop(0, '#E2323E');
    wax.addColorStop(0.55, '#B81426');
    wax.addColorStop(0.88, '#8E0C1C');
    wax.addColorStop(1, '#6A0714');
    ctx.fillStyle = wax;
    ctx.beginPath();
    ctx.arc(c, c, c - 4, 0, Math.PI * 2);
    ctx.fill();
    // Molten rim blobs
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + 0.3;
      const r = c - 9 + Math.sin(i * 2.7) * 4;
      ctx.fillStyle = i % 2 === 0 ? '#C2182A' : '#9C0F20';
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 7 + Math.abs(Math.sin(i * 1.9)) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Raised wax lip
    ctx.strokeStyle = 'rgba(255, 140, 140, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, c - 24, 0, Math.PI * 2);
    ctx.stroke();
    // Impressed dark well
    const well = ctx.createRadialGradient(c, c, 10, c, c, c - 34);
    well.addColorStop(0, 'rgba(92, 4, 16, 0.62)');
    well.addColorStop(0.8, 'rgba(120, 8, 22, 0.32)');
    well.addColorStop(1, 'rgba(160, 20, 36, 0)');
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.arc(c, c, c - 32, 0, Math.PI * 2);
    ctx.fill();
    // Ring of beads
    ctx.fillStyle = goldGrad(ctx, 40, 40, S - 40, S - 40);
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * 82, c + Math.sin(a) * 82, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // 福 stamped in gold with a soft dark shadow for depth
    ctx.font = '128px "Ma Shan Zheng", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(50, 0, 8, 0.6)';
    ctx.fillText('福', c + 3, c + 9);
    ctx.fillStyle = goldGrad(ctx, 60, 50, S - 60, S - 50);
    ctx.fillText('福', c, c + 5);
    // Tiny specular catch
    const sp = ctx.createRadialGradient(c - 40, c - 46, 0, c - 40, c - 46, 60);
    sp.addColorStop(0, 'rgba(255, 210, 190, 0.3)');
    sp.addColorStop(1, 'rgba(255, 210, 190, 0)');
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, S, S);
  };
  draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  (tex as THREE.CanvasTexture & { __redraw?: () => void }).__redraw = draw;
  return tex;
}

export async function refreshWaxSealFont(tex: THREE.CanvasTexture): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.load('128px "Ma Shan Zheng"', '福');
  } catch {
    return;
  }
  const redraw = (tex as THREE.CanvasTexture & { __redraw?: () => void }).__redraw;
  if (redraw) {
    redraw();
    tex.needsUpdate = true;
  }
}

export function createGoldFlakeTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(808);
    ctx.fillStyle = '#C9933C';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i += 1) {
      const l = rng();
      ctx.fillStyle =
        l < 0.4 ? 'rgba(255, 238, 190, 0.6)' : l < 0.75 ? 'rgba(245, 200, 110, 0.5)' : 'rgba(120, 76, 20, 0.35)';
      ctx.fillRect(rng() * S, rng() * S, 1 + rng() * 6, 1 + rng() * 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
