import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createMistTexture,
  createRedLanternTexture,
  createRoofTexture,
  createStoneTexture,
  createWindowTexture,
} from '@/three/sceneryTextures';
import { createRadialGlowTexture } from '@/three/textures';
import { ImperialPalace } from '@/three/ImperialPalace';

interface SkylineMats {
  roof: THREE.Material;
  roofEdge: THREE.Material;
  body: THREE.Material;
  bodyWarm: THREE.Material;
  wood: THREE.Material;
  window: THREE.Material;
  lantern: THREE.Material;
  lanternTassel: THREE.Material;
  lanternHalo: THREE.Material;
  cord: THREE.Material;
  eaveGoldGlow: THREE.Material;
  eaveRedGlow: THREE.Material;
  gold: THREE.Material;
  stone: THREE.Material;
  rock: THREE.Material;
  bank: THREE.Material;
  sakuraTrunk: THREE.Material;
  sakuraFoliage: THREE.Material;
  mist: THREE.Material;
}


/**
 * Painted botanical sakura blossom cluster texture (transparent background):
 * dozens of delicate 5-petal cherry blossoms, tiny buds, golden stamens, and fine
 * cherry twigs so trees look airy and floral instead of solid geometric balls.
 */
function createSakuraCanopyTexture(): THREE.CanvasTexture {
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

    // Delicate dark cherry twigs radiating outward
    ctx.strokeStyle = 'rgba(72, 42, 40, 0.72)';
    ctx.lineCap = 'round';
    for (let t = 0; t < 11; t += 1) {
      const a = (t / 11) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const len = 80 + rng() * 140;
      ctx.lineWidth = 2.2 + rng() * 2.2;
      ctx.beginPath();
      ctx.moveTo(S * 0.5, S * 0.56);
      ctx.quadraticCurveTo(
        S * 0.5 + Math.cos(a + 0.2) * len * 0.55,
        S * 0.52 + Math.sin(a + 0.2) * len * 0.48,
        S * 0.5 + Math.cos(a) * len,
        S * 0.5 + Math.sin(a) * len * 0.88,
      );
      ctx.stroke();
    }

    // Soft tiny green-bronze sakura leaves tucked behind blossoms
    for (let l = 0; l < 18; l += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = 28 + Math.sqrt(rng()) * 170;
      const x = S * 0.5 + Math.cos(ang) * rad;
      const y = S * 0.5 + Math.sin(ang) * rad * 0.88;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle = l % 2 === 0 ? 'rgba(84, 120, 82, 0.72)' : 'rgba(110, 140, 96, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 + rng() * 8, 5.5 + rng() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 78 individual hand-painted 5-petal cherry blossoms in varied sakura tones
    const palette = ['#FFF2F6', '#FFDCE6', '#FBB8CC', '#F59BB6', '#FFE8EF', '#F8A9C2'];
    for (let f = 0; f < 78; f += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.72) * 195;
      const fx = S * 0.5 + Math.cos(ang) * rad;
      const fy = S * 0.5 + Math.sin(ang) * rad * 0.88;
      const r = 11 + rng() * 15;
      const rot = rng() * Math.PI * 2;
      const col = palette[Math.floor(rng() * palette.length)];

      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rot);

      // 5 notched sakura petals
      for (let p = 0; p < 5; p += 1) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.save();
        ctx.rotate(pa);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.45, -r * 0.35, -r * 0.48, -r * 0.95, -r * 0.1, -r);
        ctx.lineTo(0, -r * 0.82); // classic sakura petal notch
        ctx.lineTo(r * 0.1, -r);
        ctx.bezierCurveTo(r * 0.48, -r * 0.95, r * 0.45, -r * 0.35, 0, 0);
        ctx.fill();
        ctx.restore();
      }

      // Delicate rose center & tiny golden pollen stamen dots
      ctx.fillStyle = '#d45c7e';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe599';
      for (let s = 0; s < 5; s += 1) {
        const sa = (s / 5) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * r * 0.28, Math.sin(sa) * r * 0.28, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Scattered loose petals around the edges for an airy organic silhouette
    for (let k = 0; k < 42; k += 1) {
      const ang = rng() * Math.PI * 2;
      const rad = 140 + rng() * 92;
      const px = S * 0.5 + Math.cos(ang) * rad;
      const py = S * 0.5 + Math.sin(ang) * rad * 0.9;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 + rng() * 5, 4 + rng() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function useSkylineMats(): SkylineMats {
  return useMemo(() => {
    const windowTex = createWindowTexture();
    const stoneTex = createStoneTexture();
    const roofTex = createRoofTexture();
    const redLanternTex = createRedLanternTexture();
    const redHaloTex = createRadialGlowTexture('rgba(255, 84, 44, 0.9)', 'rgba(205, 16, 22, 0.36)', 128);
    stoneTex.repeat.set(10, 0.42);
    stoneTex.anisotropy = 8;
    roofTex.repeat.set(1.6, 1.1);
    return {
      roof: new THREE.MeshStandardMaterial({
        map: roofTex,
        bumpMap: roofTex,
        bumpScale: 0.035,
        color: '#c9bfc8',
        roughness: 0.9,
        metalness: 0.04,
      }),
      roofEdge: new THREE.MeshStandardMaterial({
        color: '#7a6c7b',
        roughness: 0.78,
        metalness: 0.08,
      }),
      body: new THREE.MeshStandardMaterial({
        color: '#231b26',
        roughness: 0.9,
        metalness: 0.01,
      }),
      bodyWarm: new THREE.MeshStandardMaterial({
        color: '#3e292b',
        roughness: 0.88,
        metalness: 0.02,
      }),
      wood: new THREE.MeshStandardMaterial({
        color: '#462c27',
        roughness: 0.84,
        metalness: 0.03,
      }),
      window: new THREE.MeshBasicMaterial({
        map: windowTex,
        color: new THREE.Color(1.36, 1.13, 0.78),
        toneMapped: false,
        fog: false,
      }),
      lantern: new THREE.MeshBasicMaterial({
        map: redLanternTex,
        color: new THREE.Color(1.42, 0.86, 0.82),
        toneMapped: false,
        fog: false,
      }),
      lanternTassel: new THREE.MeshStandardMaterial({
        color: '#b8141c',
        emissive: '#5a090e',
        emissiveIntensity: 0.35,
        roughness: 0.65,
      }),
      lanternHalo: new THREE.MeshBasicMaterial({
        map: redHaloTex,
        color: new THREE.Color(1.38, 0.24, 0.16),
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
      cord: new THREE.MeshStandardMaterial({
        color: '#221514',
        roughness: 0.9,
      }),
      eaveGoldGlow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.65, 1.18, 0.42),
        toneMapped: false,
        fog: false,
      }),
      eaveRedGlow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.58, 0.36, 0.24),
        toneMapped: false,
        fog: false,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: '#c4a16c',
        metalness: 0.68,
        roughness: 0.36,
        emissive: '#3d2c18',
        emissiveIntensity: 0.16,
      }),
      stone: new THREE.MeshStandardMaterial({
        map: stoneTex,
        bumpMap: stoneTex,
        bumpScale: 0.03,
        color: '#b4aab2',
        roughness: 0.95,
        metalness: 0,
      }),
      rock: new THREE.MeshStandardMaterial({
        color: '#8b818c',
        roughness: 0.98,
        metalness: 0,
      }),
      bank: new THREE.MeshStandardMaterial({
        color: '#171422',
        roughness: 0.98,
        metalness: 0,
      }),
      sakuraTrunk: new THREE.MeshStandardMaterial({
        color: '#4a302d',
        roughness: 0.92,
        metalness: 0.02,
      }),
      sakuraFoliage: new THREE.MeshStandardMaterial({
        map: createSakuraCanopyTexture(),
        color: '#e6d2da',
        alphaTest: 0.34,
        side: THREE.DoubleSide,
        roughness: 0.95,
        metalness: 0.0,
        emissive: '#6e2e44',
        emissiveIntensity: 0.15,
      }),
      mist: new THREE.MeshBasicMaterial({
        map: createMistTexture(),
        color: '#dfbacb',
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    };
  }, []);
}

