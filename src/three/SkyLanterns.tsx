import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRadialGlowTexture } from '@/three/textures';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface SkyLanternItem {
  x: number;
  y: number;
  z: number;
  speedY: number;
  swayPhase: number;
  scale: number;
  tint: number;
  drift: number;
}

export function SkyLanterns({
  count = 96,
  finaleMode = false,
  reducedMotion = false,
}: {
  count?: number;
  finaleMode?: boolean;
  reducedMotion?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const flameRef = useRef<THREE.InstancedMesh | null>(null);

  const items = useMemo<SkyLanternItem[]>(() => {
    let seed = 6037;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const arr: SkyLanternItem[] = [];
    for (let i = 0; i < count; i += 1) {
      arr.push({
        x: (random() - 0.5) * 36,
        y: -1.5 + random() * 19,
        z: -5.5 - random() * 22,
        speedY: 0.17 + random() * 0.24,
        swayPhase: random() * Math.PI * 2,
        scale: 0.15 + random() * 0.2,
        tint: random(),
        drift: 0.65 + random() * 0.72,
      });
    }
    return arr;
  }, [count]);

  // Rounded Kongming lantern with hot glowing core-to-paper vertical heat gradient
  const geo = useMemo(() => {
    // Classic tapered hexagonal Kongming paper sky lantern (wider top, narrower glowing rim)
    const pts = [
      new THREE.Vector2(0.02, -0.5),
      new THREE.Vector2(0.24, -0.48),
      new THREE.Vector2(0.3, -0.22),
      new THREE.Vector2(0.42, 0.14),
      new THREE.Vector2(0.46, 0.36),
      new THREE.Vector2(0.34, 0.52),
      new THREE.Vector2(0.02, 0.56),
    ];
    const lathe = new THREE.LatheGeometry(pts, 6);
    const pos = lathe.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const rim = new THREE.Color('#6b3b22');
    const flameGlow = new THREE.Color('#ffda86');
    const belly = new THREE.Color('#f0a256');
    const top = new THREE.Color('#c97a3e');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp((y + 0.47) / 1.04, 0, 1);
      if (t < 0.14) c.copy(rim).lerp(flameGlow, t / 0.14);
      else if (t < 0.46) c.copy(flameGlow).lerp(belly, (t - 0.14) / 0.32);
      else c.copy(belly).lerp(top, (t - 0.46) / 0.54);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    lathe.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return lathe;
  }, []);

  const flameGeo = useMemo(() => new THREE.PlaneGeometry(1.75, 1.75), []);
  const glowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 232, 166, 0.95)', 'rgba(255, 134, 48, 0.48)', 128),
    [],
  );

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        emissive: '#e88232',
        emissiveIntensity: 0.72,
        roughness: 0.72,
        metalness: 0,
        toneMapped: false,
      }),
    [],
  );

  const flameMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(1.45, 0.92, 0.42),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [glowTex],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      _color.setRGB(0.92 + it.tint * 0.14, 0.78 + it.tint * 0.18, 0.56 + (1 - it.tint) * 0.18);
      mesh.setColorAt(i, _color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  useEffect(() => {
    return () => {
      geo.dispose();
      flameGeo.dispose();
      glowTex.dispose();
      mat.dispose();
      flameMat.dispose();
    };
  }, [geo, flameGeo, glowTex, mat, flameMat]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const flames = flameRef.current;
    if (!mesh || !flames) return;
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;
    const activeLimit = finaleMode ? count : Math.min(count, 24);
    const speedMult = reducedMotion ? 0.16 : finaleMode ? 1.2 : 0.72;

    // Lanterns glow noticeably warmer and brighter in the Finale festival sky
    const targetEmissive = finaleMode ? 1.38 : 0.76;
    mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, targetEmissive, 2.2, dt);
    const targetHaloOp = finaleMode ? 0.62 : 0.34;
    flameMat.opacity = THREE.MathUtils.damp(flameMat.opacity, targetHaloOp, 2.2, dt);

    for (let i = 0; i < count; i += 1) {
      const it = items[i];
      if (i >= activeLimit) {
        _dummy.position.set(0, -40, -30);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        flames.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      it.y += it.speedY * dt * speedMult;
      const swayX = Math.sin(t * 0.32 * it.drift + it.swayPhase) * 0.34;
      const bob = Math.sin(t * 0.72 + it.swayPhase * 1.7) * 0.085;
      if (it.y > 17.0) {
        it.y = -2.2;
        it.x = (Math.random() - 0.5) * 36;
      }

      const flicker = reducedMotion ? 1 : 1 + Math.sin(t * 3.4 + it.swayPhase * 4.2) * 0.06;
      const px = it.x + swayX;
      const py = it.y + bob;

      _dummy.position.set(px, py, it.z);
      _dummy.rotation.set(
        Math.sin(t * 0.5 + it.swayPhase) * 0.05,
        it.swayPhase,
        Math.sin(t * 0.5 + it.swayPhase) * 0.09,
      );
      _dummy.scale.setScalar(it.scale * flicker);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      // Matching warm flame glow halo centered on the lower lantern belly
      _dummy.position.set(px, py - it.scale * 0.12, it.z + 0.05);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(it.scale * (finaleMode ? 1.48 : 1.15) * flicker);
      _dummy.updateMatrix();
      flames.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    flames.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[geo, mat, count]} frustumCulled={false} />
      <instancedMesh ref={flameRef} args={[flameGeo, flameMat, count]} frustumCulled={false} />
    </group>
  );
}
