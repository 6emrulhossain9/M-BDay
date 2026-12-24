import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createBrothTexture, createPorcelainTexture, createRadialGlowTexture } from '@/three/textures';

interface NoodleBowlProps {
  visible: boolean;
  progress: number;
  reducedMotion: boolean;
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

export function NoodleBowl(props: NoodleBowlProps) {
  if (!props.visible) return null;
  return <NoodleBowlScene {...props} />;
}

function NoodleBowlScene({
  visible,
  progress,
  reducedMotion,
}: NoodleBowlProps) {
  const chopsticksRef = useRef<THREE.Group | null>(null);
  const stickARef = useRef<THREE.Group | null>(null);
  const stickBRef = useRef<THREE.Group | null>(null);
  const noodleRef = useRef<THREE.Group | null>(null);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rippleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const smoothProg = useRef(0);
  const lastProg = useRef(0);
  const liftingVel = useRef(0);

  const porcelainTex = useMemo(() => createPorcelainTexture(), []);
  const brothTex = useMemo(() => createBrothTexture(), []);
  const steamTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 246, 234, 0.78)', 'rgba(246, 224, 200, 0.26)'),
    [],
  );

  // Refined wide-flared artisan ceramic ramen/longevity bowl
  const bowlGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.01, -0.7),
      new THREE.Vector2(0.7, -0.7),
      new THREE.Vector2(0.75, -0.52),
      new THREE.Vector2(1.22, -0.24),
      new THREE.Vector2(1.54, 0.28),
      new THREE.Vector2(1.64, 0.64),
      new THREE.Vector2(1.52, 0.65),
      new THREE.Vector2(1.38, 0.28),
      new THREE.Vector2(0.98, -0.2),
      new THREE.Vector2(0.01, -0.32),
    ];
    const geo = new THREE.LatheGeometry(pts, 44);
    const uv = geo.attributes.uv;
    const lastIdx = pts.length - 1;
    const rimIdx = 5;
    for (let j = 0; j <= lastIdx; j += 1) {
      let v: number;
      if (j <= rimIdx) {
        v = j / rimIdx;
      } else {
        v = THREE.MathUtils.clamp(1 - (j - rimIdx) * 0.2, 0, 1);
      }
      for (let i = 0; i <= 44; i += 1) {
        uv.setY(j * 45 + i, v);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }, []);

  // Golden wavy longevity noodle strands lifted up cleanly into the horizontal chopstick tips
  const liftedNoodleGeos = useMemo(
    () =>
      Array.from({ length: 5 }, (_, strand) => {
        const pts: THREE.Vector3[] = [];
        const phase = strand * 0.72;
        const offsetX = (strand - 2) * 0.042;
        const offsetZ = (strand - 2) * 0.022;
        for (let i = 0; i <= 44; i += 1) {
          const t = i / 44;
          const y = 0.04 + t * 1.65;
          const amp = 0.13 * (1 - t * 0.55);
          const x = Math.sin(t * Math.PI * 4.2 + phase) * amp + offsetX;
          const z = Math.cos(t * Math.PI * 3.0 + phase) * 0.055 + offsetZ;
          pts.push(new THREE.Vector3(x, y, z));
        }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 84, 0.027, 8, false);
      }),
    [],
  );

  // Small curled noodle loops clinging directly over the horizontal chopstick tips
  const grippedNoodleGeos = useMemo(
    () =>
      Array.from({ length: 4 }, (_, s) => {
        const xOff = (s - 1.5) * 0.055;
        const pts = [
          new THREE.Vector3(xOff - 0.015, -0.16, -0.055),
          new THREE.Vector3(xOff, 0.035, -0.04),
          new THREE.Vector3(xOff + 0.01, 0.055, 0.01),
          new THREE.Vector3(xOff, 0.025, 0.055),
          new THREE.Vector3(xOff - 0.012, -0.19, 0.045),
        ];
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.026, 7, false);
      }),
    [],
  );

  const noodleNestGeos = useMemo(
    () =>
      Array.from({ length: 9 }, (_, strand) => {
        const pts: THREE.Vector3[] = [];
        const turns = 2.15 + (strand % 3) * 0.34;
        const phase = (strand / 9) * Math.PI * 2;
        for (let i = 0; i <= 56; i += 1) {
          const t = i / 56;
          const a = t * Math.PI * 2 * turns + phase;
          const radius = 0.28 + 0.24 * (0.5 + 0.5 * Math.sin(a * 1.7 + phase));
          pts.push(new THREE.Vector3(
            Math.cos(a) * radius,
            0.36 + 0.018 * Math.sin(a * 2.2 + strand),
            Math.sin(a) * radius,
          ));
        }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.025, 7, false);
      }),
    [],
  );

  const rippleGeo = useMemo(() => new THREE.RingGeometry(0.18, 0.225, 36), []);
  const rippleMats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.MeshBasicMaterial({
            color: '#FFE3AC',
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
      ),
    [],
  );

  const bowlMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: porcelainTex,
        color: '#ffffff',
        roughness: 0.2,
        metalness: 0.08,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.85,
      }),
    [porcelainTex],
  );
  const bowlAccentMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9c2d48',
        roughness: 0.44,
        metalness: 0.12,
        emissive: '#380c18',
        emissiveIntensity: 0.16,
      }),
    [],
  );
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d4af68',
        metalness: 0.56,
        roughness: 0.38,
        emissive: '#6B470F',
        emissiveIntensity: 0.12,
      }),
    [],
  );
  const noodleMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f5dc9e',
        roughness: 0.44,
        clearcoat: 0.18,
        clearcoatRoughness: 0.48,
        emissive: '#6e4c14',
        emissiveIntensity: 0.06,
      }),
    [],
  );
  const brothMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: brothTex,
        bumpMap: brothTex,
        bumpScale: 0.022,
        color: '#FFFFFF',
        roughness: 0.32,
        metalness: 0,
        clearcoat: 0.26,
        clearcoatRoughness: 0.4,
      }),
    [brothTex],
  );
  const woodMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#4e271b',
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.2,
        clearcoatRoughness: 0.45,
      }),
    [],
  );

  const toppings = useMemo(() => {
    const rng = makeRng(3131);
    const scatter = (n: number, rMin: number, rMax: number, clearX: number) => {
      const out: Array<{ x: number; z: number; rot: number; s: number }> = [];
      let guard = 0;
      while (out.length < n && guard < 400) {
        guard += 1;
        const a = rng() * Math.PI * 2;
        const r = rMin + Math.sqrt(rng()) * (rMax - rMin);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.abs(x) < clearX && z > -0.25) continue;
        out.push({ x, z, rot: rng() * Math.PI * 2, s: 0.72 + rng() * 0.72 });
      }
      return out;
    };
    return {
      // Generous chopped green spring onion rings (onion kuchi)
      scallions: scatter(24, 0.36, 1.16, 0.32),
      // Crisp sliced red/white onion rings floating alongside the egg
      onionSlices: [
        { x: -0.22, z: 0.76, rot: 0.3, s: 1.05 },
        { x: 0.26, z: 0.84, rot: 1.1, s: 0.92 },
        { x: -0.96, z: 0.26, rot: -0.4, s: 0.96 },
        { x: 0.94, z: 0.14, rot: 0.8, s: 0.88 },
      ],
      chili: scatter(10, 0.36, 1.08, 0.3),
      sesame: scatter(18, 0.34, 1.14, 0.26),
      greens: [
        { x: -0.94, z: -0.34, rot: 1.05, s: 1.04 },
        { x: 0.9, z: -0.44, rot: -0.62, s: 1.12 },
        { x: 0.04, z: -1.04, rot: 0.18, s: 0.92 },
      ],
      eggs: [
        { x: -0.62, z: 0.44, rot: 0.38, s: 1.06 },
        { x: 0.66, z: 0.4, rot: -0.48, s: 1.0 },
      ],
    };
  }, []);

  const toppingMats = useMemo(
    () => ({
      scallionDark: new THREE.MeshStandardMaterial({
        color: '#3f9634',
        roughness: 0.46,
        emissive: '#163a10',
        emissiveIntensity: 0.08,
      }),
      scallionLight: new THREE.MeshStandardMaterial({
        color: '#a8dc74',
        roughness: 0.46,
        emissive: '#35561c',
        emissiveIntensity: 0.08,
      }),
      onionOuter: new THREE.MeshStandardMaterial({
        color: '#b85a7a',
        roughness: 0.38,
        emissive: '#421428',
        emissiveIntensity: 0.08,
      }),
      onionInner: new THREE.MeshStandardMaterial({
        color: '#f8edf2',
        roughness: 0.35,
        emissive: '#4c3e44',
        emissiveIntensity: 0.06,
      }),
      chili: new THREE.MeshStandardMaterial({
        color: '#C0431D',
        roughness: 0.24,
        metalness: 0.05,
        emissive: '#5E1806',
        emissiveIntensity: 0.08,
        transparent: true,
        opacity: 0.9,
      }),
      sesame: new THREE.MeshStandardMaterial({
        color: '#FFF1D2',
        roughness: 0.42,
        emissive: '#6B5530',
        emissiveIntensity: 0.2,
      }),
      leaf: new THREE.MeshStandardMaterial({
        color: '#2F7F38',
        roughness: 0.48,
        emissive: '#112E14',
        emissiveIntensity: 0.07,
      }),
      leafLight: new THREE.MeshStandardMaterial({
        color: '#7CB25A',
        roughness: 0.48,
        emissive: '#2A4118',
        emissiveIntensity: 0.07,
      }),
      eggRim: new THREE.MeshStandardMaterial({
        color: '#d8b482',
        roughness: 0.34,
        emissive: '#4c3518',
        emissiveIntensity: 0.05,
      }),
      eggWhite: new THREE.MeshPhysicalMaterial({
        color: '#FFFDF7',
        roughness: 0.22,
        clearcoat: 0.35,
        clearcoatRoughness: 0.24,
        emissive: '#4B4232',
        emissiveIntensity: 0.05,
      }),
      yolkOuter: new THREE.MeshPhysicalMaterial({
        color: '#f48c16',
        roughness: 0.24,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
        emissive: '#8c4200',
        emissiveIntensity: 0.12,
      }),
      yolkCore: new THREE.MeshPhysicalMaterial({
        color: '#ffb62b',
        roughness: 0.18,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        emissive: '#a65400',
        emissiveIntensity: 0.16,
      }),
      narutoWhite: new THREE.MeshStandardMaterial({
        color: '#fff9f2',
        roughness: 0.45,
      }),
      narutoPink: new THREE.MeshStandardMaterial({
        color: '#f2789b',
        roughness: 0.42,
        emissive: '#5c182c',
        emissiveIntensity: 0.1,
      }),
      shiitakeCap: new THREE.MeshStandardMaterial({
        color: '#4e2f1e',
        roughness: 0.52,
        emissive: '#1e1008',
        emissiveIntensity: 0.08,
      }),
      shiitakeGill: new THREE.MeshStandardMaterial({
        color: '#e8d7bc',
        roughness: 0.65,
      }),
    }),
    [],
  );

  const toppingGeos = useMemo(
    () => ({
      scallion: new THREE.TorusGeometry(0.052, 0.022, 6, 14),
      onionOuter: new THREE.TorusGeometry(0.115, 0.018, 8, 22),
      onionInner: new THREE.TorusGeometry(0.074, 0.014, 8, 18),
      chili: new THREE.CircleGeometry(0.048, 12),
      sesame: new THREE.SphereGeometry(0.024, 6, 5),
      leaf: new THREE.SphereGeometry(0.26, 12, 8),
      eggWhite: new THREE.SphereGeometry(0.22, 20, 14),
      yolk: new THREE.SphereGeometry(0.115, 16, 12),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      porcelainTex.dispose();
      brothTex.dispose();
      steamTex.dispose();
      bowlGeo.dispose();
      rippleGeo.dispose();
      rippleMats.forEach((m) => m.dispose());
      liftedNoodleGeos.forEach((geo) => geo.dispose());
      grippedNoodleGeos.forEach((geo) => geo.dispose());
      noodleNestGeos.forEach((geo) => geo.dispose());
      bowlMat.dispose();
      bowlAccentMat.dispose();
      goldMat.dispose();
      noodleMat.dispose();
      brothMat.dispose();
      woodMat.dispose();
      Object.values(toppingMats).forEach((m) => m.dispose());
      Object.values(toppingGeos).forEach((g) => g.dispose());
    };
  }, [
    porcelainTex,
    brothTex,
    steamTex,
    bowlGeo,
    rippleGeo,
    rippleMats,
    liftedNoodleGeos,
    grippedNoodleGeos,
    noodleNestGeos,
    bowlMat,
    bowlAccentMat,
    goldMat,
    noodleMat,
    brothMat,
    woodMat,
    toppingMats,
    toppingGeos,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.06, delta);
    smoothProg.current = THREE.MathUtils.damp(
      smoothProg.current,
      progress,
      5.2,
      dt,
    );
    const vel = Math.abs(smoothProg.current - lastProg.current) / Math.max(0.008, dt);
    lastProg.current = smoothProg.current;
    liftingVel.current = THREE.MathUtils.damp(
      liftingVel.current,
      Math.min(1, vel * 2.4),
      5.0,
      dt,
    );

    const t = state.clock.elapsedTime;
    const noodleScaleY = 0.22 + smoothProg.current * 0.88;
    const liftedTipY = 0.26 + noodleScaleY * 1.66;

    noodleMat.emissiveIntensity = 0.06 + smoothProg.current * 0.16;

    // Horizontal chopsticks positioned cleanly across the bowl so the ENTIRE chopstick pair is visible
    if (chopsticksRef.current) {
      chopsticksRef.current.position.y = liftedTipY;
      chopsticksRef.current.rotation.z =
        0.14 + (reducedMotion ? 0 : Math.sin(t * 0.9) * 0.018) + smoothProg.current * 0.08;
    }

    // Organic gentle pinch around the lifted noodles
    const pinch = 0.014 * (1 - liftingVel.current * 0.6);
    if (stickARef.current) {
      stickARef.current.position.z = -0.036 - pinch;
    }
    if (stickBRef.current) {
      stickBRef.current.position.z = 0.036 + pinch;
    }

    if (noodleRef.current) {
      noodleRef.current.scale.y = noodleScaleY;
    }

    for (let i = 0; i < rippleRefs.current.length; i += 1) {
      const rp = rippleRefs.current[i];
      if (!rp) continue;
      const cycle = (t * (reducedMotion ? 0.22 : 0.62) + i / 3) % 1;
      const scale = 0.75 + cycle * 4.2;
      rp.scale.setScalar(scale);
      const activeAmp = 0.06 + liftingVel.current * 0.24;
      rippleMats[i].opacity = Math.sin(cycle * Math.PI) * activeAmp * (1 - cycle * 0.45);
    }

    for (let i = 0; i < steamRefs.current.length; i += 1) {
      const s = steamRefs.current[i];
      if (!s) continue;
      const cycle = ((t * (reducedMotion ? 0.15 : 0.34) + i * 0.25) % 1);
      s.position.y = 0.78 + cycle * 2.2;
      s.position.x =
        Math.sin(t * 0.85 + i * 1.7) * 0.24 + (i - 1.5) * 0.3;
      const mat = s.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * (0.24 + liftingVel.current * 0.12);
      s.scale.setScalar(0.68 + cycle * 0.98);
    }
  });

  if (!visible) return null;

  return (
    <group position={[0, 0.22, 2.2]}>
      {/* Artisan ceramic longevity bowl with sakura-crimson & gold rim trim */}
      <mesh geometry={bowlGeo} material={bowlMat} />
      <mesh position={[0, 0.64, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[1.58, 0.048, 12, 56]} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} material={bowlAccentMat}>
        <torusGeometry args={[1.585, 0.032, 8, 56]} />
      </mesh>
      <mesh position={[0, 0.61, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[1.48, 0.016, 8, 48]} />
      </mesh>
      <mesh position={[0, -0.71, 0]} material={goldMat}>
        <torusGeometry args={[0.68, 0.028, 8, 36]} />
      </mesh>

      {/* Rich glossy broth surface + live ripple rings */}
      <mesh position={[0, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]} material={brothMat}>
        <circleGeometry args={[1.44, 48]} />
      </mesh>
      <mesh position={[0, 0.325, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.425, 0.018, 6, 48]} />
        <meshBasicMaterial color="#5B2E10" transparent opacity={0.5} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={`ripple-${i}`}
          ref={(el) => {
            rippleRefs.current[i] = el;
          }}
          geometry={rippleGeo}
          material={rippleMats[i]}
          position={[0, 0.332 + i * 0.0005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      ))}

      {/* Hand-pulled golden noodle nest in the broth */}
      {noodleNestGeos.map((geo, i) => (
        <mesh key={`nest-${i}`} geometry={geo} material={noodleMat} />
      ))}

      {/* Fresh bok choy leaves */}
      {toppings.greens.map((g, i) => (
        <group key={`g${i}`} position={[g.x, 0.345, g.z]} rotation={[0, g.rot, 0]} scale={g.s}>
          <mesh geometry={toppingGeos.leaf} material={toppingMats.leaf} scale={[0.82, 0.16, 1.5]} />
          <mesh
            geometry={toppingGeos.leaf}
            material={toppingMats.leafLight}
            position={[0, 0.028, 0.02]}
            scale={[0.24, 0.1, 1.32]}
          />
        </group>
      ))}

      {/* Detailed halved soft-boiled seasoned eggs (ajitsuke tamago) */}
      {toppings.eggs.map((e, i) => (
        <group key={`e${i}`} position={[e.x, 0.355, e.z]} rotation={[0, e.rot, 0]} scale={e.s}>
          {/* Seasoned outer rim */}
          <mesh geometry={toppingGeos.eggWhite} material={toppingMats.eggRim} scale={[1.22, 0.42, 1.5]} />
          {/* Creamy glossy egg white */}
          <mesh
            geometry={toppingGeos.eggWhite}
            material={toppingMats.eggWhite}
            position={[0, 0.016, 0]}
            scale={[1.14, 0.44, 1.42]}
          />
          {/* Jammy amber-orange outer yolk */}
          <mesh
            geometry={toppingGeos.yolk}
            material={toppingMats.yolkOuter}
            position={[0.01, 0.072, 0.03]}
            scale={[1.12, 0.44, 1.15]}
          />
          {/* Rich molten golden yolk center */}
          <mesh
            geometry={toppingGeos.yolk}
            material={toppingMats.yolkCore}
            position={[0.01, 0.095, 0.03]}
            scale={[0.72, 0.34, 0.75]}
          />
          {/* Glossy yolk specular dot */}
          <mesh position={[-0.025, 0.132, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.028, 10]} />
            <meshBasicMaterial color="#FFF3C4" transparent opacity={0.85} />
          </mesh>
        </group>
      ))}

      {/* 3 Pink-swirl narutomaki fish cake slices neatly spaced along the outer broth rim */}
      {[
        { pos: [-0.22, 0.348, 0.88] as [number, number, number], rot: [0.04, 0.4, 0.03] as [number, number, number], s: 0.74 },
        { pos: [0.26, 0.348, 0.9] as [number, number, number], rot: [0.03, -0.5, -0.03] as [number, number, number], s: 0.72 },
        { pos: [1.02, 0.348, 0.12] as [number, number, number], rot: [0.04, 0.9, 0.02] as [number, number, number], s: 0.68 },
      ].map((n, idx) => (
        <group key={`naruto-${idx}`} position={n.pos} rotation={n.rot} scale={n.s}>
          <mesh material={toppingMats.narutoWhite}>
            <cylinderGeometry args={[0.2, 0.2, 0.048, 20]} />
          </mesh>
          <mesh position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]} material={toppingMats.narutoPink}>
            <torusGeometry args={[0.115, 0.022, 6, 20]} />
          </mesh>
          <mesh position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]} material={toppingMats.narutoPink}>
            <torusGeometry args={[0.05, 0.017, 6, 16]} />
          </mesh>
        </group>
      ))}

      {/* 2 Sliced savory shiitake mushrooms tucked cleanly along the rear broth rim */}
      {[
        { pos: [-0.56, 0.35, -0.78] as [number, number, number], rot: [0.14, 0.45, -0.12] as [number, number, number], s: 0.88 },
        { pos: [0.58, 0.35, -0.74] as [number, number, number], rot: [0.12, -0.6, 0.14] as [number, number, number], s: 0.84 },
      ].map((m, idx) => (
        <group key={`shiitake-${idx}`} position={m.pos} rotation={m.rot} scale={m.s}>
          <mesh position={[0, 0.05, 0]} scale={[1.15, 0.48, 0.95]} material={toppingMats.shiitakeCap}>
            <sphereGeometry args={[0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          </mesh>
          <mesh position={[0, 0.02, 0]} material={toppingMats.shiitakeGill}>
            <cylinderGeometry args={[0.2, 0.16, 0.04, 14]} />
          </mesh>
          <mesh position={[0, -0.02, 0.04]} material={toppingMats.shiitakeGill}>
            <cylinderGeometry args={[0.06, 0.075, 0.09, 10]} />
          </mesh>
        </group>
      ))}

      {/* Sliced red/white onion rings floating beside the eggs */}
      {toppings.onionSlices.map((o, i) => (
        <group key={`onion-${i}`} position={[o.x, 0.345, o.z]} rotation={[0, o.rot, 0]} scale={o.s}>
          <mesh
            geometry={toppingGeos.onionOuter}
            material={toppingMats.onionOuter}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <mesh
            geometry={toppingGeos.onionInner}
            material={toppingMats.onionInner}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>
      ))}

      {/* Chopped green spring onion (scallion kuchi), chili oil & toasted sesame */}
      {toppings.scallions.map((p, i) => (
        <mesh
          key={`s${i}`}
          geometry={toppingGeos.scallion}
          material={i % 3 === 0 ? toppingMats.scallionLight : toppingMats.scallionDark}
          position={[p.x, 0.342, p.z]}
          rotation={[Math.PI / 2, 0, p.rot]}
          scale={p.s}
        />
      ))}
      {toppings.chili.map((p, i) => (
        <mesh
          key={`c${i}`}
          geometry={toppingGeos.chili}
          material={toppingMats.chili}
          position={[p.x, 0.333 + i * 0.0004, p.z]}
          rotation={[-Math.PI / 2, 0, p.rot]}
          scale={p.s * (0.85 + (i % 4) * 0.16)}
        />
      ))}
      {toppings.sesame.map((p, i) => (
        <mesh
          key={`ss${i}`}
          geometry={toppingGeos.sesame}
          material={toppingMats.sesame}
          position={[p.x, 0.338, p.z]}
          rotation={[0, p.rot, 0]}
          scale={[1.25, 0.5, 0.72]}
        />
      ))}

      {/* Rising golden longevity noodle strands */}
      <group ref={noodleRef} position={[0, 0.26, 0]}>
        {liftedNoodleGeos.map((geo, i) => (
          <mesh key={`lift-${i}`} geometry={geo} material={noodleMat} />
        ))}
      </group>

      {/* Horizontal lacquered chopsticks with gold inlays gripping & lifting the noodles */}
      <group ref={chopsticksRef} position={[0, 1.35, 0.04]} rotation={[0.04, -0.14, 0.14]}>
        {/* Noodles draped directly across the horizontal chopstick tips */}
        {grippedNoodleGeos.map((geo, i) => (
          <mesh key={`grip-${i}`} geometry={geo} material={noodleMat} />
        ))}

        {/* Stick A (rear): extending horizontally from tip at x=-0.22 to handle at x=+2.28 */}
        <group ref={stickARef} position={[0.98, 0.015, -0.045]} rotation={[0, 0, Math.PI / 2 - 0.03]}>
          <mesh material={woodMat}>
            <cylinderGeometry args={[0.022, 0.046, 2.55, 12]} />
          </mesh>
          <mesh position={[0, -1.16, 0]} material={goldMat}>
            <cylinderGeometry args={[0.044, 0.048, 0.22, 12]} />
          </mesh>
          <mesh position={[0, 0.96, 0]} material={goldMat}>
            <cylinderGeometry args={[0.026, 0.028, 0.07, 12]} />
          </mesh>
        </group>

        {/* Stick B (front): gently angled for a natural chopstick grip */}
        <group ref={stickBRef} position={[0.98, -0.025, 0.045]} rotation={[0, 0, Math.PI / 2 + 0.028]}>
          <mesh material={woodMat}>
            <cylinderGeometry args={[0.022, 0.046, 2.55, 12]} />
          </mesh>
          <mesh position={[0, -1.16, 0]} material={goldMat}>
            <cylinderGeometry args={[0.044, 0.048, 0.22, 12]} />
          </mesh>
          <mesh position={[0, 0.96, 0]} material={goldMat}>
            <cylinderGeometry args={[0.026, 0.028, 0.07, 12]} />
          </mesh>
        </group>
      </group>

      {/* Soft feathered rising steam wisps */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            steamRefs.current[i] = el;
          }}
          position={[(i - 1.5) * 0.3, 1.0, 0]}
          renderOrder={4}
        >
          <planeGeometry args={[1.05, 1.45]} />
          <meshBasicMaterial
            map={steamTex}
            transparent
            opacity={0.24}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
}