function disposeMats(m: SkylineMats): void {
  (Object.keys(m) as Array<keyof SkylineMats>).forEach((k) => {
    const mat = m[k] as THREE.Material;
    const map = (mat as THREE.MeshBasicMaterial).map;
    mat.dispose();
    if (map) map.dispose();
  });
}

function makeRoofGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(0.95, 0.035),
    new THREE.Vector2(0.7, 0.16),
    new THREE.Vector2(0.46, 0.38),
    new THREE.Vector2(0.26, 0.66),
    new THREE.Vector2(0.11, 0.92),
    new THREE.Vector2(0.03, 1.02),
    new THREE.Vector2(0.0, 1.06),
  ];
  return new THREE.LatheGeometry(pts, 24, Math.PI / 24, Math.PI * 2);
}

interface LanternPoint {
  x: number;
  y: number;
  z: number;
  s: number;
}

function Pagoda({
  position,
  tiers,
  scale,
  mats,
  roofGeo,
  hornGeo,
  lanterns,
}: {
  position: [number, number, number];
  tiers: number;
  scale: number;
  mats: SkylineMats;
  roofGeo: THREE.BufferGeometry;
  hornGeo: THREE.BufferGeometry;
  lanterns: LanternPoint[];
}) {
  const tierH = 1.08;
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} material={mats.stone}>
        <boxGeometry args={[2.6, 0.5, 2.0]} />
      </mesh>
      <mesh position={[0, 0.52, 0]} material={mats.roofEdge}>
        <boxGeometry args={[2.3, 0.07, 1.76]} />
      </mesh>
      {Array.from({ length: tiers }).map((_, idx) => {
        const w = 1.85 - idx * 0.3;
        const y0 = 0.56 + idx * tierH;
        const bodyMat = idx % 2 === 0 ? mats.body : mats.bodyWarm;
        const corners: [number, number][] = [
          [-1, 1],
          [1, 1],
          [-1, -1],
          [1, -1],
        ];
        return (
          <group key={idx} position={[0, y0, 0]}>
            <mesh position={[0, 0.37, 0]} material={bodyMat}>
              <boxGeometry args={[w, 0.74, w * 0.84]} />
            </mesh>
            <mesh position={[0, 0.39, w * 0.42 + 0.012]} material={mats.window}>
              <planeGeometry args={[w * 0.28, 0.44]} />
            </mesh>
            {w > 1.0 && (
              <>
                <mesh
                  position={[w * 0.5 + 0.012, 0.39, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                  material={mats.window}
                >
                  <planeGeometry args={[w * 0.34, 0.38]} />
                </mesh>
                <mesh
                  position={[-w * 0.5 - 0.012, 0.39, 0]}
                  rotation={[0, -Math.PI / 2, 0]}
                  material={mats.window}
                >
                  <planeGeometry args={[w * 0.34, 0.38]} />
                </mesh>
              </>
            )}
            <mesh position={[0, 0.04, 0]} material={mats.roofEdge}>
              <boxGeometry args={[w + 0.16, 0.07, w * 0.84 + 0.16]} />
            </mesh>
            <mesh
              geometry={roofGeo}
              material={mats.roof}
              position={[0, 0.72, 0]}
              scale={[w * 1.02, 0.72, w * 0.98]}
            />
            {/* Glowing warm golden-yellow & crimson-red traditional Chinese eave rim lighting */}
            <mesh position={[0, 0.715, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveGoldGlow}>
              <torusGeometry args={[w * 0.81, 0.032, 6, 12]} />
            </mesh>
            <mesh position={[0, 0.675, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveRedGlow}>
              <torusGeometry args={[w * 0.76, 0.02, 5, 12]} />
            </mesh>
            {corners.map(([sx, sz], ci) => (
              <group key={ci} position={[sx * w * 0.72, 0.78, sz * w * 0.68]}>
                <mesh
                  geometry={hornGeo}
                  material={mats.roof}
                  rotation={[sz * 0.5, 0, -sx * 0.9]}
                  scale={0.7 + w * 0.12}
                />
                <mesh position={[sx * 0.1, 0.06, sz * 0.08]} material={mats.eaveGoldGlow}>
                  <sphereGeometry args={[0.048, 8, 8]} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
      {(() => {
        const top = 0.56 + tiers * tierH + 0.18;
        return (
          <group position={[0, top, 0]}>
            <mesh material={mats.gold} position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.035, 0.075, 1.15, 8]} />
            </mesh>
            {[0.28, 0.48, 0.68].map((ry, i) => (
              <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
                <torusGeometry args={[0.13 - i * 0.025, 0.028, 6, 14]} />
              </mesh>
            ))}
            <mesh position={[0, 1.16, 0]} material={mats.gold}>
              <sphereGeometry args={[0.085, 10, 10]} />
            </mesh>
          </group>
        );
      })()}
      {Array.from({ length: tiers }).map((_, idx) => {
        const w = 1.85 - idx * 0.3;
        const y = 0.56 + idx * tierH + 0.7;
        lanterns.push({ x: position[0] + w * 0.74 * scale, y: position[1] + y * scale, z: position[2] + w * 0.68 * scale, s: 0.9 });
        lanterns.push({ x: position[0] - w * 0.74 * scale, y: position[1] + y * scale, z: position[2] + w * 0.68 * scale, s: 0.9 });
        return null;
      })}
    </group>
  );
}

function Pavilion({
  position,
  width,
  mats,
  roofGeo,
  hornGeo,
  lanterns,
  bodyH = 1.15,
}: {
  position: [number, number, number];
  width: number;
  mats: SkylineMats;
  roofGeo: THREE.BufferGeometry;
  hornGeo: THREE.BufferGeometry;
  lanterns: LanternPoint[];
  bodyH?: number;
}) {
  const depth = width * 0.62;
  const eaveY = 0.24 + bodyH;
  const windowCount: number = width > 2.7 ? 3 : 2;
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]} material={mats.stone}>
        <boxGeometry args={[width + 0.5, 0.28, depth + 0.5]} />
      </mesh>
      <mesh position={[0, 0.24 + bodyH / 2, 0]} material={mats.bodyWarm}>
        <boxGeometry args={[width, bodyH, depth]} />
      </mesh>
      {[-0.46, -0.16, 0.16, 0.46].map((px, i) => (
        <mesh key={i} position={[px * width, 0.24 + bodyH / 2, depth / 2 + 0.06]} material={mats.wood}>
          <boxGeometry args={[0.09, bodyH, 0.09]} />
        </mesh>
      ))}
      {Array.from({ length: windowCount }).map((_, i) => {
        const span = width * 0.72;
        const x = -span / 2 + (windowCount === 1 ? span / 2 : (i / (windowCount - 1)) * span);
        const isDoor = i === Math.floor(windowCount / 2);
        const wh = isDoor ? bodyH * 0.72 : bodyH * 0.48;
        return (
          <mesh
            key={i}
            position={[x, 0.24 + (isDoor ? bodyH * 0.47 : bodyH * 0.56), depth / 2 + 0.015]}
            material={mats.window}
          >
            <planeGeometry args={[width * (isDoor ? 0.2 : 0.17), wh]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.3, depth / 2 + 0.14]} material={mats.roofEdge}>
        <boxGeometry args={[width + 0.2, 0.045, 0.05]} />
      </mesh>
      {[-0.42, -0.21, 0, 0.21, 0.42].map((px, i) => (
        <mesh key={i} position={[px * width, 0.22, depth / 2 + 0.14]} material={mats.roofEdge}>
          <boxGeometry args={[0.04, 0.18, 0.04]} />
        </mesh>
      ))}
      <mesh
        geometry={roofGeo}
        material={mats.roof}
        position={[0, eaveY, 0]}
        scale={[width * 0.86, 0.92, Math.max(depth * 1.02, width * 0.46)]}
      />
      {/* Glowing warm gold & crimson-red neon roof-eave rim strips */}
      <mesh position={[0, eaveY + 0.015, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveGoldGlow}>
        <torusGeometry args={[width * 0.68, 0.032, 6, 12]} />
      </mesh>
      <mesh position={[0, eaveY - 0.03, depth / 2 + 0.09]} material={mats.eaveRedGlow}>
        <boxGeometry args={[width + 0.28, 0.038, 0.038]} />
      </mesh>
      <mesh position={[0, eaveY + 0.04, depth / 2 + 0.13]} material={mats.eaveGoldGlow}>
        <boxGeometry args={[width + 0.34, 0.03, 0.03]} />
      </mesh>
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]).map(([sx, sz], ci) => (
        <group
          key={ci}
          position={[sx * width * 0.6, eaveY + 0.07, sz * Math.max(depth, width * 0.44) * 0.68]}
        >
          <mesh
            geometry={hornGeo}
            material={mats.roof}
            rotation={[sz * 0.55, 0, -sx * 0.95]}
            scale={0.78}
          />
          <mesh position={[sx * 0.11, 0.05, sz * 0.08]} material={mats.eaveGoldGlow}>
            <sphereGeometry args={[0.045, 8, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, eaveY + 0.94, 0]} material={mats.gold}>
        <sphereGeometry args={[0.075, 8, 8]} />
      </mesh>
      {([[-1, 1], [1, 1]] as [number, number][]).map(([sx, sz]) => {
        lanterns.push({
          x: position[0] + sx * width * 0.55,
          y: position[1] + eaveY - 0.02,
          z: position[2] + sz * (depth / 2 + 0.25),
          s: 1,
        });
        return null;
      })}
    </group>
  );
}


/** Traditional open-sided Chinese hexagonal riverside tea pavilion (亭) with slender pillars & central hanging lantern */
function HexTeaPavilion({
  position,
  scale = 1,
  mats,
  roofGeo,
  hornGeo,
}: {
  position: [number, number, number];
  scale?: number;
  mats: SkylineMats;
  roofGeo: THREE.BufferGeometry;
  hornGeo: THREE.BufferGeometry;
}) {
  const r = 1.05;
  const h = 1.38;
  return (
    <group position={position} scale={scale}>
      {/* Octagonal stone plinth */}
      <mesh position={[0, 0.16, 0]} material={mats.stone}>
        <cylinderGeometry args={[r * 1.22, r * 1.32, 0.32, 8]} />
      </mesh>
      {/* 6 slender lacquered pillars */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.32 + h * 0.5, Math.sin(a) * r]} material={mats.wood}>
            <cylinderGeometry args={[0.055, 0.062, h, 8]} />
          </mesh>
        );
      })}
      {/* Low carved wooden railing between pillars */}
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.roofEdge}>
        <torusGeometry args={[r, 0.032, 5, 6]} />
      </mesh>
      {/* Central detailed crimson Chinese lantern hanging inside open pavilion */}
      <group position={[0, 0.32 + h - 0.34, 0]}>
        <mesh position={[0, 0.2, 0]} material={mats.gold}>
          <cylinderGeometry args={[0.01, 0.01, 0.22, 6]} />
        </mesh>
        <mesh material={mats.lantern} scale={[1.18, 0.9, 1.18]}>
          <sphereGeometry args={[0.18, 16, 12]} />
        </mesh>
        <mesh position={[0, 0.15, 0]} material={mats.gold}>
          <cylinderGeometry args={[0.07, 0.095, 0.036, 10]} />
        </mesh>
        <mesh position={[0, -0.15, 0]} material={mats.gold}>
          <cylinderGeometry args={[0.095, 0.07, 0.036, 10]} />
        </mesh>
        <mesh position={[0, -0.28, 0]} material={mats.lanternTassel}>
          <cylinderGeometry args={[0.014, 0.034, 0.22, 8]} />
        </mesh>
      </group>
      {/* Sweeping hexagonal upturned roof with warm gold & red eave rim */}
      <mesh geometry={roofGeo} material={mats.roof} position={[0, 0.32 + h, 0]} scale={[r * 1.65, 1.05, r * 1.65]} />
      <mesh position={[0, 0.32 + h + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveGoldGlow}>
        <torusGeometry args={[r * 1.48, 0.03, 6, 12]} />
      </mesh>
      <mesh position={[0, 0.32 + h - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveRedGlow}>
        <torusGeometry args={[r * 1.36, 0.022, 5, 12]} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return (
          <mesh
            key={i}
            geometry={hornGeo}
            material={mats.roof}
            position={[Math.cos(a) * r * 1.45, 0.32 + h + 0.08, Math.sin(a) * r * 1.45]}
            rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.85]}
            scale={0.72}
          />
        );
      })}
      <mesh position={[0, 0.32 + h + 1.12, 0]} material={mats.gold}>
        <sphereGeometry args={[0.09, 10, 10]} />
      </mesh>
    </group>
  );
}

