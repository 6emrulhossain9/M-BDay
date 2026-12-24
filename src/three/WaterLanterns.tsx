import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _dummy = new THREE.Object3D();

interface WaterLanternSpec {
  x: number;
  z: number;
  speedX: number;
  phase: number;
  scale: number;
}

/**
 * Glowing layered pink lotus water lanterns (荷花灯) resting on dark-green lily pads
 * with warm golden candle cores and soft amber-pink water glow halos beneath.
 */
export function WaterLanterns({
  count = 26,
  darkness = 0,
  reducedMotion = false,
}: {
  count?: number;
  darkness?: number;
  reducedMotion?: boolean;
}) {
  const petalMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const coreMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const padMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const items = useMemo<WaterLanternSpec[]>(() => {
    let seed = 29122026;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return Array.from({ length: count }, (_, i) => {
      // Cluster naturally across the foreground right/left and through the 3 bridge arches
      const band = i % 3;
      const x =
        band === 0
          ? -12.5 + (i / Math.max(1, count - 1)) * 25 + (rnd() - 0.5) * 2.4
          : band === 1
            ? -8.5 + rnd() * 17
            : (rnd() > 0.5 ? 1 : -1) * (3.2 + rnd() * 8.5);
      const z = band === 1 ? -9.2 + rnd() * 3.8 : -5.8 + rnd() * 7.2;
      return {
        x,
        z,
        speedX: 0.055 + rnd() * 0.075,
        phase: rnd() * Math.PI * 2,
        scale: 0.24 + rnd() * 0.16,
      };
    });
  }, [count]);

  // Double-layer 16-petal glowing pink lotus blossom cup
  const lotusGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    // Outer ring of 8 wide open petals
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2;
      const p = new THREE.SphereGeometry(0.46, 8, 6);
      p.scale(0.58, 0.92, 0.2);
      p.rotateX(-0.72);
      p.translate(0, 0.16, 0.36);
      p.rotateY(ang);
      parts.push(p);
    }
    // Inner ring of 8 upright cupped petals
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const p = new THREE.SphereGeometry(0.35, 7, 6);
      p.scale(0.52, 0.88, 0.18);
      p.rotateX(-0.38);
      p.translate(0, 0.22, 0.22);
      p.rotateY(ang);
      parts.push(p);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) throw new Error('water lantern merge failed');
    return merged;
  }, []);

  const padGeo = useMemo(() => new THREE.CylinderGeometry(0.68, 0.65, 0.03, 14), []);
  const coreGeo = useMemo(() => new THREE.SphereGeometry(0.19, 8, 8), []);

  const lotusMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffc6d6',
        emissive: '#ff7096',
        emissiveIntensity: 0.95,
        roughness: 0.45,
        metalness: 0.02,
        toneMapped: false,
      }),
    [],
  );

  const padMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#203c2a',
        emissive: '#0c1c12',
        emissiveIntensity: 0.2,
        roughness: 0.82,
        metalness: 0.02,
      }),
    [],
  );

  const coreMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.95, 1.38, 0.58),
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      lotusGeo.dispose();
      padGeo.dispose();
      coreGeo.dispose();
      lotusMat.dispose();
      padMat.dispose();
      coreMat.dispose();
    };
  }, [lotusGeo, padGeo, coreGeo, lotusMat, padMat, coreMat]);

  useFrame((state, delta) => {
    const pm = petalMeshRef.current;
    const cm = coreMeshRef.current;
    const lm = padMeshRef.current;
    if (!pm || !cm || !lm) return;
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;
    const dim = 1 - THREE.MathUtils.clamp(darkness * 0.65, 0, 0.65);
    lotusMat.emissiveIntensity = 0.95 * dim;

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      if (!reducedMotion) {
        it.x += it.speedX * dt;
        if (it.x > 15.5) it.x = -15.5;
      }
      const bob = reducedMotion ? 0 : Math.sin(t * 1.45 + it.phase) * 0.022;
      const tilt = reducedMotion ? 0 : Math.sin(t * 1.1 + it.phase * 1.3) * 0.07;

      _dummy.position.set(it.x, -1.71 + bob, it.z);
      _dummy.rotation.set(tilt * 0.4, it.phase + t * 0.06, tilt * 0.7);
      _dummy.scale.setScalar(it.scale);
      _dummy.updateMatrix();
      lm.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(it.x, -1.68 + bob, it.z);
      _dummy.rotation.set(tilt * 0.5, it.phase + t * 0.08, tilt);
      _dummy.scale.setScalar(it.scale);
      _dummy.updateMatrix();
      pm.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(it.x, -1.62 + bob, it.z);
      const flick = reducedMotion ? 1 : 0.92 + Math.sin(t * 5.2 + it.phase * 2.7) * 0.08;
      _dummy.scale.setScalar(it.scale * flick * dim);
      _dummy.updateMatrix();
      cm.setMatrixAt(i, _dummy.matrix);
    }
    lm.instanceMatrix.needsUpdate = true;
    pm.instanceMatrix.needsUpdate = true;
    cm.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={padMeshRef} args={[padGeo, padMat, count]} frustumCulled={false} />
      <instancedMesh ref={petalMeshRef} args={[lotusGeo, lotusMat, count]} frustumCulled={false} />
      <instancedMesh ref={coreMeshRef} args={[coreGeo, coreMat, count]} frustumCulled={false} />
    </group>
  );
}
