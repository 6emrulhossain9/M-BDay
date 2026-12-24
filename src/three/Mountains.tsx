import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createMistTexture, createMountainTexture } from '@/three/sceneryTextures';

interface RidgeSpec {
  width: number;
  baseY: number;
  amp: number;
  seed: number;
  z: number;
  base: string;
  mid: string;
  tip: string;
  autumn: string;
}

// 6 completely opaque misty midnight-emerald & slate-indigo mountain peaks (matching reference contrast)
const RIDGE_SPECS: RidgeSpec[] = [
  { width: 136, baseY: 2.0, amp: 10.6, seed: 0.7, z: -42, base: '#111b22', mid: '#22343d', tip: '#3c5258', autumn: '#4a5a64' },
  { width: 120, baseY: 1.6, amp: 9.0, seed: 2.2, z: -35.5, base: '#0e181e', mid: '#1d2d35', tip: '#34494f', autumn: '#41515a' },
  { width: 104, baseY: 1.2, amp: 7.4, seed: 4.0, z: -29, base: '#0c151a', mid: '#18272e', tip: '#2c4045', autumn: '#394850' },
  { width: 92, baseY: 0.75, amp: 5.8, seed: 5.6, z: -23.5, base: '#0a1217', mid: '#142128', tip: '#25373c', autumn: '#313f47' },
  { width: 80, baseY: 0.25, amp: 4.3, seed: 7.3, z: -18.8, base: '#080f13', mid: '#111c22', tip: '#1f2e33', autumn: '#29353c' },
  { width: 70, baseY: -0.15, amp: 3.0, seed: 9.1, z: -15.4, base: '#070c10', mid: '#0d171c', tip: '#19262b', autumn: '#222c32' },
];

function ridgeHeight(t: number, seed: number): number {
  let profile = 0.08;
  for (let i = 0; i < 8; i += 1) {
    const center = 0.03 + i * 0.136 + Math.sin(seed * 2.1 + i * 3.7) * 0.036;
    const width = 0.042 + (0.5 + 0.5 * Math.sin(seed + i * 1.73)) * 0.05;
    const height = 0.4 + (0.5 + 0.5 * Math.sin(seed * 1.7 + i * 2.31)) * 0.58;
    const shoulder = Math.exp(-Math.pow((t - center) / width, 2) * 1.65) * height;
    profile = Math.max(profile, shoulder);
  }
  const crags =
    0.1 * Math.sin(t * 17.0 + seed * 4.2) +
    0.05 * Math.sin(t * 43.0 - seed * 1.3) +
    0.022 * Math.cos(t * 89.0 + seed * 2.7);
  const valley = 0.85 + 0.15 * Math.sin(t * 6.2 + seed * 2.4);
  // Gentle scenic dip around the moon's right-sky corridor so the full moon clears the peaks cleanly
  const moonCorridorDip = 1.0 - 0.26 * Math.exp(-Math.pow((t - 0.62) / 0.16, 2));
  return THREE.MathUtils.clamp((profile * valley + crags * profile) * moonCorridorDip, 0.035, 1.02);
}