/** Grand 2-tier traditional Chinese riverside hall (楼阁) with double curved eaves & colonnade */
function DoubleEaveHall({
  position,
  scale = 1,
  mats,
  roofGeo,
  hornGeo,
}: {
  position: [number, number, number];
  scale?: number;
  mats: SkylineMats;
  roofGeo: THREE.BufferGeometry;
  hornGeo: THREE.BufferGeometry;
}) {
  const w1 = 3.4;
  const d1 = 2.0;
  const h1 = 1.15;
  const w2 = 2.35;
  const d2 = 1.45;
  const h2 = 0.92;
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.16, 0]} material={mats.stone}>
        <boxGeometry args={[w1 + 0.6, 0.32, d1 + 0.55]} />
      </mesh>
      {/* Lower hall */}
      <mesh position={[0, 0.32 + h1 * 0.5, 0]} material={mats.bodyWarm}>
        <boxGeometry args={[w1, h1, d1]} />
      </mesh>
      {[-1.35, -0.68, 0, 0.68, 1.35].map((wx, i) => (
        <mesh key={i} position={[wx, 0.32 + h1 * 0.52, d1 * 0.5 + 0.015]} material={mats.window}>
          <planeGeometry args={[0.42, i === 2 ? 0.82 : 0.56]} />
        </mesh>
      ))}
      {/* Lower sweeping eave & glowing gold/red rim */}
      <mesh geometry={roofGeo} material={mats.roof} position={[0, 0.32 + h1, 0]} scale={[w1 * 0.72, 0.62, d1 * 0.78]} />
      <mesh position={[0, 0.32 + h1 + 0.02, d1 * 0.5 + 0.14]} material={mats.eaveGoldGlow}>
        <boxGeometry args={[w1 + 0.45, 0.032, 0.032]} />
      </mesh>
      <mesh position={[0, 0.32 + h1 - 0.03, d1 * 0.5 + 0.1]} material={mats.eaveRedGlow}>
        <boxGeometry args={[w1 + 0.36, 0.036, 0.036]} />
      </mesh>
      {/* Upper gallery tier */}
      <mesh position={[0, 0.32 + h1 + 0.22 + h2 * 0.5, 0]} material={mats.body}>
        <boxGeometry args={[w2, h2, d2]} />
      </mesh>
      {[-0.65, 0, 0.65].map((wx, i) => (
        <mesh key={i} position={[wx, 0.32 + h1 + 0.22 + h2 * 0.52, d2 * 0.5 + 0.015]} material={mats.window}>
          <planeGeometry args={[0.38, 0.52]} />
        </mesh>
      ))}
      {/* Upper sweeping eave & finials */}
      <mesh geometry={roofGeo} material={mats.roof} position={[0, 0.32 + h1 + 0.22 + h2, 0]} scale={[w2 * 0.82, 0.92, d2 * 0.88]} />
      <mesh position={[0, 0.32 + h1 + 0.22 + h2 + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.eaveGoldGlow}>
        <torusGeometry args={[w2 * 0.68, 0.03, 6, 12]} />
      </mesh>
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as [number, number][]).map(([sx, sz], ci) => (
        <mesh
          key={ci}
          geometry={hornGeo}
          material={mats.roof}
          position={[sx * w2 * 0.66, 0.32 + h1 + 0.22 + h2 + 0.08, sz * d2 * 0.66]}
          rotation={[sz * 0.5, 0, -sx * 0.9]}
          scale={0.78}
        />
      ))}
      <mesh position={[0, 0.32 + h1 + 0.22 + h2 + 0.98, 0]} material={mats.gold}>
        <sphereGeometry args={[0.09, 10, 10]} />
      </mesh>
    </group>
  );
}

