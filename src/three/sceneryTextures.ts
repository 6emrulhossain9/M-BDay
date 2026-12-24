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

function paintBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: [number, number, number],
  alpha: number,
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},${alpha})`);
  g.addColorStop(0.55, `rgba(${color[0]},${color[1]},${color[2]},${alpha * 0.42})`);
  g.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Equirectangular night-sky paint layer: deep teal-indigo nebula clouds,
 * diagonal milky-way stardust, warm festival gold dust, and horizon aurora haze.
 */
export function createNebulaTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(20261229);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.735;
    const cy = H * 0.4;

    ctx.globalCompositeOperation = 'lighter';
    const cloudSpecs: Array<[number, number, number, [number, number, number], number]> = [
      [cx - 120, cy + 34, 210, [10, 22, 34], 0.48],
      [cx + 60, cy - 26, 215, [18, 16, 30], 0.42],
      [cx + 170, cy + 40, 175, [9, 26, 32], 0.38],
      [cx - 30, cy + 86, 165, [24, 15, 22], 0.32],
      [cx + 240, cy - 10, 155, [8, 28, 30], 0.3],
      [cx - 220, cy + 6, 165, [14, 18, 32], 0.34],
      [cx + 40, cy - 110, 200, [11, 14, 28], 0.36],
      [cx - 70, cy - 60, 130, [24, 18, 24], 0.26],
    ];
    for (const [x, y, r, c, a] of cloudSpecs) paintBlob(ctx, x, y, r, c, a);

    // Diagonal milky-way river of turquoise & warm gold stardust
    for (let i = 0; i < 320; i += 1) {
      const t = rng();
      const bx = cx - 320 + t * 640;
      const by = cy + 170 - t * 330 + (rng() - 0.5) * 82;
      const r = 14 + rng() * 54;
      const tone = rng();
      const c: [number, number, number] =
        tone < 0.38 ? [20, 38, 46] : tone < 0.72 ? [36, 34, 42] : [48, 38, 22];
      paintBlob(ctx, bx, by, r, c, 0.04 + rng() * 0.055);
    }

    // Warm gold-amber stardust knots (Gongbi night sky inspiration)
    for (let i = 0; i < 36; i += 1) {
      const x = cx - 280 + rng() * 560;
      const y = cy + 120 - rng() * 230;
      paintBlob(ctx, x, y, 22 + rng() * 44, [56, 42, 22], 0.035 + rng() * 0.045);
    }

    // Soft jade-gold aurora ribbons near the horizon
    for (let band = 0; band < 3; band += 1) {
      ctx.save();
      ctx.filter = 'blur(14px)';
      ctx.beginPath();
      const yBase = H * 0.5 - 32 - band * 22;
      const grad = ctx.createLinearGradient(0, yBase - 60, 0, yBase + 70);
      const hue: [number, number, number] =
        band === 0 ? [22, 68, 60] : band === 1 ? [34, 52, 74] : [64, 46, 36];
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, `rgba(${hue[0]},${hue[1]},${hue[2]},0.48)`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.moveTo(0, yBase);
      for (let x = 0; x <= W; x += 32) {
        const wave =
          Math.sin(x * 0.016 + band * 1.7) * 20 +
          Math.sin(x * 0.037 + band * 0.6) * 9;
        ctx.lineTo(x, yBase + wave);
      }
      ctx.lineTo(W, yBase + 80);
      ctx.lineTo(0, yBase + 80);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Crisp faint star dust baked into the sky paint
    for (let i = 0; i < 780; i += 1) {
      const x = rng() * W;
      const y = H * 0.08 + rng() * H * 0.44;
      const r = 0.38 + rng() * 1.1;
      const a = 0.24 + rng() * 0.54;
      const pick = rng();
      ctx.fillStyle =
        pick < 0.38
          ? `rgba(138,118,82,${a})`
          : pick < 0.72
            ? `rgba(104,122,130,${a})`
            : `rgba(128,136,154,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const smooth = createCanvas(W, H);
  const sctx = smooth.getContext('2d');
  if (sctx) {
    sctx.filter = 'blur(1.4px)';
    sctx.drawImage(canvas, 0, 0);
  }
  const tex = new THREE.CanvasTexture(sctx ? smooth : canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-detail golden-ivory full moon inspired by the Gongbi festival illustrations:
 * layered lunar maria (Imbrium, Serenitatis, Tranquillitatis, Procellarum),
 * sunlit crater rims, Tycho & Copernicus ray systems, and warm limb depth.
 */
export function createMoonTexture(): THREE.CanvasTexture {
  const S = 1024;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(8801);
    // Warm luminous champagne-ivory highland base
    const base = ctx.createRadialGradient(S * 0.42, S * 0.36, S * 0.03, S * 0.5, S * 0.5, S * 0.54);
    base.addColorStop(0, '#FFFDF2');
    base.addColorStop(0.32, '#FAF0D4');
    base.addColorStop(0.68, '#E6D2A8');
    base.addColorStop(0.89, '#C7AC7E');
    base.addColorStop(1, '#8E734D');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);

    // Realistic named lunar maria basins with organic feathered basalt lobes
    const maria: Array<[number, number, number, number, number]> = [
      [0.33, 0.30, 0.21, 0.19, 0.36], // Mare Imbrium
      [0.54, 0.26, 0.14, 0.13, 0.34], // Mare Serenitatis
      [0.64, 0.41, 0.16, 0.17, 0.36], // Mare Tranquillitatis
      [0.24, 0.48, 0.18, 0.22, 0.32], // Oceanus Procellarum
      [0.41, 0.56, 0.16, 0.13, 0.28], // Mare Nubium
      [0.74, 0.33, 0.075, 0.085, 0.38], // Mare Crisium
      [0.64, 0.58, 0.12, 0.11, 0.28], // Mare Fecunditatis
      [0.58, 0.52, 0.09, 0.09, 0.26], // Mare Nectaris
      [0.44, 0.17, 0.16, 0.06, 0.25], // Mare Frigoris
    ];
    for (const [ux, uy, rx, ry, a] of maria) {
      ctx.save();
      ctx.translate(ux * S, uy * S);
      ctx.rotate(rng() * Math.PI);
      for (let k = 0; k < 12; k += 1) {
        const ox = (rng() - 0.5) * rx * S * 1.15;
        const oy = (rng() - 0.5) * ry * S * 1.15;
        const r = (0.32 + rng() * 0.66) * rx * S;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
        g.addColorStop(0, `rgba(92, 78, 62, ${a})`);
        g.addColorStop(0.52, `rgba(124, 106, 82, ${a * 0.58})`);
        g.addColorStop(1, 'rgba(176, 154, 118, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(ox, oy, r, r * (ry / rx), rng() * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Montes Apenninus & highland mountain arcs catching bright moonlight
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 252, 238, 0.32)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.filter = 'blur(2.5px)';
    ctx.beginPath();
    ctx.moveTo(S * 0.44, S * 0.26);
    ctx.quadraticCurveTo(S * 0.49, S * 0.35, S * 0.42, S * 0.44);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(S * 0.28, S * 0.21);
    ctx.quadraticCurveTo(S * 0.35, S * 0.18, S * 0.43, S * 0.21);
    ctx.stroke();
    ctx.restore();

    // Fine highland ridges & sunlit plateaus
    for (let i = 0; i < 620; i += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * S * 0.475;
      const bright = rng() < 0.54;
      paintBlob(
        ctx,
        S * 0.5 + Math.cos(ang) * rad,
        S * 0.5 + Math.sin(ang) * rad,
        8 + rng() * 38,
        bright ? [255, 250, 232] : [132, 112, 84],
        0.035 + rng() * 0.055,
      );
    }

    // Prominent Tycho, Copernicus, Kepler & Aristarchus ray craters
    const rayCraters: Array<[number, number, number, number, number]> = [
      [0.44, 0.75, 48, 72, 340], // Tycho (iconic south polar rays)
      [0.36, 0.46, 36, 44, 210], // Copernicus
      [0.24, 0.44, 22, 24, 130], // Kepler
      [0.19, 0.34, 18, 18, 95],  // Aristarchus
    ];
    for (const [cxF, cyF, rad, rayCount, maxLen] of rayCraters) {
      const tx = cxF * S;
      const ty = cyF * S;
      for (let i = 0; i < rayCount; i += 1) {
        const a = rng() * Math.PI * 2;
        const len = rad * 1.4 + rng() * maxLen;
        const grad = ctx.createLinearGradient(tx, ty, tx + Math.cos(a) * len, ty + Math.sin(a) * len);
        grad.addColorStop(0, `rgba(255,253,242,${0.12 + rng() * 0.12})`);
        grad.addColorStop(0.45, `rgba(255,248,226,${0.05 + rng() * 0.07})`);
        grad.addColorStop(1, 'rgba(255,248,226,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.1 + rng() * 3.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len * 0.92);
        ctx.stroke();
      }

      const tg = ctx.createRadialGradient(tx, ty, 2, tx, ty, rad);
      tg.addColorStop(0, 'rgba(255,254,244,0.96)');
      tg.addColorStop(0.24, 'rgba(248,236,204,0.62)');
      tg.addColorStop(1, 'rgba(218,196,152,0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tx, ty, rad, 0, Math.PI * 2);
      ctx.fill();

      // Central crater bowl & peak
      ctx.fillStyle = 'rgba(116, 98, 74, 0.36)';
      ctx.beginPath();
      ctx.arc(tx, ty, rad * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 253, 240, 0.85)';
      ctx.beginPath();
      ctx.arc(tx + rad * 0.04, ty + rad * 0.04, rad * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hundreds of multi-scale craters with directional shadow bowl + crisp sunlit rim
    for (let i = 0; i < 420; i += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * S * 0.465;
      const x = S * 0.5 + Math.cos(ang) * rad;
      const y = S * 0.5 + Math.sin(ang) * rad;
      const r = 2.4 + rng() * rng() * 28;

      const shade = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, 0, x, y, r);
      shade.addColorStop(0, 'rgba(82, 66, 46, 0.34)');
      shade.addColorStop(0.64, 'rgba(118, 98, 72, 0.16)');
      shade.addColorStop(0.9, 'rgba(255, 251, 234, 0.28)');
      shade.addColorStop(1, 'rgba(255, 251, 234, 0)');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (r > 7.5) {
        ctx.strokeStyle = 'rgba(255, 252, 238, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.92, -Math.PI * 0.15, Math.PI * 0.72);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(72, 56, 38, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.88, Math.PI * 0.85, Math.PI * 1.72);
        ctx.stroke();
      }
    }

    // Crisp micro-regolith grain
    for (let i = 0; i < 1600; i += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * S * 0.488;
      const x = S * 0.5 + Math.cos(ang) * rad;
      const y = S * 0.5 + Math.sin(ang) * rad;
      const a = 0.035 + rng() * 0.085;
      ctx.fillStyle = rng() < 0.5 ? `rgba(80,64,44,${a})` : `rgba(255,252,238,${a})`;
      ctx.fillRect(x, y, 1 + rng() * 2.2, 1 + rng() * 2.2);
    }

    // Spherical limb darkening with delicate silver-gold rim
    const limb = ctx.createRadialGradient(S * 0.43, S * 0.39, S * 0.22, S * 0.5, S * 0.5, S * 0.515);
    limb.addColorStop(0, 'rgba(0,0,0,0)');
    limb.addColorStop(0.72, 'rgba(84, 66, 44, 0.09)');
    limb.addColorStop(1, 'rgba(46, 34, 24, 0.42)');
    ctx.fillStyle = limb;
    ctx.fillRect(0, 0, S, S);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createStoneTexture(): THREE.CanvasTexture {
  const S = 1024;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(4102);
    const stones = ['#a69f90', '#8d887d', '#b4ac9b', '#7b7870', '#9a9486', '#827d73', '#aba495', '#6e6c65'];
    ctx.fillStyle = '#1b1a18';
    ctx.fillRect(0, 0, S, S);

    let row = 0;
    let y = -20;
    while (y < S + 40) {
      const rowH = 56 + rng() * 24;
      let x = -140 + (row % 2) * (64 + rng() * 44);
      while (x < S + 60) {
        const w = 96 + rng() * 88;
        const h = rowH - 5 - rng() * 4;
        const left = x + 3;
        const top = y + 3 + rng() * 2;
        const right = x + w - 3;
        const bottom = y + h;
        const cut = 4 + rng() * 5;
        const base = stones[Math.floor(rng() * stones.length)];

        ctx.beginPath();
        ctx.moveTo(left + cut, top);
        ctx.lineTo(right - cut * 0.7, top + (rng() - 0.5) * 3);
        ctx.lineTo(right, top + cut + rng() * 3);
        ctx.lineTo(right - rng() * 3, bottom - cut);
        ctx.lineTo(right - cut - rng() * 3, bottom);
        ctx.lineTo(left + cut * 0.55, bottom - (rng() - 0.5) * 2);
        ctx.lineTo(left, bottom - cut - rng() * 3);
        ctx.lineTo(left + rng() * 3, top + cut);
        ctx.closePath();
        ctx.fillStyle = base;
        ctx.fill();

        // Chiseled directional stone face lighting
        const face = ctx.createLinearGradient(left, top, right, bottom);
        face.addColorStop(0, 'rgba(248,242,222,0.16)');
        face.addColorStop(0.35, 'rgba(220,224,212,0.03)');
        face.addColorStop(0.75, 'rgba(24,34,32,0.12)');
        face.addColorStop(1, 'rgba(10,18,18,0.32)');
        ctx.fillStyle = face;
        ctx.fill();

        // Crisp recessed brick mortar joint border
        ctx.strokeStyle = 'rgba(18,16,15,0.88)';
        ctx.lineWidth = 4.6;
        ctx.stroke();

        // Moonlit chiseled top bevel highlight
        ctx.strokeStyle = 'rgba(248,240,218,0.44)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(left + cut + 4, top + 2.5);
        ctx.lineTo(right - cut * 0.7 - 4, top + 2.5 + (rng() - 0.5) * 2);
        ctx.stroke();

        // Chisel marks & pitting
        for (let i = 0; i < 12; i += 1) {
          const px = left + 8 + rng() * Math.max(4, w - 18);
          const py = top + 7 + rng() * Math.max(4, h - 14);
          ctx.fillStyle = rng() < 0.55 ? 'rgba(14,22,20,0.22)' : 'rgba(232,228,210,0.14)';
          ctx.beginPath();
          ctx.ellipse(px, py, 1.1 + rng() * 2.4, 0.6 + rng() * 1.4, rng(), 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle weathering fractures
        if (rng() > 0.7) {
          const fx = left + 12 + rng() * Math.max(2, w - 24);
          const fy = top + 10 + rng() * Math.max(2, h - 20);
          ctx.strokeStyle = 'rgba(18,26,24,0.32)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (rng() - 0.5) * 14, fy + 8 + rng() * 12);
          ctx.lineTo(fx + (rng() - 0.5) * 20, fy + 14 + rng() * 16);
          ctx.stroke();
        }
        x += w + 4;
      }
      y += rowH;
      row += 1;
    }

    // Damp river-moss patina along lower joints
    for (let i = 0; i < 38; i += 1) {
      paintBlob(
        ctx,
        rng() * S,
        S * (0.52 + rng() * 0.48),
        22 + rng() * 54,
        [38, 72, 54],
        0.12 + rng() * 0.08,
      );
    }

    // Fine mineral stone grain across entire slab
    for (let i = 0; i < 3600; i += 1) {
      const x = rng() * S;
      const y = rng() * S;
      const a = 0.03 + rng() * 0.08;
      ctx.fillStyle = rng() < 0.55 ? `rgba(12,20,18,${a})` : `rgba(232,228,210,${a * 0.78})`;
      ctx.fillRect(x, y, 0.9 + rng() * 2.4, 0.7 + rng() * 1.6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Slate roof tiles with worn edges and faint mineral variation. */
export function createRoofTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(2207);
    ctx.fillStyle = '#202b2b';
    ctx.fillRect(0, 0, S, S);
    const tileW = 36;
    const tileH = 44;
    for (let row = -1; row < Math.ceil(S / tileH) + 1; row += 1) {
      const y = row * tileH;
      const shift = row % 2 ? tileW / 2 : 0;
      for (let col = -1; col < Math.ceil(S / tileW) + 1; col += 1) {
        const x = col * tileW + shift;
        const tone = Math.floor(rng() * 18);
        ctx.fillStyle = `rgb(${34 + tone},${48 + tone},${48 + tone})`;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + 3);
        ctx.quadraticCurveTo(x + tileW / 2, y - 2, x + tileW - 1, y + 3);
        ctx.lineTo(x + tileW - 2, y + tileH - 3);
        ctx.quadraticCurveTo(x + tileW / 2, y + tileH, x + 2, y + tileH - 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(6,15,17,0.72)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = `rgba(199,211,199,${0.06 + rng() * 0.07})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.quadraticCurveTo(x + tileW / 2, y + 4, x + tileW - 3, y + 7);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 1800; i += 1) {
      const a = 0.015 + rng() * 0.05;
      ctx.fillStyle = rng() < 0.55 ? `rgba(5,14,16,${a})` : `rgba(197,209,198,${a})`;
      ctx.fillRect(rng() * S, rng() * S, 1 + rng() * 2, 1 + rng() * 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Rich mineral-ink mountain cliff texture with geological striations & rocky facets. */
export function createMountainTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let seed = 19873;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const makeGrid = (columns: number, rows: number) => {
      const values = new Float32Array(columns * rows);
      for (let i = 0; i < values.length; i += 1) values[i] = random();
      return { columns, rows, values };
    };
    const grids = [makeGrid(5, 5), makeGrid(13, 12), makeGrid(37, 31)];
    const sample = (grid: ReturnType<typeof makeGrid>, x: number, y: number) => {
      const gx = (x / S) * grid.columns;
      const gy = (y / S) * grid.rows;
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const tx = gx - x0;
      const ty = gy - y0;
      const fadeX = tx * tx * (3 - 2 * tx);
      const fadeY = ty * ty * (3 - 2 * ty);
      const at = (ix: number, iy: number) => {
        const wx = (ix + grid.columns) % grid.columns;
        const wy = (iy + grid.rows) % grid.rows;
        return grid.values[wy * grid.columns + wx];
      };
      const top = THREE.MathUtils.lerp(at(x0, y0), at(x0 + 1, y0), fadeX);
      const bottom = THREE.MathUtils.lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fadeX);
      return THREE.MathUtils.lerp(top, bottom, fadeY);
    };
    const image = ctx.createImageData(S, S);
    for (let y = 0; y < S; y += 1) {
      for (let x = 0; x < S; x += 1) {
        const broad = sample(grids[0], x, y);
        const medium = sample(grids[1], x, y);
        const fine = sample(grids[2], x, y);
        const grain = broad * 0.44 + medium * 0.34 + fine * 0.22;
        const mineral = 152 + grain * 88;
        const index = (y * S + x) * 4;
        image.data[index] = mineral;
        image.data[index + 1] = mineral + 4;
        image.data[index + 2] = mineral + 3;
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    // Traditional Shan-shui ink-wash cliff strokes & sunlit ridges
    for (let i = 0; i < 140; i += 1) {
      const x = random() * S;
      const y = random() * S;
      const isHighlight = random() > 0.52;
      ctx.strokeStyle = isHighlight
        ? `rgba(246,238,208,${0.06 + random() * 0.08})`
        : `rgba(12,24,28,${0.12 + random() * 0.14})`;
      ctx.lineWidth = 0.8 + random() * 2.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const dx = (random() - 0.5) * 34;
      const dy = 18 + random() * 54;
      ctx.quadraticCurveTo(x + dx * 0.4, y + dy * 0.5, x + dx, y + dy);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 6;
  tex.needsUpdate = true;
  return tex;
}

/** Organic gnarled bark texture for plum branches and riverside pine/willow trunks. */
export function createBarkTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(7193);
    ctx.fillStyle = '#33221c';
    ctx.fillRect(0, 0, S, S);

    // Deep vertical bark furrows and gnarled ridges
    for (let i = 0; i < 180; i += 1) {
      const x = rng() * S;
      const w = 1.5 + rng() * 4.5;
      const isDark = rng() < 0.58;
      ctx.strokeStyle = isDark
        ? `rgba(16, 10, 8, ${0.35 + rng() * 0.35})`
        : `rgba(116, 88, 66, ${0.18 + rng() * 0.22})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      let cx = x;
      for (let y = 0; y <= S; y += 32) {
        cx += (rng() - 0.5) * 10;
        ctx.lineTo(cx, y);
      }
      ctx.stroke();
    }

    // Subtle mossy lichen & golden moonlight flecks on knots
    for (let i = 0; i < 24; i += 1) {
      paintBlob(
        ctx,
        rng() * S,
        rng() * S,
        10 + rng() * 24,
        rng() < 0.65 ? [64, 86, 62] : [164, 138, 92],
        0.09 + rng() * 0.08,
      );
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Warm paper-lattice window glow used by pagodas & pavilions. */
export function createWindowTexture(): THREE.CanvasTexture {
  const W = 96;
  const H = 128;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.56, 4, W * 0.5, H * 0.5, H * 0.62);
    g.addColorStop(0, '#FFF5D0');
    g.addColorStop(0.38, '#FFD987');
    g.addColorStop(0.78, '#F5A544');
    g.addColorStop(1, '#B45A1E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(46, 16, 14, 0.86)';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.lineWidth = 3.4;
    for (let x = W / 4; x < W; x += W / 4) {
      ctx.beginPath();
      ctx.moveTo(x, 5);
      ctx.lineTo(x, H - 5);
      ctx.stroke();
    }
    for (let y = H / 4; y < H; y += H / 4) {
      ctx.beginPath();
      ctx.moveTo(5, y);
      ctx.lineTo(W - 5, y);
      ctx.stroke();
    }
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.34);
    ctx.lineTo(W * 0.68, H * 0.5);
    ctx.lineTo(W / 2, H * 0.66);
    ctx.lineTo(W * 0.32, H * 0.5);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft tiling mist bank (white/warm-jade, alpha fades cleanly at every edge). */
export function createMistTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(519);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 54; i += 1) {
      const x = rng() * W;
      const y = H * 0.52 + (rng() - 0.5) * H * 0.42;
      const rx = 34 + rng() * 88;
      const ry = 9 + rng() * 24;
      for (const wrap of [-W, 0, W]) {
        const g = ctx.createRadialGradient(x + wrap, y, 0, x + wrap, y, rx);
        g.addColorStop(0, `rgba(222, 232, 240, ${0.1 + rng() * 0.09})`);
        g.addColorStop(0.6, 'rgba(196, 210, 224, 0.045)');
        g.addColorStop(1, 'rgba(180, 196, 218, 0)');
        ctx.save();
        ctx.translate(x + wrap, y);
        ctx.scale(1, ry / rx);
        ctx.translate(-(x + wrap), -y);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + wrap, y, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Gossamer Gongbi cloud wisp with delicate gold-lit underside for moon & sky clouds. */
export function createCloudTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(3319);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 28; i += 1) {
      const t = i / 27;
      const x = W * (0.14 + t * 0.72) + (rng() - 0.5) * 32;
      const arch = Math.sin(t * Math.PI);
      const y = H * (0.56 - arch * 0.16) + (rng() - 0.5) * 26;
      const rx = 28 + arch * 54 + rng() * 24;
      const ry = 12 + arch * 22 + rng() * 10;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, `rgba(246, 232, 196, ${0.18 + arch * 0.16})`);
      g.addColorStop(0.55, `rgba(176, 194, 192, ${0.1 + arch * 0.08})`);
      g.addColorStop(1, 'rgba(120, 146, 152, 0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.translate(-x, -y);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}


/**
 * Detailed traditional crimson-red Chinese lantern silk texture:
 * vivid glowing red-vermilion body, warm candle-lit inner core, 12 bamboo ribs,
 * and delicate gold filigree trim bands near the top and bottom collars.
 */
export function createRedLanternTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich crimson vertical gradient with glowing warm-orange candle center
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#78080c');
    grad.addColorStop(0.14, '#c41016');
    grad.addColorStop(0.38, '#f02818');
    grad.addColorStop(0.52, '#ff6820');
    grad.addColorStop(0.66, '#ea2016');
    grad.addColorStop(0.86, '#b80c12');
    grad.addColorStop(1.0, '#6e060a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle glowing warm core band around the equator
    const core = ctx.createRadialGradient(W * 0.5, H * 0.52, 8, W * 0.5, H * 0.52, H * 0.44);
    core.addColorStop(0, 'rgba(255, 220, 120, 0.52)');
    core.addColorStop(0.45, 'rgba(255, 90, 24, 0.22)');
    core.addColorStop(1, 'rgba(180, 10, 14, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, W, H);

    // 12 classic bamboo vertical ribs with subtle dark shading + fine gold highlight
    const ribs = 12;
    for (let i = 0; i < ribs; i += 1) {
      const x = (i / ribs) * W;
      ctx.fillStyle = 'rgba(72, 4, 8, 0.58)';
      ctx.fillRect(x - 1.5, 0, 3, H);
      ctx.fillStyle = 'rgba(255, 196, 92, 0.22)';
      ctx.fillRect(x + 1.5, 0, 1.2, H);
    }

    // Subtle horizontal silk weave lines
    ctx.strokeStyle = 'rgba(255, 180, 110, 0.1)';
    ctx.lineWidth = 1;
    for (let y = 26; y < H - 26; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Ornate gold fretwork collar bands near top & bottom
    for (const bandY of [20, H - 28]) {
      ctx.fillStyle = 'rgba(235, 178, 72, 0.85)';
      ctx.fillRect(0, bandY, W, 3);
      ctx.fillRect(0, bandY + 7, W, 2);
      ctx.fillStyle = 'rgba(110, 12, 16, 0.7)';
      for (let x = 0; x < W; x += 16) {
        ctx.fillRect(x + 4, bandY + 3, 8, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Warm glowing paper lantern texture with delicate bamboo rings for the sampan bow lantern */
export function createBoatLanternTexture(): THREE.CanvasTexture {
  const W = 128;
  const H = 128;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#c86820');
    grad.addColorStop(0.22, '#ffbe58');
    grad.addColorStop(0.5, '#fff0b8');
    grad.addColorStop(0.78, '#ffb84a');
    grad.addColorStop(1.0, '#c4621c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Horizontal bamboo rib rings
    ctx.strokeStyle = 'rgba(130, 62, 18, 0.34)';
    ctx.lineWidth = 1.6;
    for (let y = 16; y < H; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Weathered dark cedar/pine boat hull plank texture with caulked seams */
export function createWoodPlankTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(4419);
    ctx.fillStyle = '#4e3322';
    ctx.fillRect(0, 0, W, H);

    const planks = 7;
    const ph = H / planks;
    for (let p = 0; p < planks; p += 1) {
      const y = p * ph;
      const shade = 0.86 + rng() * 0.28;
      ctx.fillStyle = `rgb(${Math.round(84 * shade)}, ${Math.round(54 * shade)}, ${Math.round(35 * shade)})`;
      ctx.fillRect(0, y + 1, W, ph - 2);

      // Subtle horizontal wood grain streaks
      for (let g = 0; g < 16; g += 1) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(32, 18, 10, 0.16)' : 'rgba(138, 96, 62, 0.12)';
        ctx.fillRect(0, y + 2 + rng() * (ph - 4), W, 1 + rng() * 1.4);
      }

      // Dark caulked plank seam
      ctx.fillStyle = '#22130b';
      ctx.fillRect(0, y, W, 2.2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Woven bamboo & reed canopy texture (乌篷) with fine cross-hatch mat pattern */
export function createWovenBambooTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6f5135';
    ctx.fillRect(0, 0, W, H);

    const step = 12;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = alt ? '#886746' : '#5e432b';
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        ctx.fillStyle = alt ? 'rgba(210, 174, 122, 0.18)' : 'rgba(28, 16, 8, 0.24)';
        ctx.fillRect(x + 2, y + 2, step - 4, 2);
      }
    }
    // Darker structural cross strips
    ctx.fillStyle = 'rgba(38, 22, 12, 0.55)';
    for (let y = 0; y < H; y += 64) {
      ctx.fillRect(0, y, W, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
