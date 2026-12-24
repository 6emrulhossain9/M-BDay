import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { SceneId } from '@/store';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Realistic dark cherry-tree bark texture with subtle reddish-mahogany horizontal
 * lenticel bands and organic wood-grain crevices.
 */
function createCherryBarkTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let seed = 20411;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = '#311d17';
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical wood grain ridges
    for (let i = 0; i < 90; i += 1) {
      const x = rng() * W;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 10, 8, 0.35)' : 'rgba(84, 52, 42, 0.25)';
      ctx.fillRect(x, 0, 1.5 + rng() * 3.5, H);
    }
    // Authentic horizontal cherry-bark lenticel stripes
    for (let i = 0; i < 65; i += 1) {
      const x = rng() * W;
      const y = rng() * H;
      ctx.fillStyle = `rgba(116, 76, 62, ${0.18 + rng() * 0.26})`;
      ctx.fillRect(x, y, 10 + rng() * 24, 1.6 + rng() * 1.6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Gnarled, realistically crooked cherry-tree branch geometry with natural organic knots
 * and smooth tapering from trunk base to fine twig tips (never straight sticks).
 */
function createGnarledBranchGeo(
  points: THREE.Vector3[],
  startRadius: number,
  endRadius: number,
  tubularSegments = 26,
  radialSegments = 7,
  knotSeed = 1,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.45);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let ring = 0; ring <= tubularSegments; ring += 1) {
    const t = ring / tubularSegments;
    // Slight organic bark gnarl/swell modulation along the limb
    const gnarl = 1.0 + Math.sin(t * 15.0 + knotSeed * 2.1) * 0.08 + Math.cos(t * 27.0 + knotSeed) * 0.04;
    const radius = THREE.MathUtils.lerp(startRadius, endRadius, Math.pow(t, 0.82)) * gnarl;
    curve.getPointAt(t, center);
    for (let j = 0; j <= radialSegments; j += 1) {
      const idx = ring * (radialSegments + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crisp, airy botanical sakura blossom cluster texture (512x512 transparent PNG):
 * Distinct hand-painted 5-petal notched cherry blossoms + unopened rose buds on fine twigs,
 * balanced so clusters look lush yet breathable (60% flowers / 40% visible branches).
 */
function createAirySakuraClusterTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let seed = 49157;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.clearRect(0, 0, S, S);

    // Organic crooked dark-brown twiglets inside the blossom spray
    ctx.strokeStyle = 'rgba(62, 34, 24, 0.88)';
    ctx.lineCap = 'round';
    const twigs: Array<[number, number, number, number, number]> = [
      [104, 326, 252, 254, 5.8],
      [252, 254, 386, 198, 3.6],
      [252, 254, 348, 322, 3.2],
      [204, 276, 186, 158, 3.0],
      [304, 232, 318, 140, 2.4],
    ];
    for (const [x1, y1, x2, y2, w] of twigs) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 - 12, (y1 + y2) * 0.5 - 18, x2, y2);
      ctx.stroke();
    }

    // Small delicate unopened sakura buds around the spray tips
    const buds: Array<[number, number, number]> = [
      [136, 194, -0.55],
      [204, 122, -0.22],
      [338, 138, 0.42],
      [414, 206, 0.78],
      [392, 328, 1.18],
      [274, 372, 1.85],
      [148, 342, 2.38],
      [302, 114, 0.15],
    ];
    for (const [bx, by, rot] of buds) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = '#683932';
      ctx.beginPath();
      ctx.ellipse(0, 7, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const bg = ctx.createLinearGradient(0, 6, 0, -14);
      bg.addColorStop(0, '#e37496');
      bg.addColorStop(1, '#ffd6e4');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(-8, -6, -7, 5, 0, 7);
      ctx.bezierCurveTo(7, 5, 8, -6, 0, -14);
      ctx.fill();
      ctx.restore();
    }

    // 20 crisp, well-spaced 5-petal notched sakura blossoms
    const flowers: Array<{ x: number; y: number; r: number; rot: number; tint: [string, string] }> = [
      { x: 256, y: 248, r: 44, rot: 0.2, tint: ['#fff6f9', '#f6a8c2'] },
      { x: 194, y: 210, r: 40, rot: 0.9, tint: ['#ffeef4', '#f29ab8'] },
      { x: 318, y: 214, r: 41, rot: 1.5, tint: ['#fff8fa', '#f8b2ca'] },
      { x: 236, y: 168, r: 36, rot: 2.2, tint: ['#ffe6ef', '#ef94b4'] },
      { x: 296, y: 158, r: 34, rot: 0.4, tint: ['#fff4f8', '#f5a6c0'] },
      { x: 170, y: 274, r: 37, rot: 1.9, tint: ['#fff2f6', '#f4a2be'] },
      { x: 246, y: 312, r: 38, rot: 2.8, tint: ['#ffebf2', '#f198b7'] },
      { x: 326, y: 288, r: 36, rot: 0.6, tint: ['#fff7f9', '#f7aec6'] },
      { x: 380, y: 246, r: 34, rot: 1.2, tint: ['#ffedf3', '#f29bb9'] },
      { x: 144, y: 232, r: 31, rot: 2.5, tint: ['#fff6f8', '#f6abc4'] },
      { x: 204, y: 328, r: 30, rot: 0.1, tint: ['#ffe8f0', '#ee91b0'] },
      { x: 356, y: 184, r: 30, rot: 1.8, tint: ['#fff5f8', '#f6a7c1'] },
      { x: 284, y: 336, r: 28, rot: 2.1, tint: ['#fff0f5', '#f4a0bc'] },
      { x: 192, y: 154, r: 28, rot: 0.7, tint: ['#fff8fa', '#f8b4cb'] },
      { x: 368, y: 304, r: 27, rot: 1.1, tint: ['#ffe9f1', '#f096b5'] },
      { x: 126, y: 286, r: 26, rot: 2.9, tint: ['#fff4f7', '#f5a5c0'] },
      { x: 266, y: 124, r: 25, rot: 1.4, tint: ['#fff5f8', '#f6a8c2'] },
      { x: 406, y: 274, r: 24, rot: 2.4, tint: ['#ffedf3', '#f29cb9'] },
    ];

    for (const f of flowers) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot + (rng() - 0.5) * 0.25);

      ctx.fillStyle = 'rgba(116, 40, 66, 0.16)';
      ctx.beginPath();
      ctx.arc(2, 3, f.r * 0.88, 0, Math.PI * 2);
      ctx.fill();

      for (let p = 0; p < 5; p += 1) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.save();
        ctx.rotate(pa);
        const pg = ctx.createRadialGradient(0, -f.r * 0.2, 2, 0, -f.r * 0.65, f.r * 0.95);
        pg.addColorStop(0, f.tint[1]);
        pg.addColorStop(0.52, f.tint[0]);
        pg.addColorStop(1, '#ffffff');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-f.r * 0.42, -f.r * 0.30, -f.r * 0.50, -f.r * 0.92, -f.r * 0.11, -f.r);
        ctx.lineTo(0, -f.r * 0.80);
        ctx.lineTo(f.r * 0.11, -f.r);
        ctx.bezierCurveTo(f.r * 0.50, -f.r * 0.92, f.r * 0.42, -f.r * 0.30, 0, 0);
        ctx.fill();

        ctx.strokeStyle = 'rgba(218, 114, 148, 0.24)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -f.r * 0.15);
        ctx.lineTo(0, -f.r * 0.62);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = '#c84b74';
      ctx.beginPath();
      ctx.arc(0, 0, f.r * 0.17, 0, Math.PI * 2);
      ctx.fill();

      for (let s = 0; s < 9; s += 1) {
        const sa = (s / 9) * Math.PI * 2 + 0.15;
        const slen = f.r * (0.28 + (s % 2) * 0.08);
        ctx.strokeStyle = 'rgba(224, 110, 142, 0.65)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sa) * slen, Math.sin(sa) * slen);
        ctx.stroke();

        ctx.fillStyle = '#ffe596';
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * slen, Math.sin(sa) * slen, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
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

/**
 * Realistic foreground cherry-blossom tree framing one side edge (left or right):
 * - Gnarled, multi-jointed, organically crooked cherry branches (never straight!)
 * - Balanced ~60% crisp 5-petal sakura blossoms / ~40% clearly visible dark bark branches
 * - Strictly framing the outer corners so the 8 sky lanterns stay 100% unobstructed.
 */
function SideSakuraFrame({
  flip = 1,
  seed = 1,
  barkMat,
  blossomMat,
}: {
  flip: 1 | -1;
  seed: number;
  barkMat: THREE.MeshStandardMaterial;
  blossomMat: THREE.MeshStandardMaterial;
}) {
  const { branchGeo, blossomGeo } = useMemo(() => {
    const rng = makeRng(seed * 7919 + 31);

    // 1. Gnarled main cherry trunk with natural organic bends & elbow joints
    const mainTrunk = createGnarledBranchGeo(
      [
        new THREE.Vector3(-0.88 * flip, -3.1, -0.18),
        new THREE.Vector3(-0.42 * flip, -2.15, -0.12),
        new THREE.Vector3(-0.62 * flip, -1.25, -0.06),
        new THREE.Vector3(-0.14 * flip, -0.38, 0.0),
        new THREE.Vector3(0.28 * flip, 0.16, 0.04),
        new THREE.Vector3(0.18 * flip, 0.68, 0.07),
        new THREE.Vector3(0.84 * flip, 0.96, 0.10),
        new THREE.Vector3(1.58 * flip, 0.84, 0.13),
        new THREE.Vector3(2.28 * flip, 1.06, 0.15),
      ],
      0.185,
      0.022,
      30,
      8,
      seed + 1,
    );

    // 2. Crooked upper canopy bough sweeping along the upper corner frame
    const upperBough = createGnarledBranchGeo(
      [
        new THREE.Vector3(-0.08 * flip, -0.05, 0.01),
        new THREE.Vector3(0.12 * flip, 0.62, 0.05),
        new THREE.Vector3(0.68 * flip, 1.18, 0.09),
        new THREE.Vector3(1.18 * flip, 1.54, 0.12),
        new THREE.Vector3(1.88 * flip, 1.42, 0.14),
        new THREE.Vector3(2.68 * flip, 1.62, 0.16),
      ],
      0.098,
      0.016,
      24,
      7,
      seed + 2,
    );

    // 3. Crooked lower-side bough arching outward then dipping gracefully
    const lowerBough = createGnarledBranchGeo(
      [
        new THREE.Vector3(-0.34 * flip, -0.82, -0.03),
        new THREE.Vector3(0.08 * flip, -0.58, 0.02),
        new THREE.Vector3(0.54 * flip, -0.78, 0.06),
        new THREE.Vector3(1.06 * flip, -0.56, 0.09),
        new THREE.Vector3(1.42 * flip, -0.76, 0.11),
      ],
      0.082,
      0.015,
      20,
      7,
      seed + 3,
    );

    // 4. Mid-upper crooked fork branchlet
    const upperFork = createGnarledBranchGeo(
      [
        new THREE.Vector3(0.66 * flip, 1.14, 0.09),
        new THREE.Vector3(0.42 * flip, 1.56, 0.11),
        new THREE.Vector3(0.92 * flip, 1.94, 0.14),
        new THREE.Vector3(1.56 * flip, 1.88, 0.16),
      ],
      0.052,
      0.013,
      16,
      6,
      seed + 4,
    );

    // 5. Fine twisted sub-twig drooping slightly off the mid-bough
    const midTwig = createGnarledBranchGeo(
      [
        new THREE.Vector3(0.86 * flip, 0.94, 0.10),
        new THREE.Vector3(1.18 * flip, 0.62, 0.12),
        new THREE.Vector3(1.68 * flip, 0.44, 0.14),
      ],
      0.044,
      0.012,
      14,
      6,
      seed + 5,
    );

    // 6. Outer-edge crooked back-twig framing the vertical margin
    const edgeTwig = createGnarledBranchGeo(
      [
        new THREE.Vector3(-0.56 * flip, -1.35, -0.05),
        new THREE.Vector3(-0.18 * flip, -1.52, -0.01),
        new THREE.Vector3(0.32 * flip, -1.36, 0.04),
        new THREE.Vector3(0.68 * flip, -1.58, 0.07),
      ],
      0.056,
      0.014,
      14,
      6,
      seed + 6,
    );

    const branchGeo =
      mergeGeometries([mainTrunk, upperBough, lowerBough, upperFork, midTwig, edgeTwig], false) ??
      mainTrunk;
    mainTrunk.dispose();
    upperBough.dispose();
    lowerBough.dispose();
    upperFork.dispose();
    midTwig.dispose();
    edgeTwig.dispose();

    // ~80% lush airy 5-petal sakura blossoms / ~20% visible gnarled crooked branches:
    // Richer floral fullness hugging the outer left & right margins without blocking the sky lanterns!
    const clusters: Array<{ x: number; y: number; z: number; size: number }> = [
      // Lush upper canopy arc
      { x: -0.28 * flip, y: 1.58, z: 0.12, size: 1.36 },
      { x: 0.22 * flip, y: 1.76, z: 0.15, size: 1.38 },
      { x: 0.96 * flip, y: 1.94, z: 0.17, size: 1.34 },
      { x: 1.64 * flip, y: 1.84, z: 0.18, size: 1.26 },
      { x: 2.34 * flip, y: 1.58, z: 0.19, size: 1.18 },
      { x: 2.86 * flip, y: 1.64, z: 0.20, size: 0.98 },
      // Mid-bough & crooked fork blooms (leaving ~20% gnarled bark peeking cleanly through)
      { x: 0.18 * flip, y: 1.12, z: 0.13, size: 1.24 },
      { x: 0.82 * flip, y: 1.16, z: 0.15, size: 1.18 },
      { x: 1.48 * flip, y: 1.08, z: 0.16, size: 1.18 },
      { x: 2.24 * flip, y: 1.02, z: 0.18, size: 1.08 },
      { x: 1.66 * flip, y: 0.48, z: 0.16, size: 1.04 },
      { x: -0.34 * flip, y: 0.78, z: 0.11, size: 1.26 },
      { x: 0.34 * flip, y: 0.42, z: 0.12, size: 1.14 },
      // Lower crooked side bough & outer edge blooms
      { x: -0.44 * flip, y: -0.18, z: 0.08, size: 1.16 },
      { x: 0.16 * flip, y: -0.48, z: 0.10, size: 1.08 },
      { x: 0.72 * flip, y: -0.74, z: 0.12, size: 1.12 },
      { x: 1.36 * flip, y: -0.68, z: 0.14, size: 1.08 },
      { x: -0.22 * flip, y: -1.04, z: 0.08, size: 1.12 },
      { x: 0.48 * flip, y: -1.48, z: 0.10, size: 1.04 },
      { x: -0.46 * flip, y: -1.78, z: 0.06, size: 1.06 },
    ];

    const planes: THREE.BufferGeometry[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();

    for (const c of clusters) {
      // 2 delicate layered cards per cluster for crisp 3D sakura volume without clutter
      for (let layer = 0; layer < 2; layer += 1) {
        const s = c.size * (layer === 0 ? 1.0 : 0.78);
        const plane = new THREE.PlaneGeometry(s, s);
        const ox = (rng() - 0.5) * 0.16;
        const oy = (rng() - 0.5) * 0.14;
        const oz = layer * 0.075;
        e.set(
          (rng() - 0.5) * 0.14,
          (rng() - 0.5) * 0.18,
          rng() * Math.PI * 2,
        );
        q.setFromEuler(e);
        m.compose(
          new THREE.Vector3(c.x + ox, c.y + oy, c.z + oz),
          q,
          new THREE.Vector3(1, 1, 1),
        );
        plane.applyMatrix4(m);
        planes.push(plane);
      }
    }

    const blossomGeo = mergeGeometries(planes, false) ?? new THREE.BufferGeometry();
    planes.forEach((p) => p.dispose());

    return { branchGeo, blossomGeo };
  }, [flip, seed]);

  useEffect(() => {
    return () => {
      branchGeo.dispose();
      blossomGeo.dispose();
    };
  }, [branchGeo, blossomGeo]);

  return (
    <group>
      <mesh geometry={branchGeo} material={barkMat} />
      <mesh geometry={blossomGeo} material={blossomMat} />
    </group>
  );
}

const _blosFwd = new THREE.Vector3();
const _blosRight = new THREE.Vector3();
const _blosUp = new THREE.Vector3();
const _blosBase = new THREE.Vector3();

export function Blossoms({ scene = 'finale' }: { scene?: SceneId }) {
  const { size } = useThree();
  const leftGroupRef = useRef<THREE.Group | null>(null);
  const rightGroupRef = useRef<THREE.Group | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const smoothPtr = useRef({ x: 0, y: 0 });

  const barkTex = useMemo(() => createCherryBarkTexture(), []);
  const blossomTex = useMemo(() => createAirySakuraClusterTexture(), []);

  const barkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: barkTex,
        bumpMap: barkTex,
        bumpScale: 0.025,
        color: '#462c22',
        emissive: '#1e100b',
        emissiveIntensity: 0.24,
        roughness: 0.92,
        metalness: 0.02,
      }),
    [barkTex],
  );

  const blossomMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: blossomTex,
        alphaTest: 0.28,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.0,
        emissive: '#7a354d',
        emissiveIntensity: 0.28,
      }),
    [blossomTex],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    const onLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  useEffect(() => {
    return () => {
      barkTex.dispose();
      blossomTex.dispose();
      barkMat.dispose();
      blossomMat.dispose();
    };
  }, [barkTex, blossomTex, barkMat, blossomMat]);

  useFrame((state, delta) => {
    const dt = Math.min(0.06, delta);
    const cam = state.camera;
    const fovRad =
      cam instanceof THREE.PerspectiveCamera ? THREE.MathUtils.degToRad(cam.fov) : THREE.MathUtils.degToRad(45);
    const aspect = size.width / Math.max(1, size.height);

    const dist = scene === 'scroll' || scene === 'envelope' ? 4.4 : 5.4;
    const halfH = Math.tan(fovRad * 0.5) * dist;
    const halfW = halfH * aspect;

    smoothPtr.current.x = THREE.MathUtils.damp(smoothPtr.current.x, pointerRef.current.x, 3.6, dt);
    smoothPtr.current.y = THREE.MathUtils.damp(smoothPtr.current.y, pointerRef.current.y, 3.6, dt);

    const t = state.clock.elapsedTime;
    const swayX = Math.sin(t * 0.52) * 0.032;
    const swayY = Math.cos(t * 0.44) * 0.026;
    const px = -smoothPtr.current.x * (halfW * 0.048);
    const py = -smoothPtr.current.y * (halfH * 0.038);

    const forward = _blosFwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = _blosRight.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = _blosUp.set(0, 1, 0).applyQuaternion(cam.quaternion);

    const baseCenter = _blosBase.copy(cam.position).addScaledVector(forward, dist);
    const edgeScale = THREE.MathUtils.clamp(halfH * 0.25, 0.34, 0.58);
    const edgeOffsetX = halfW + edgeScale * 0.30;
    const edgeOffsetY = halfH * 0.24;

    if (leftGroupRef.current) {
      leftGroupRef.current.position
        .copy(baseCenter)
        .addScaledVector(right, -edgeOffsetX + px + swayX)
        .addScaledVector(up, edgeOffsetY + py + swayY);
      leftGroupRef.current.quaternion.copy(cam.quaternion);
      leftGroupRef.current.scale.setScalar(edgeScale);
    }
    if (rightGroupRef.current) {
      rightGroupRef.current.position
        .copy(baseCenter)
        .addScaledVector(right, edgeOffsetX + px - swayX)
        .addScaledVector(up, edgeOffsetY + 0.04 + py + swayY);
      rightGroupRef.current.quaternion.copy(cam.quaternion);
      rightGroupRef.current.scale.setScalar(edgeScale);
    }
  });

  return (
    <>
      <group ref={leftGroupRef}>
        <SideSakuraFrame flip={1} seed={11} barkMat={barkMat} blossomMat={blossomMat} />
      </group>
      <group ref={rightGroupRef}>
        <SideSakuraFrame flip={-1} seed={23} barkMat={barkMat} blossomMat={blossomMat} />
      </group>
    </>
  );
}