interface SakuraTreeGeometry {
  bark: THREE.BufferGeometry;
  foliage: THREE.BufferGeometry;
}

/**
 * Grounded, lush cherry blossom (sakura) tree with gracefully curving dark bark
 * trunk, spreading boughs, and cloud-like multi-toned pink-and-ivory blossom clusters.
 */
function createSakuraTreeGeometry(seed: number): SakuraTreeGeometry {
  let state = (seed * 2654435761) >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const barkParts: THREE.BufferGeometry[] = [];
  const foliageParts: THREE.BufferGeometry[] = [];
  const axis = new THREE.Vector3(0, 1, 0);

  const addSegment = (start: THREE.Vector3, end: THREE.Vector3, rStart: number, rEnd: number) => {
    const direction = end.clone().sub(start);
    const length = direction.length();
    if (length < 0.01) return;
    const geo = new THREE.CylinderGeometry(rEnd, rStart, length, 6, 1);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis, direction.normalize()));
    geo.translate((start.x + end.x) * 0.5, (start.y + end.y) * 0.5, (start.z + end.z) * 0.5);
    barkParts.push(geo);
  };

  const addBlossomCloud = (center: THREE.Vector3, radius: number, puffs: number) => {
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const m = new THREE.Matrix4();
    for (let p = 0; p < puffs; p += 1) {
      const a = (p / puffs) * Math.PI * 2 + random() * 0.6;
      const elev = (random() - 0.3) * radius * 0.55;
      const dist = random() * radius * 0.65;
      const cardSize = radius * (1.28 + random() * 0.55);
      const px = center.x + Math.cos(a) * dist;
      const py = center.y + elev;
      const pz = center.z + Math.sin(a) * dist;

      // Crossed angled blossom-sprig cards so every angle reveals delicate petals & blossoms
      for (let c = 0; c < 2; c += 1) {
        const plane = new THREE.PlaneGeometry(cardSize, cardSize * 0.92);
        e.set(
          (random() - 0.5) * 0.72,
          a + c * (Math.PI * 0.48) + (random() - 0.5) * 0.3,
          (random() - 0.5) * 0.5,
        );
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(1, 1, 1));
        plane.applyMatrix4(m);
        foliageParts.push(plane);
      }
    }
  };

  // Gently curving sakura trunk
  const leanX = (random() - 0.5) * 0.45;
  const leanZ = (random() - 0.5) * 0.3;
  const p0 = new THREE.Vector3(0, 0, 0);
  const p1 = new THREE.Vector3(leanX * 0.4, 1.2, leanZ * 0.4);
  const p2 = new THREE.Vector3(leanX, 2.35, leanZ);
  addSegment(p0, p1, 0.22, 0.16);
  addSegment(p1, p2, 0.16, 0.11);

  // 6 spreading boughs carrying cloud-like cherry blossom canopies
  const boughCount = 6;
  for (let b = 0; b < boughCount; b += 1) {
    const ang = (b / boughCount) * Math.PI * 2 + (random() - 0.5) * 0.45;
    const spread = 1.25 + random() * 0.95;
    const height = 2.9 + random() * 1.45;
    const mid = new THREE.Vector3(
      p2.x + Math.cos(ang) * spread * 0.52,
      p2.y + (height - p2.y) * 0.65,
      p2.z + Math.sin(ang) * spread * 0.52,
    );
    const tip = new THREE.Vector3(
      p2.x + Math.cos(ang) * spread,
      height,
      p2.z + Math.sin(ang) * spread,
    );
    addSegment(p2, mid, 0.088, 0.056);
    addSegment(mid, tip, 0.056, 0.025);
    addBlossomCloud(tip, 0.92 + random() * 0.34, 5);
    addBlossomCloud(mid.clone().add(new THREE.Vector3(0, 0.32, 0)), 0.68, 3);
  }
  // Crown blossom canopy at the center top
  addBlossomCloud(new THREE.Vector3(p2.x, 4.15, p2.z), 1.12, 6);

  const bark = mergeGeometries(barkParts, false) ?? new THREE.BufferGeometry();
  const foliage = mergeGeometries(foliageParts, false) ?? new THREE.BufferGeometry();
  barkParts.forEach((geo) => geo.dispose());
  foliageParts.forEach((geo) => geo.dispose());
  return { bark, foliage };
}

