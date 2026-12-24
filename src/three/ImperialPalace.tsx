import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createRadialGlowTexture } from '@/three/textures';

/**
 * High-detail procedural dark slate-grey ribbed Chinese ceramic roof tile texture.
 */
function createPalaceRoofTileTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep slate-charcoal ceramic base
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#2e3442');
    base.addColorStop(0.55, '#3b4252');
    base.addColorStop(1, '#262b36');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Crisp vertical cylindrical bamboo-style ceramic tile ribs (筒瓦)
    const cols = 32;
    const cw = W / cols;
    for (let i = 0; i < cols; i += 1) {
      const x = i * cw;
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0.0, 'rgba(14, 17, 24, 0.72)');
      g.addColorStop(0.28, 'rgba(98, 108, 128, 0.44)');
      g.addColorStop(0.52, 'rgba(136, 148, 172, 0.52)');
      g.addColorStop(0.82, 'rgba(28, 33, 44, 0.55)');
      g.addColorStop(1.0, 'rgba(12, 15, 22, 0.78)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, cw, H);
    }

    // Horizontal overlapping tile courses
    const rows = 20;
    const rh = H / rows;
    for (let r = 0; r < rows; r += 1) {
      const y = r * rh;
      ctx.fillStyle = 'rgba(10, 12, 18, 0.42)';
      ctx.fillRect(0, y, W, 2.2);
      ctx.fillStyle = 'rgba(170, 182, 204, 0.14)';
      ctx.fillRect(0, y + 2.2, W, 1.4);
    }

    // Brighter circular eave-end tile drip medallions (瓦当) along bottom edge
    for (let i = 0; i < cols; i += 1) {
      const cx = i * cw + cw * 0.5;
      ctx.fillStyle = '#5c6476';
      ctx.beginPath();
      ctx.arc(cx, H - 6, cw * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20242e';
      ctx.beginPath();
      ctx.arc(cx, H - 6, cw * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.5, 1);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm golden glowing traditional Chinese wooden lattice window/door texture (格扇门窗).
 */
function createPalaceLatticeTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Luminous warm golden interior lantern light glowing through oiled window paper
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 18, W * 0.5, H * 0.5, W * 0.58);
    glow.addColorStop(0, '#fff5cc');
    glow.addColorStop(0.45, '#ffd880');
    glow.addColorStop(0.85, '#e89d42');
    glow.addColorStop(1, '#c4742a');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Lower solid carved crimson-mahogany dado apron panel (裙板)
    const dadoY = H * 0.72;
    const dadoGrad = ctx.createLinearGradient(0, dadoY, 0, H);
    dadoGrad.addColorStop(0, '#6e231c');
    dadoGrad.addColorStop(1, '#441310');
    ctx.fillStyle = dadoGrad;
    ctx.fillRect(0, dadoY, W, H - dadoY);

    // Fine traditional wooden lattice muntin grid above the dado
    ctx.strokeStyle = '#5c1f16';
    // Outer frame & bay mullions
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    for (let b = 1; b < 4; b += 1) {
      const bx = (b / 4) * W;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx, H);
      ctx.stroke();
    }

    // Fine inner lattice bars
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6c261b';
    for (let x = 16; x < W; x += 21.33) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, dadoY);
      ctx.stroke();
    }
    for (let y = 20; y < dadoY; y += 22) {
      ctx.beginPath();
      ctx.moveTo(4, y);
      ctx.lineTo(W - 4, y);
      ctx.stroke();
    }

    // Gold inner panel trim on lower dado panels
    ctx.strokeStyle = 'rgba(218, 168, 96, 0.55)';
    ctx.lineWidth = 2;
    for (let b = 0; b < 4; b += 1) {
      const bx = (b / 4) * W + 12;
      ctx.strokeRect(bx, dadoY + 10, W / 4 - 24, H - dadoY - 20);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ornate Imperial Palace Plaque texture (dark lacquered tablet with antique gold double border).
 */
function createImperialPlaqueTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b1412';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d4a652';
    ctx.lineWidth = 10;
    ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.strokeStyle = '#8b5e26';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Curved Chinese hip-and-gable roof (歇山顶) with genuine concave sweep and upturned flying eaves (飞檐).
 */
function createCurvedChineseRoofGeo(
  bottomW: number,
  bottomD: number,
  topW: number,
  topD: number,
  height: number,
  flareLift = 0.24,
): THREE.BufferGeometry {
  const segX = 24;
  const segZ = 14;
  const segY = 10;

  // Build 4 curved roof slopes + ridge cap cleanly as a single smooth displaced grid around the perimeter
  // Simpler & artifact-free: build a parametric rectangular-frustum surface where (u, v) sweeps
  // from top ridge (v=0) down to upturned eaves (v=1), with concave sag in the middle and upward lift at corners!
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPts = (segX + segZ) * 2;

  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY; // 0 = top ridge, 1 = eave edge
    // Concave downward sweep that flares outward and curves slightly upward right at the eave edge
    const spread = Math.pow(v, 0.88);
    const halfW = THREE.MathUtils.lerp(topW * 0.5, bottomW * 0.5, spread);
    const halfD = THREE.MathUtils.lerp(topD * 0.5, bottomD * 0.5, spread);
    // Concave roof profile: steeper near top, gentler near eave
    const baseY = height * Math.pow(1 - v, 1.38);

    for (let ip = 0; ip <= ringPts; ip += 1) {
      const k = ip % ringPts;
      let x = 0;
      let z = 0;
      let cornerFactor = 0;

      if (k < segX) {
        // Front slope (+Z)
        const t = k / segX;
        x = THREE.MathUtils.lerp(-halfW, halfW, t);
        z = halfD;
        cornerFactor = Math.pow(Math.abs(t * 2 - 1), 3.0);
      } else if (k < segX + segZ) {
        // Right slope (+X)
        const t = (k - segX) / segZ;
        x = halfW;
        z = THREE.MathUtils.lerp(halfD, -halfD, t);
        cornerFactor = Math.pow(Math.abs(t * 2 - 1), 3.0);
      } else if (k < segX * 2 + segZ) {
        // Back slope (-Z)
        const t = (k - segX - segZ) / segX;
        x = THREE.MathUtils.lerp(halfW, -halfW, t);
        z = -halfD;
        cornerFactor = Math.pow(Math.abs(t * 2 - 1), 3.0);
      } else {
        // Left slope (-X)
        const t = (k - segX * 2 - segZ) / segZ;
        x = -halfW;
        z = THREE.MathUtils.lerp(-halfD, halfD, t);
        cornerFactor = Math.pow(Math.abs(t * 2 - 1), 3.0);
      }

      // Upturned flying corner eaves (飞檐) lift gracefully near v -> 1 at the 4 corners
      const eaveCurve = Math.pow(v, 2.2);
      const y = baseY + cornerFactor * eaveCurve * flareLift;
      // Extra slight horizontal flare at the 4 corners
      const cornerFlare = 1 + cornerFactor * eaveCurve * 0.11;
      positions.push(x * cornerFlare, y, z * cornerFlare);
      uvs.push((ip / ringPts) * 4.0, v);
    }
  }

  const stride = ringPts + 1;
  for (let iy = 0; iy < segY; iy += 1) {
    for (let ip = 0; ip < ringPts; ip += 1) {
      const a = iy * stride + ip;
      const b = a + 1;
      const c = (iy + 1) * stride + ip;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Projecting central gabled portico roof (抱厦) sitting over the main lower entrance.
 */
function createPorticoGableRoofGeo(width: number, depth: number, height: number): THREE.BufferGeometry {
  const segS = 10;
  const segD = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = -1; side <= 1; side += 2) {
    const baseVertex = positions.length / 3;
    for (let is = 0; is <= segS; is += 1) {
      const v = is / segS; // 0 = ridge, 1 = eave
      const x = side * v * (width * 0.5);
      const baseY = height * Math.pow(1 - v, 1.25);
      for (let id = 0; id <= segD; id += 1) {
        const u = id / segD;
        const z = THREE.MathUtils.lerp(-depth * 0.5, depth * 0.5, u);
        // Subtle upward flick at the front outer corners
        const tipLift = Math.pow(v, 2.2) * Math.pow(u, 1.8) * 0.15;
        positions.push(x * (1 + tipLift * 0.25), baseY + tipLift, z);
        uvs.push(u * 1.4, v);
      }
    }
    const stride = segD + 1;
    for (let is = 0; is < segS; is += 1) {
      for (let id = 0; id < segD; id += 1) {
        const a = baseVertex + is * stride + id;
        const b = a + 1;
        const c = baseVertex + (is + 1) * stride + id;
        const d = c + 1;
        if (side > 0) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Glowing red-orange ribbed Chinese palace lantern hanging from the eaves.
 */
function PalaceEaveLantern({
  position,
  scale = 1,
  mats,
  geos,
}: {
  position: [number, number, number];
  scale?: number;
  mats: {
    cord: THREE.Material;
    gold: THREE.Material;
    lanternBody: THREE.Material;
    tassel: THREE.Material;
    halo: THREE.SpriteMaterial;
  };
  geos: {
    cord: THREE.BufferGeometry;
    body: THREE.BufferGeometry;
    cap: THREE.BufferGeometry;
    tassel: THREE.BufferGeometry;
  };
}) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={geos.cord} material={mats.cord} position={[0, 0.16, 0]} />
      <mesh geometry={geos.cap} material={mats.gold} position={[0, 0.15, 0]} />
      <mesh geometry={geos.body} material={mats.lanternBody} />
      <mesh geometry={geos.cap} material={mats.gold} position={[0, -0.15, 0]} />
      <mesh geometry={geos.tassel} material={mats.tassel} position={[0, -0.27, 0]} />
      <sprite material={mats.halo} scale={[1.15, 1.15, 1]} position={[0, 0, 0.08]} />
    </group>
  );
}

/**
 * Grand Two-Story Traditional Chinese Imperial Palace / Pavilion (matching 3.jpeg):
 * - Carved light-gray stone terrace with lotus-finial balustrade & central steps
 * - 5-bay lower hall with crimson columns, warm golden glowing lattice windows, Dougong frieze
 * - Sweeping curved slate-grey tile lower roof with projecting gabled central portico
 * - 5-bay upper gallery with crimson balcony, glowing windows, gold-bordered Imperial Plaque
 * - Sweeping curved upper imperial roof with Chiwen dragon-tail ridge finials
 * - 10 warm glowing crimson-orange hanging palace lanterns & under-eave accent lights
 */
export function ImperialPalace({
  position = [0, 0.62, -0.45],
  scale = 1.0,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const { mats, geos } = useMemo(() => {
    const roofTex = createPalaceRoofTileTexture();
    const latticeTex = createPalaceLatticeTexture();
    const plaqueTex = createImperialPlaqueTexture();
    const lanternHaloTex = createRadialGlowTexture('#ffe29c', '#ff6420', 128);
    const eaveHaloTex = createRadialGlowTexture('#fff2c2', '#ffaa44', 128);

    const lanternProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.05, -0.15),
      new THREE.Vector2(0.125, -0.125),
      new THREE.Vector2(0.175, -0.06),
      new THREE.Vector2(0.188, 0.0),
      new THREE.Vector2(0.175, 0.06),
      new THREE.Vector2(0.125, 0.125),
      new THREE.Vector2(0.05, 0.15),
    ];

    const matsObj = {
      stone: new THREE.MeshStandardMaterial({
        color: '#b4adb6',
        roughness: 0.92,
        metalness: 0.02,
      }),
      stoneDark: new THREE.MeshStandardMaterial({
        color: '#88808c',
        roughness: 0.95,
        metalness: 0.02,
      }),
      crimson: new THREE.MeshStandardMaterial({
        color: '#7c221a',
        emissive: '#380e0a',
        emissiveIntensity: 0.28,
        roughness: 0.62,
        metalness: 0.06,
      }),
      woodDark: new THREE.MeshStandardMaterial({
        color: '#481b15',
        emissive: '#220a07',
        emissiveIntensity: 0.22,
        roughness: 0.78,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: '#d4a652',
        emissive: '#583b14',
        emissiveIntensity: 0.3,
        roughness: 0.36,
        metalness: 0.65,
      }),
      roof: new THREE.MeshStandardMaterial({
        map: roofTex,
        bumpMap: roofTex,
        bumpScale: 0.04,
        color: '#a8b0be',
        roughness: 0.72,
        metalness: 0.12,
        side: THREE.DoubleSide,
      }),
      ridge: new THREE.MeshStandardMaterial({
        color: '#4e5566',
        roughness: 0.65,
        metalness: 0.16,
      }),
      lattice: new THREE.MeshBasicMaterial({
        map: latticeTex,
        color: new THREE.Color(1.28, 1.12, 0.86),
        toneMapped: false,
      }),
      plaque: new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissive: '#3a220c',
        emissiveIntensity: 0.35,
        roughness: 0.45,
        metalness: 0.35,
      }),
      cord: new THREE.MeshStandardMaterial({ color: '#241410', roughness: 0.9 }),
      lanternBody: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.65, 0.62, 0.24),
        toneMapped: false,
      }),
      tassel: new THREE.MeshStandardMaterial({
        color: '#a8181e',
        emissive: '#4c0a0d',
        emissiveIntensity: 0.35,
        roughness: 0.7,
      }),
      halo: new THREE.SpriteMaterial({
        map: lanternHaloTex,
        color: new THREE.Color('#ff8438'),
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      eaveGlow: new THREE.SpriteMaterial({
        map: eaveHaloTex,
        color: new THREE.Color('#ffcf78'),
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      _textures: [roofTex, latticeTex, plaqueTex, lanternHaloTex, eaveHaloTex],
    };

    const geosObj = {
      lowerRoof: createCurvedChineseRoofGeo(10.9, 4.6, 7.2, 2.3, 1.28, 0.38),
      upperRoof: createCurvedChineseRoofGeo(8.7, 3.8, 4.8, 0.16, 1.56, 0.42),
      porticoRoof: createPorticoGableRoofGeo(3.65, 1.95, 0.88),
      colLower: new THREE.CylinderGeometry(0.115, 0.125, 2.08, 12),
      colUpper: new THREE.CylinderGeometry(0.095, 0.105, 1.48, 12),
      plinth: new THREE.CylinderGeometry(0.16, 0.18, 0.14, 12),
      balusterPost: new THREE.BoxGeometry(0.12, 0.48, 0.12),
      balusterFinial: new THREE.SphereGeometry(0.085, 8, 8),
      chiwen: new THREE.ConeGeometry(0.16, 0.56, 6),
      cord: new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6),
      body: new THREE.LatheGeometry(lanternProfile, 16),
      cap: new THREE.CylinderGeometry(0.088, 0.088, 0.04, 10),
      tassel: new THREE.ConeGeometry(0.036, 0.22, 8),
    };

    return { mats: matsObj, geos: geosObj };
  }, []);

  useEffect(() => {
    return () => {
      mats._textures.forEach((t) => t.dispose());
      Object.entries(mats).forEach(([k, v]) => {
        if (k !== '_textures' && v instanceof THREE.Material) v.dispose();
      });
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [mats, geos]);

  // Column X positions for the 5-bay lower hall and 5-bay upper gallery
  const lowerColXs = [-3.95, -2.35, -0.88, 0.88, 2.35, 3.95];
  const upperColXs = [-3.0, -1.78, -0.66, 0.66, 1.78, 3.0];
  const stonePostXs = [-5.0, -4.15, -3.3, -2.45, -1.6, 1.6, 2.45, 3.3, 4.15, 5.0];

  // Symmetrical palace hanging lanterns matching 3.jpeg
  const hangingLanterns: Array<{ pos: [number, number, number]; s: number }> = [
    // Upper roof outer upturned corners
    { pos: [-4.22, 4.78, 1.62], s: 1.12 },
    { pos: [4.22, 4.78, 1.62], s: 1.12 },
    // Upper gallery inner-corner lanterns
    { pos: [-3.42, 4.24, 1.48], s: 0.72 },
    { pos: [3.42, 4.24, 1.48], s: 0.72 },
    // Lower roof outer upturned corners
    { pos: [-5.32, 2.52, 2.02], s: 1.18 },
    { pos: [5.32, 2.52, 2.02], s: 1.18 },
    // Prominent lanterns flanking the central gabled portico entrance
    { pos: [-1.62, 2.42, 2.15], s: 1.24 },
    { pos: [1.62, 2.42, 2.15], s: 1.24 },
    // Subtle outer-bay under-eave lanterns
    { pos: [-3.65, 2.32, 1.85], s: 0.78 },
    { pos: [3.65, 2.32, 1.85], s: 0.78 },
  ];

  // Warm golden under-eave downlights illuminating plaque & wooden eaves
  const eaveAccentLights: Array<[number, number, number]> = [
    [-0.92, 4.92, 1.56],
    [0.92, 4.92, 1.56],
    [-2.4, 4.92, 1.56],
    [2.4, 4.92, 1.56],
    [-2.9, 2.86, 1.88],
    [2.9, 2.86, 1.88],
    [0, 3.12, 2.38],
  ];

  return (
    <group position={position} scale={scale}>
      {/* ==================== 1. CARVED STONE TERRACE & BALUSTRADE ==================== */}
      <mesh position={[0, 0.28, 0]} material={mats.stone}>
        <boxGeometry args={[10.8, 0.56, 4.5]} />
      </mesh>
      <mesh position={[0, 0.58, 0]} material={mats.stoneDark}>
        <boxGeometry args={[11.0, 0.1, 4.7]} />
      </mesh>

      {/* Central stone staircase descending toward the bridge */}
      {[0, 1, 2, 3].map((step) => (
        <mesh
          key={`step-${step}`}
          position={[0, 0.48 - step * 0.13, 2.38 + step * 0.24]}
          material={step % 2 === 0 ? mats.stone : mats.stoneDark}
        >
          <boxGeometry args={[2.95, 0.13, 0.28]} />
        </mesh>
      ))}

      {/* Front stone balustrade railings left & right of central staircase */}
      <mesh position={[-3.3, 0.86, 2.26]} material={mats.stone}>
        <boxGeometry args={[3.5, 0.08, 0.1]} />
      </mesh>
      <mesh position={[-3.3, 0.72, 2.26]} material={mats.stoneDark}>
        <boxGeometry args={[3.5, 0.18, 0.07]} />
      </mesh>
      <mesh position={[3.3, 0.86, 2.26]} material={mats.stone}>
        <boxGeometry args={[3.5, 0.08, 0.1]} />
      </mesh>
      <mesh position={[3.3, 0.72, 2.26]} material={mats.stoneDark}>
        <boxGeometry args={[3.5, 0.18, 0.07]} />
      </mesh>
      {stonePostXs.map((px, i) => (
        <group key={`sp-${i}`} position={[px, 0.84, 2.26]}>
          <mesh geometry={geos.balusterPost} material={mats.stone} />
          <mesh geometry={geos.balusterFinial} material={mats.stone} position={[0, 0.28, 0]} />
        </group>
      ))}

      {/* ==================== 2. LOWER STORY GRAND HALL ==================== */}
      {/* Core warm glowing 5-bay hall structure */}
      <mesh position={[0, 1.66, -0.12]} material={mats.woodDark}>
        <boxGeometry args={[8.15, 2.08, 3.2]} />
      </mesh>
      {/* Glowing traditional Chinese lattice windows & grand doors across all 5 front bays */}
      <mesh position={[0, 1.64, 1.50]} material={mats.lattice}>
        <planeGeometry args={[7.85, 1.88]} />
      </mesh>
      {/* Slightly recessed warm golden center doorway accent */}
      <mesh position={[0, 1.58, 1.54]} material={mats.gold}>
        <boxGeometry args={[1.66, 0.08, 0.08]} />
      </mesh>

      {/* Crimson lacquered cylindrical columns & carved stone plinths */}
      {lowerColXs.map((cx, i) => (
        <group key={`lcol-${i}`} position={[cx, 0.64, 1.64]}>
          <mesh geometry={geos.plinth} material={mats.stone} position={[0, 0.06, 0]} />
          <mesh geometry={geos.colLower} material={mats.crimson} position={[0, 1.06, 0]} />
        </group>
      ))}

      {/* Dougong bracket frieze & carved crimson architrave under lower eaves */}
      <mesh position={[0, 2.74, 1.64]} material={mats.crimson}>
        <boxGeometry args={[8.5, 0.24, 0.28]} />
      </mesh>
      <mesh position={[0, 2.86, 1.66]} material={mats.gold}>
        <boxGeometry args={[8.4, 0.06, 0.26]} />
      </mesh>
      {Array.from({ length: 17 }, (_, i) => -4.0 + i * 0.5).map((bx, i) => (
        <mesh key={`ldg-${i}`} position={[bx, 2.94, 1.72]} material={mats.woodDark}>
          <boxGeometry args={[0.16, 0.16, 0.34]} />
        </mesh>
      ))}

      {/* Sweeping Curved Slate-Grey Tile Lower Roof */}
      <mesh position={[0, 2.86, 0]} geometry={geos.lowerRoof} material={mats.roof} />

      {/* Projecting Central Gabled Portico (抱厦) over the main entrance */}
      <group position={[0, 2.88, 1.65]}>
        <mesh geometry={geos.porticoRoof} material={mats.roof} />
        {/* Top ridge beam of portico */}
        <mesh position={[0, 0.90, 0]} material={mats.ridge}>
          <boxGeometry args={[0.14, 0.14, 2.02]} />
        </mesh>
        {/* Ornamental triangular gable infill & crimson trim */}
        <mesh position={[0, 0.36, 0.88]} material={mats.crimson}>
          <coneGeometry args={[1.55, 0.72, 3]} />
        </mesh>
        <mesh position={[0, 0.04, 0.96]} material={mats.gold}>
          <boxGeometry args={[3.15, 0.07, 0.12]} />
        </mesh>
      </group>

      {/* ==================== 3. UPPER STORY PAVILION GALLERY ==================== */}
      {/* Crimson wooden wrap-around balcony railing */}
      <mesh position={[0, 3.84, 1.62]} material={mats.crimson}>
        <boxGeometry args={[6.9, 0.08, 0.1]} />
      </mesh>
      <mesh position={[0, 3.62, 1.62]} material={mats.woodDark}>
        <boxGeometry args={[6.9, 0.28, 0.08]} />
      </mesh>
      {Array.from({ length: 15 }, (_, i) => -3.36 + i * 0.48).map((rx, i) => (
        <mesh key={`ubal-${i}`} position={[rx, 3.74, 1.64]} material={mats.crimson}>
          <boxGeometry args={[0.06, 0.32, 0.06]} />
        </mesh>
      ))}

      {/* Upper 5-bay hall body & glowing warm-gold lattice windows */}
      <mesh position={[0, 4.38, -0.08]} material={mats.woodDark}>
        <boxGeometry args={[6.35, 1.56, 2.48]} />
      </mesh>
      <mesh position={[0, 4.34, 1.18]} material={mats.lattice}>
        <planeGeometry args={[6.05, 1.32]} />
      </mesh>

      {/* Upper crimson columns */}
      {upperColXs.map((cx, i) => (
        <mesh
          key={`ucol-${i}`}
          geometry={geos.colUpper}
          material={mats.crimson}
          position={[cx, 4.38, 1.28]}
        />
      ))}

      {/* Upper Dougong bracket frieze */}
      <mesh position={[0, 5.14, 1.32]} material={mats.crimson}>
        <boxGeometry args={[6.65, 0.22, 0.26]} />
      </mesh>
      <mesh position={[0, 5.25, 1.36]} material={mats.gold}>
        <boxGeometry args={[6.55, 0.055, 0.24]} />
      </mesh>

      {/* Imperial Horizontal Plaque (匾额) centered under upper eaves */}
      <mesh position={[0, 5.04, 1.48]} material={mats.plaque}>
        <boxGeometry args={[1.38, 0.56, 0.08]} />
      </mesh>

      {/* Sweeping Curved Upper Imperial Hip-and-Gable Roof (歇山顶) */}
      <mesh position={[0, 5.18, 0]} geometry={geos.upperRoof} material={mats.roof} />

      {/* Prominent Upper Roof Ridge Beam (正脊) & Upturned Chiwen Dragon Finials (鸱吻) */}
      <mesh position={[0, 6.76, 0]} material={mats.ridge}>
        <boxGeometry args={[4.95, 0.22, 0.24]} />
      </mesh>
      <mesh
        geometry={geos.chiwen}
        material={mats.ridge}
        position={[-2.42, 7.02, 0]}
        rotation={[0, 0, 0.22]}
      />
      <mesh
        geometry={geos.chiwen}
        material={mats.ridge}
        position={[2.42, 7.02, 0]}
        rotation={[0, 0, -0.22]}
      />

      {/* ==================== 4. HANGING PALACE LANTERNS & WARM EAVE LIGHTS ==================== */}
      {hangingLanterns.map((l, idx) => (
        <PalaceEaveLantern
          key={`pl-${idx}`}
          position={l.pos}
          scale={l.s}
          mats={{
            cord: mats.cord,
            gold: mats.gold,
            lanternBody: mats.lanternBody,
            tassel: mats.tassel,
            halo: mats.halo,
          }}
          geos={{
            cord: geos.cord,
            body: geos.body,
            cap: geos.cap,
            tassel: geos.tassel,
          }}
        />
      ))}

      {eaveAccentLights.map((pos, idx) => (
        <sprite key={`eg-${idx}`} material={mats.eaveGlow} position={pos} scale={[0.92, 0.92, 1]} />
      ))}

      {/* Subtle warm golden glow bathing the palace facade & terrace */}
      <pointLight position={[0, 3.2, 2.8]} color="#ffbe68" intensity={3.2} distance={14} decay={2} />
    </group>
  );
}
