import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const _dummy = new THREE.Object3D();

interface FireflySpec {
  x: number;
  y: number;
  z: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  baseScale: number;
}

export function Fireflies({
  count = 26,
  darkness = 0,
  reducedMotion = false,
}: {
  count?: number;
  darkness?: number;
  reducedMotion?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  const items = useMemo<FireflySpec[]>(() => {
    let seed = 12292026;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return Array.from({ length: count }, () => ({
      x: (rnd() - 0.5) * 18,
      y: -1.15 + rnd() * 2.9,
      z: -8.5 + rnd() * 10.5,
      ampX: 0.35 + rnd() * 0.65,
      ampY: 0.14 + rnd() * 0.28,
      speed: 0.35 + rnd() * 0.55,
      phase: rnd() * Math.PI * 2,
      baseScale: 0.024 + rnd() * 0.022,
    }));
  }, [count]);

  const geo = useMemo(() => new THREE.SphereGeometry(1, 6, 6), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 1.15, 0.52),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const vis = 1 - THREE.MathUtils.clamp(darkness * 0.8, 0, 0.85);
    mat.opacity = 0.82 * vis;

    for (let i = 0; i < items.length; i += 1) {
      const f = items[i];
      const px = f.x + Math.sin(t * f.speed + f.phase) * f.ampX;
      const py = f.y + Math.cos(t * f.speed * 1.2 + f.phase * 1.3) * f.ampY;
      const blink = reducedMotion
        ? 0.75
        : Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + f.speed) + f.phase * 3.0), 2.4);
      _dummy.position.set(px, py, f.z);
      _dummy.scale.setScalar(f.baseScale * (0.25 + blink * 0.95));
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, count]} frustumCulled={false} />;
}
