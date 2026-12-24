import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const _dummy = new THREE.Object3D();

interface PetalData {
  x: number;
  y: number;
  z: number;
  speedY: number;
  driftX: number;
  phase: number;
  rotSpeed: number;
  scale: number;
}

export function Petals({
  count = 48,
  burst = 0,
  reducedMotion = false,
}: {
  count?: number;
  burst?: number;
  reducedMotion?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const burstRef = useRef(0);

  const petals = useMemo<PetalData[]>(() => {
    const arr: PetalData[] = [];
    for (let i = 0; i < count; i += 1) {
      arr.push({
        x: (Math.random() - 0.5) * 18,
        y: -2 + Math.random() * 11,
        z: -2 + Math.random() * 8.5,
        speedY: 0.25 + Math.random() * 0.42,
        driftX: 0.25 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: 0.5 + Math.random() * 1.4,
        scale: 0.7 + Math.random() * 0.85,
      });
    }
    return arr;
  }, [count]);

  // Cupped plum petal with a softly veined colour gradient baked per-vertex
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.1);
    shape.bezierCurveTo(0.075, -0.075, 0.105, 0.01, 0.072, 0.085);
    shape.quadraticCurveTo(0.04, 0.135, 0.0, 0.118);
    shape.quadraticCurveTo(-0.04, 0.135, -0.072, 0.085);
    shape.bezierCurveTo(-0.105, 0.01, -0.075, -0.075, 0, -0.1);
    const g = new THREE.ShapeGeometry(shape, 6);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const base = new THREE.Color('#FFE1E7');
    const mid = new THREE.Color('#F7A8BD');
    const tip = new THREE.Color('#E47493');
    const vein = new THREE.Color('#FFC2D2');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp((y + 0.1) / 0.22, 0, 1);
      // cup + slight backward curl at the tip
      const z = -0.075 * (x / 0.105) * (x / 0.105) + 0.035 * Math.sin(t * Math.PI) - 0.02 * t * t;
      pos.setZ(i, z);
      c.copy(base).lerp(mid, Math.min(1, t * 1.6));
      if (t > 0.55) c.lerp(tip, (t - 0.55) / 0.45);
      // central vein highlight + fine fan veins
      const fan = Math.abs(Math.sin((x / 0.105) * 9.5 + t * 2.2));
      if (fan > 0.86) c.lerp(vein, 0.32);
      if (Math.abs(x) < 0.006 && y > -0.08) c.lerp(vein, 0.5);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true;
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    if (burst > 0) {
      burstRef.current = 1.6;
    }
  }, [burst]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;
    const speedMult = reducedMotion ? 0.25 : 1 + burstRef.current * 2.1;
    burstRef.current = Math.max(0, burstRef.current - dt * 0.9);

    for (let i = 0; i < petals.length; i += 1) {
      const p = petals[i];
      p.y -= p.speedY * dt * speedMult;
      p.x += Math.sin(t * 0.65 + p.phase) * p.driftX * dt;
      if (p.y < -2.6) {
        p.y = 8.4;
        p.x = (Math.random() - 0.5) * 18;
      }

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(
        t * p.rotSpeed + p.phase,
        t * p.rotSpeed * 0.7 + p.phase,
        Math.sin(t + p.phase) * 0.75,
      );
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geo, mat, count]}
      frustumCulled={false}
    />
  );
}