function SakuraTree({
  x,
  z,
  scale,
  rotation,
  mats,
  geometry,
}: {
  x: number;
  z: number;
  scale: number;
  rotation: number;
  mats: SkylineMats;
  geometry: SakuraTreeGeometry;
}) {
  return (
    <group position={[x, 0.32, z]} scale={scale} rotation={[0, rotation, 0]}>
      <mesh geometry={geometry.bark} material={mats.sakuraTrunk} />
      <mesh geometry={geometry.foliage} material={mats.sakuraFoliage} />
    </group>
  );
}

const SAKURA_GROVE: Array<{ x: number; z: number; scale: number; rot: number; variant: number }> = [
  { x: -19.4, z: -0.2, scale: 1.22, rot: 0.4, variant: 0 },
  { x: -15.4, z: 0.4, scale: 1.08, rot: 1.1, variant: 1 },
  { x: -11.8, z: -0.4, scale: 0.96, rot: 2.2, variant: 2 },
  { x: -7.4, z: 0.95, scale: 1.02, rot: 0.7, variant: 3 },
  { x: -5.9, z: -0.55, scale: 0.84, rot: 1.9, variant: 4 },
  { x: 6.0, z: -0.55, scale: 0.84, rot: 2.6, variant: 1 },
  { x: 7.6, z: 0.92, scale: 1.02, rot: 1.5, variant: 3 },
  { x: 11.4, z: 1.05, scale: 1.04, rot: 2.8, variant: 4 },
  { x: 15.6, z: -0.3, scale: 1.16, rot: 0.9, variant: 0 },
  { x: 19.2, z: 0.3, scale: 1.24, rot: 2.0, variant: 1 },
  { x: -23.0, z: -0.8, scale: 1.32, rot: 1.4, variant: 2 },
  { x: 22.8, z: -0.7, scale: 1.3, rot: 0.5, variant: 3 },
];