function buildRidgeGeometry(spec: RidgeSpec, segments = 128, rows = 12): THREE.BufferGeometry {
  const cols = segments + 1;
  const rowCount = rows + 1;
  const positions = new Float32Array(cols * rowCount * 3);
  const colors = new Float32Array(cols * rowCount * 3);
  const uvs = new Float32Array(cols * rowCount * 2);
  const indices: number[] = [];

  const cBase = new THREE.Color(spec.base);
  const cMid = new THREE.Color(spec.mid);
  const cTip = new THREE.Color(spec.tip);
  const cAutumn = new THREE.Color(spec.autumn);
  const cRust = new THREE.Color('#52646c');
  const cMoonRim = new THREE.Color('#ffe5bf');
  const tmp = new THREE.Color();

  const bottom = spec.baseY - 12;

  for (let i = 0; i < cols; i += 1) {
    const t = i / segments;
    const x = (t - 0.5) * spec.width;
    const ridge = spec.baseY + ridgeHeight(t, spec.seed) * spec.amp;
    const moonSide = Math.exp(-Math.pow((t - 0.62) / 0.38, 2));

    for (let r = 0; r < rowCount; r += 1) {
      const k = r / rows;
      const idx = (i * rowCount + r) * 3;
      const kk = Math.pow(k, 1.08);
      const rockFace =
        (Math.sin(t * 43 + spec.seed) + Math.sin(t * 79 - spec.seed * 1.6) * 0.48) * 0.14 * kk;
      const y = THREE.MathUtils.lerp(bottom, ridge, kk) + rockFace;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] =
        Math.sin(t * 8.0 + spec.seed) * 1.35 * kk + Math.cos(t * 21.0 - spec.seed) * 0.36 * kk;
      const uvIdx = (i * rowCount + r) * 2;
      uvs[uvIdx] = t * 4.5 + spec.seed * 0.13;
      uvs[uvIdx + 1] = kk * 2.9;

      // Lush emerald-forest slopes transitioning into warm autumn foliage patches
      if (kk < 0.52) {
        tmp.copy(cBase).lerp(cMid, kk / 0.52);
      } else {
        tmp.copy(cMid).lerp(cTip, (kk - 0.52) / 0.48);
      }

      // Organic autumn-gold & warm maple-amber canopy patches across mid-to-upper slopes
      const foliageWave =
        0.5 + 0.5 * Math.sin(t * 23.0 + spec.seed * 1.9 + kk * 4.2) * Math.cos(t * 11.0 - spec.seed);
      const autumnBand = THREE.MathUtils.smoothstep(kk, 0.28, 0.88) * foliageWave;
      tmp.lerp(cAutumn, autumnBand * 0.34);
      if (foliageWave > 0.68) {
        tmp.lerp(cRust, (foliageWave - 0.68) * kk * 0.42);
      }

      // Subtle cool silvery moonlight rim along highest ridges
      const rim = Math.pow(kk, 6.5) * (0.18 + moonSide * 0.42);
      tmp.lerp(cMoonRim, rim * 0.3);

      const grain =
        Math.sin(t * 97 + kk * 23 + spec.seed) * Math.sin(t * 53 - kk * 41 + spec.seed * 2.0);
      tmp.multiplyScalar(0.92 + grain * 0.055 + kk * 0.04);
      colors[idx] = tmp.r;
      colors[idx + 1] = tmp.g;
      colors[idx + 2] = tmp.b;
    }
  }

  for (let i = 0; i < segments; i += 1) {
    for (let r = 0; r < rows; r += 1) {
      const a = i * rowCount + r;
      const b = (i + 1) * rowCount + r;
      const c = (i + 1) * rowCount + r + 1;
      const d = i * rowCount + r + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function Mountains() {
  const texture = useMemo(() => createMountainTexture(), []);
  const mistTex = useMemo(() => createMistTexture(), []);
  const mistBackRef = useRef<THREE.Mesh | null>(null);
  const mistMidRef = useRef<THREE.Mesh | null>(null);

  const layers = useMemo(
    () =>
      RIDGE_SPECS.map((spec) => ({
        spec,
        geo: buildRidgeGeometry(spec),
      })),
    [],
  );

  const valleyMistMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: mistTex,
        color: '#a8bec8',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [mistTex],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mistBackRef.current) {
      mistBackRef.current.position.x = Math.sin(t * 0.032) * 4.5;
    }
    if (mistMidRef.current) {
      mistMidRef.current.position.x = Math.cos(t * 0.04 + 1.2) * 3.8;
    }
  });

  useEffect(() => {
    return () => {
      layers.forEach((l) => l.geo.dispose());
      texture.dispose();
      mistTex.dispose();
      valleyMistMat.dispose();
    };
  }, [layers, texture, mistTex, valleyMistMat]);

  return (
    <group>
      {/* 100% opaque solid mountains so nothing behind them ever bleeds through */}
      {layers.map(({ spec, geo }, idx) => (
        <mesh key={idx} geometry={geo} position={[0, 0, spec.z]}>
          <meshStandardMaterial
            map={texture}
            bumpMap={texture}
            bumpScale={0.095}
            vertexColors
            transparent={false}
            fog={false}
            depthWrite
            depthTest
            roughness={0.93}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Soft drifting mist veils nestled between the valleys */}
      <mesh ref={mistBackRef} position={[0, 2.2, -32.2]} material={valleyMistMat}>
        <planeGeometry args={[92, 6.2]} />
      </mesh>
      <mesh ref={mistMidRef} position={[0, 1.2, -21.0]} material={valleyMistMat}>
        <planeGeometry args={[76, 5.0]} />
      </mesh>
    </group>
  );
}