export function Skyline({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const mats = useSkylineMats();
  const roofGeo = useMemo(() => makeRoofGeometry(), []);
  const hornGeo = useMemo(() => new THREE.ConeGeometry(0.08, 0.42, 6), []);
  const sakuraGeometries = useMemo(() => [11, 23, 37, 53, 71].map(createSakuraTreeGeometry), []);
  const mistRef = useRef<THREE.Mesh | null>(null);

  const lanterns = useMemo<LanternPoint[]>(() => {
    const pts: LanternPoint[] = [];
    // Embankment rail lanterns
    for (let x = -26; x <= 26; x += 2.6) {
      pts.push({ x, y: 0.16, z: 2.42, s: 0.92 });
    }
    // Festive overhead red string-lantern garlands draped over left & right riverside houses/pavilions
    for (let x = -21.5; x <= -4.5; x += 1.02) {
      const sag = Math.abs(Math.sin(((x + 21.5) / 4.25) * Math.PI)) * 0.44;
      pts.push({ x, y: 2.58 - sag, z: 1.08, s: 1.18 });
    }
    for (let x = 4.5; x <= 21.5; x += 1.02) {
      const sag = Math.abs(Math.sin(((x - 4.5) / 4.25) * Math.PI)) * 0.44;
      pts.push({ x, y: 2.58 - sag, z: 1.08, s: 1.18 });
    }
    // Secondary slightly higher roofline lantern strand draping over the halls & pavilions
    for (let x = -19.5; x <= -6.0; x += 1.5) {
      const sag = Math.abs(Math.sin(((x + 19.5) / 4.5) * Math.PI)) * 0.36;
      pts.push({ x, y: 3.35 - sag, z: 0.25, s: 1.05 });
    }
    for (let x = 6.0; x <= 19.5; x += 1.5) {
      const sag = Math.abs(Math.sin(((x - 6.0) / 4.5) * Math.PI)) * 0.36;
      pts.push({ x, y: 3.35 - sag, z: 0.25, s: 1.05 });
    }
    return pts;
  }, []);

  // Draped catenary festoon cables connecting the overhead red string lanterns across the houses
  const festoonCableGeos = useMemo(() => {
    const makeCable = (x0: number, x1: number, span: number, yTop: number, sagMax: number, z: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 48;
      for (let i = 0; i <= steps; i += 1) {
        const x = THREE.MathUtils.lerp(x0, x1, i / steps);
        const sag = Math.abs(Math.sin(((x - x0) / span) * Math.PI)) * sagMax;
        pts.push(new THREE.Vector3(x, yTop - sag, z));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.015, 5, false);
    };
    return [
      makeCable(-21.5, -4.5, 4.25, 2.76, 0.44, 1.08),
      makeCable(4.5, 21.5, 4.25, 2.76, 0.44, 1.08),
      makeCable(-19.5, -6.0, 4.5, 3.52, 0.36, 0.25),
      makeCable(6.0, 19.5, 4.5, 3.52, 0.36, 0.25),
    ];
  }, []);

  // Sculpted oblate ribbed traditional Chinese red lantern geometry
  const lanternGeo = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.036, -0.13),
      new THREE.Vector2(0.1, -0.115),
      new THREE.Vector2(0.145, -0.065),
      new THREE.Vector2(0.158, 0.0),
      new THREE.Vector2(0.145, 0.065),
      new THREE.Vector2(0.1, 0.115),
      new THREE.Vector2(0.036, 0.13),
    ];
    return new THREE.LatheGeometry(profile, 16);
  }, []);
  const lanternCapGeo = useMemo(() => new THREE.CylinderGeometry(0.072, 0.072, 0.034, 10), []);
  const lanternTasselGeo = useMemo(() => new THREE.CylinderGeometry(0.011, 0.028, 0.17, 6), []);
  const lanternHaloGeo = useMemo(() => new THREE.PlaneGeometry(0.92, 0.92), []);
  const postGeo = useMemo(() => new THREE.BoxGeometry(0.045, 0.46, 0.045), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(0.22, 1), []);
  const lanternMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const lanternTopCapRef = useRef<THREE.InstancedMesh | null>(null);
  const lanternBotCapRef = useRef<THREE.InstancedMesh | null>(null);
  const lanternTasselRef = useRef<THREE.InstancedMesh | null>(null);
  const lanternHaloRef = useRef<THREE.InstancedMesh | null>(null);
  const postMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const rockMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const shorelineRocks = useMemo(() => {
    let seed = 7741;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return Array.from({ length: 120 }, (_, i) => ({
      x: -28 + (i / 119) * 56 + (random() - 0.5) * 0.42,
      y: -0.9 + (random() - 0.5) * 0.25,
      z: 2.3 + (random() - 0.5) * 0.68,
      scale: 0.48 + random() * 1.45,
      rotation: random() * Math.PI * 2,
    }));
  }, []);

  // Spaced-out classic side pavilions (no repetitive row of identical houses)
  const pavilions: Array<{ p: [number, number, number]; w: number; h?: number }> = [
    { p: [-14.2, 0, -0.15], w: 3.1, h: 1.18 },
    { p: [14.4, 0, -0.2], w: 3.0, h: 1.16 },
  ];

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const lm = lanternMeshRef.current;
    const pm = postMeshRef.current;
    const rm = rockMeshRef.current;
    const lTop = lanternTopCapRef.current;
    const lBot = lanternBotCapRef.current;
    const lTas = lanternTasselRef.current;
    const lHal = lanternHaloRef.current;
    if (lm) {
      const count = Math.min(lanterns.length, 160);
      for (let i = 0; i < count; i += 1) {
        const pt = lanterns[i];
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pt.s);

        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.updateMatrix();
        lm.setMatrixAt(i, dummy.matrix);

        if (lTop) {
          dummy.position.set(pt.x, pt.y + 0.135 * pt.s, pt.z);
          dummy.updateMatrix();
          lTop.setMatrixAt(i, dummy.matrix);
        }
        if (lBot) {
          dummy.position.set(pt.x, pt.y - 0.135 * pt.s, pt.z);
          dummy.updateMatrix();
          lBot.setMatrixAt(i, dummy.matrix);
        }
        if (lTas) {
          dummy.position.set(pt.x, pt.y - 0.23 * pt.s, pt.z);
          dummy.updateMatrix();
          lTas.setMatrixAt(i, dummy.matrix);
        }
        if (lHal) {
          dummy.position.set(pt.x, pt.y, pt.z + 0.1);
          dummy.updateMatrix();
          lHal.setMatrixAt(i, dummy.matrix);
        }
      }
      lm.count = count;
      lm.instanceMatrix.needsUpdate = true;
      if (lTop) { lTop.count = count; lTop.instanceMatrix.needsUpdate = true; }
      if (lBot) { lBot.count = count; lBot.instanceMatrix.needsUpdate = true; }
      if (lTas) { lTas.count = count; lTas.instanceMatrix.needsUpdate = true; }
      if (lHal) { lHal.count = count; lHal.instanceMatrix.needsUpdate = true; }
    }
    if (pm) {
      let k = 0;
      for (let x = -26; x <= 26; x += 2.6) {
        dummy.position.set(x, -0.1, 2.42);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pm.setMatrixAt(k, dummy.matrix);
        k += 1;
      }
      pm.instanceMatrix.needsUpdate = true;
    }
    if (rm) {
      shorelineRocks.forEach((rock, i) => {
        dummy.position.set(rock.x, rock.y, rock.z);
        dummy.rotation.set(rock.rotation * 0.3, rock.rotation, rock.rotation * 0.2);
        dummy.scale.set(rock.scale * 1.25, rock.scale * 0.58, rock.scale);
        dummy.updateMatrix();
        rm.setMatrixAt(i, dummy.matrix);
        const tint = 0.78 + (i % 5) * 0.045;
        rm.setColorAt(i, new THREE.Color(tint * 1.04, tint * 0.96, tint * 1.02));
      });
      rm.instanceMatrix.needsUpdate = true;
      if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
    }
  }, [lanterns, shorelineRocks]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mistRef.current && !reducedMotion) {
      mistRef.current.position.x = Math.sin(t * 0.045) * 3.2;
    }
  });

  useEffect(() => {
    return () => {
      disposeMats(mats);
      roofGeo.dispose();
      hornGeo.dispose();
      sakuraGeometries.forEach((geo) => {
        geo.bark.dispose();
        geo.foliage.dispose();
      });
      festoonCableGeos.forEach((g) => g.dispose());
      lanternGeo.dispose();
      lanternCapGeo.dispose();
      lanternTasselGeo.dispose();
      lanternHaloGeo.dispose();
      postGeo.dispose();
      rockGeo.dispose();
    };
  }, [
    mats,
    roofGeo,
    hornGeo,
    sakuraGeometries,
    festoonCableGeos,
    lanternGeo,
    lanternCapGeo,
    lanternTasselGeo,
    lanternHaloGeo,
    postGeo,
    rockGeo,
  ]);

  return (
    <group position={[0, -0.75, -13.2]}>
      {/* Embankment wall & cap */}
      <mesh position={[0, -0.05, 1.2]} material={mats.stone}>
        <boxGeometry args={[58, 1.3, 2.4]} />
      </mesh>
      <mesh position={[0, 0.64, 1.15]} material={mats.roofEdge}>
        <boxGeometry args={[58, 0.12, 2.66]} />
      </mesh>
      <mesh position={[0, -1.35, 1.9]} material={mats.bank}>
        <boxGeometry args={[58, 1.5, 1.2]} />
      </mesh>
      <instancedMesh ref={rockMeshRef} args={[rockGeo, mats.rock, shorelineRocks.length]} frustumCulled={false} />

      <Pagoda
        position={[-9.2, 0, -0.5]}
        tiers={5}
        scale={0.96}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
        lanterns={lanterns}
      />
      <Pagoda
        position={[9.8, 0, -0.85]}
        tiers={4}
        scale={0.86}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
        lanterns={lanterns}
      />
      {/* Grand Two-Story Imperial Palace centerpiece directly behind the 3-arch stone bridge */}
      <ImperialPalace position={[0, 0.54, -0.35]} scale={1.06} />

      {/* Varied traditional Chinese riverside architecture flanking the palace */}
      <DoubleEaveHall
        position={[12.8, 0, -0.15]}
        scale={0.94}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
      />
      <DoubleEaveHall
        position={[-18.8, 0, -0.3]}
        scale={0.92}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
      />
      <HexTeaPavilion
        position={[-12.6, 0, 0.2]}
        scale={0.98}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
      />
      <HexTeaPavilion
        position={[19.2, 0, -0.15]}
        scale={0.96}
        mats={mats}
        roofGeo={roofGeo}
        hornGeo={hornGeo}
      />
      {pavilions.map((pv, i) => (
        <Pavilion
          key={i}
          position={pv.p}
          width={pv.w}
          bodyH={pv.h}
          mats={mats}
          roofGeo={roofGeo}
          hornGeo={hornGeo}
          lanterns={lanterns}
        />
      ))}

      {/* Lush, grounded cherry blossom (sakura) grove lining the entire riverside */}
      {SAKURA_GROVE.map((tree, idx) => (
        <SakuraTree
          key={idx}
          x={tree.x}
          z={tree.z}
          scale={tree.scale}
          rotation={tree.rot}
          mats={mats}
          geometry={sakuraGeometries[tree.variant]}
        />
      ))}

      {/* Drifting rose-silver mist band at the foot of the far shore */}
      <mesh ref={mistRef} position={[0, 0.42, 3.0]}>
        <planeGeometry args={[46, 4.8]} />
        <primitive object={mats.mist} attach="material" />
      </mesh>

      {/* Bank lamp posts & glowing lanterns */}
      <instancedMesh
        ref={postMeshRef}
        args={[postGeo, mats.wood, 21]}
        frustumCulled={false}
      />
      {/* Draped overhead catenary cables holding the crimson festival lanterns */}
      {festoonCableGeos.map((g, idx) => (
        <mesh key={`cable-${idx}`} geometry={g} material={mats.cord} />
      ))}
      <instancedMesh
        ref={lanternMeshRef}
        args={[lanternGeo, mats.lantern, 160]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lanternTopCapRef}
        args={[lanternCapGeo, mats.gold, 160]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lanternBotCapRef}
        args={[lanternCapGeo, mats.gold, 160]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lanternTasselRef}
        args={[lanternTasselGeo, mats.lanternTassel, 160]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lanternHaloRef}
        args={[lanternHaloGeo, mats.lanternHalo, 160]}
        frustumCulled={false}
      />
    </group>
  );
}
