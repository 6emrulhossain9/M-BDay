import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createFortuneStickTexture,
  createFortuneTubeTexture,
  createHeroStickTexture,
  refreshFortuneFonts,
} from '@/three/heroTextures';
import { createRadialGlowTexture } from '@/three/textures';

interface FortuneCylinderProps {
  visible: boolean;
  shaking: boolean;
  hasDrawn: boolean;
  reducedMotion: boolean;
  onShake?: () => void;
}

const STICK_OFFSETS: [number, number, number][] = [
  [-0.22, 0.18, 0.05],
  [0.18, 0.22, -0.06],
  [-0.08, -0.2, 0.02],
  [0.24, -0.14, 0.09],
  [-0.26, -0.06, -0.08],
  [0.05, 0.26, -0.04],
  [-0.12, 0.12, 0.1],
  [0.14, 0.06, -0.1],
  [0.02, -0.12, 0.04],
  [0.2, 0.18, 0.06],
];

const STICK_SEEDS = [1, 2, 3, 4];

export function FortuneCylinder(props: FortuneCylinderProps) {
  if (!props.visible) return null;
  return <FortuneCylinderScene {...props} />;
}

function FortuneCylinderScene({
  visible,
  shaking,
  hasDrawn,
  reducedMotion,
  onShake,
}: FortuneCylinderProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const heroStickRef = useRef<THREE.Group | null>(null);
  const stickRefs = useRef<(THREE.Group | null)[]>([]);
  const haloRef = useRef<THREE.Mesh | null>(null);
  const riseRef = useRef(0);
  const hoverRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const tubeTex = useMemo(() => createFortuneTubeTexture(), []);
  const heroTex = useMemo(() => createHeroStickTexture(), []);
  const stickTextures = useMemo(
    () =>
      STICK_SEEDS.map((seed) => ({
        seed,
        tex: createFortuneStickTexture(seed),
      })),
    [],
  );
  const glowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 210, 138, 0.72)', 'rgba(220, 98, 52, 0.34)', 256),
    [],
  );

  const tubeMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: tubeTex,
        bumpMap: tubeTex,
        bumpScale: 0.028,
        color: '#FFFFFF',
        roughness: 0.78,
        metalness: 0.015,
        clearcoat: 0.12,
        clearcoatRoughness: 0.58,
        emissive: '#3A1608',
        emissiveIntensity: 0.07,
      }),
    [tubeTex],
  );
  const capMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#4A0C16',
        roughness: 0.7,
        metalness: 0.06,
        emissive: '#2A060A',
        emissiveIntensity: 0.08,
      }),
    [],
  );
  const innerMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1c0a07', roughness: 0.92, side: THREE.BackSide }), []);
  const bambooRimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#b47d42',
        roughness: 0.62,
        metalness: 0.06,
        emissive: '#38200a',
        emissiveIntensity: 0.08,
      }),
    [],
  );
  const edgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E3C896',
        roughness: 0.68,
        metalness: 0.035,
        emissive: '#4A3418',
        emissiveIntensity: 0.06,
      }),
    [],
  );
  const stickFaceMats = useMemo(
    () =>
      stickTextures.map(
        ({ tex }) =>
          new THREE.MeshStandardMaterial({
            map: tex,
            color: '#FFFFFF',
            roughness: 0.76,
            metalness: 0.005,
            emissive: '#4A2E16',
            emissiveIntensity: 0.06,
          }),
      ),
    [stickTextures],
  );
  const heroFaceMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: heroTex,
        color: '#FFFFFF',
        roughness: 0.7,
        metalness: 0.005,
        emissive: '#5A3418',
        emissiveIntensity: 0.09,
      }),
    [heroTex],
  );
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E8B44C',
        metalness: 0.52,
        roughness: 0.44,
        emissive: '#6B470F',
        emissiveIntensity: 0.1,
      }),
    [],
  );
  const haloMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(1.0, 0.74, 0.44),
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [glowTex],
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.style.cursor = hovered && !shaking && onShake ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, shaking, onShake]);

  useEffect(() => {
    void refreshFortuneFonts(tubeTex, stickTextures, heroTex);
    return () => {
      tubeTex.dispose();
      heroTex.dispose();
      glowTex.dispose();
      stickTextures.forEach(({ tex }) => tex.dispose());
      tubeMat.dispose();
      capMat.dispose();
      innerMat.dispose();
      bambooRimMat.dispose();
      edgeMat.dispose();
      stickFaceMats.forEach((m) => m.dispose());
      heroFaceMat.dispose();
      goldMat.dispose();
      haloMat.dispose();
    };
  }, [
    tubeTex,
    heroTex,
    glowTex,
    stickTextures,
    tubeMat,
    capMat,
    innerMat,
    bambooRimMat,
    edgeMat,
    stickFaceMats,
    heroFaceMat,
    goldMat,
    haloMat,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;

    hoverRef.current = THREE.MathUtils.damp(
      hoverRef.current,
      hovered && !shaking ? 1 : 0,
      6.5,
      dt,
    );

    if (rootRef.current) {
      if (shaking && !reducedMotion) {
        rootRef.current.rotation.z = Math.sin(t * 28) * 0.25;
        rootRef.current.rotation.x = Math.cos(t * 22) * 0.08;
        rootRef.current.position.y = 0.72 + Math.abs(Math.sin(t * 20)) * 0.16;
      } else {
        rootRef.current.rotation.z = THREE.MathUtils.damp(rootRef.current.rotation.z, 0, 6, dt);
        rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, 0, 6, dt);
        rootRef.current.position.y = THREE.MathUtils.damp(
          rootRef.current.position.y,
          0.72 + hoverRef.current * 0.06,
          6,
          dt,
        );
      }
      rootRef.current.rotation.y = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.16;
      rootRef.current.scale.setScalar(1 + hoverRef.current * 0.03);
    }

    // Lively independent per-stick rattle physics inside the hollow tube during shake
    for (let i = 0; i < STICK_OFFSETS.length; i += 1) {
      const stick = stickRefs.current[i];
      if (!stick) continue;
      const [ox, oz, baseTilt] = STICK_OFFSETS[i];
      if (shaking && !reducedMotion) {
        const freq = 22 + (i % 5) * 4.2;
        const bounce = Math.abs(Math.sin(t * freq + i * 1.57)) * (0.3 + (i % 3) * 0.09);
        const jostleX = Math.sin(t * (freq * 0.9) + i * 2.3) * 0.065;
        const jostleZ = Math.cos(t * (freq * 0.85) + i * 1.9) * 0.055;
        stick.position.set(ox + jostleX, 1.06 + bounce, oz + jostleZ);
        stick.rotation.z = -baseTilt + Math.sin(t * 34 + i * 2.1) * 0.17;
        stick.rotation.x = baseTilt * 0.6 + Math.cos(t * 30 + i * 1.7) * 0.14;
      } else {
        stick.position.x = THREE.MathUtils.damp(stick.position.x, ox, 8, dt);
        stick.position.y = THREE.MathUtils.damp(stick.position.y, 1.05, 8, dt);
        stick.position.z = THREE.MathUtils.damp(stick.position.z, oz, 8, dt);
        stick.rotation.z = THREE.MathUtils.damp(stick.rotation.z, -baseTilt, 8, dt);
        stick.rotation.x = THREE.MathUtils.damp(stick.rotation.x, baseTilt * 0.6, 8, dt);
      }
    }

    if (haloRef.current) {
      const hm = haloRef.current.material as THREE.MeshBasicMaterial;
      const pulse = shaking && !reducedMotion ? 0.12 + Math.abs(Math.sin(t * 6.5)) * 0.18 : 0;
      hm.opacity = 0.28 + hoverRef.current * 0.12 + pulse + Math.sin(t * 1.3) * 0.03;
    }

    const targetRise = hasDrawn && !shaking ? 1 : 0;
    riseRef.current = THREE.MathUtils.damp(riseRef.current, targetRise, 3.8, dt);
    if (heroStickRef.current) {
      heroStickRef.current.position.y = 0.8 + riseRef.current * 1.48;
      heroStickRef.current.rotation.z = -riseRef.current * 0.065;
    }
  });

  if (!visible) return null;

  return (
    <group
      ref={rootRef}
      position={[0, 0.72, 2.2]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onShake?.();
      }}
    >
      {/* Soft warm halo behind the cylinder */}
      <mesh ref={haloRef} position={[0, 0.05, -0.55]} material={haloMat} renderOrder={1}>
        <planeGeometry args={[4.2, 4.2]} />
      </mesh>

      {/* Hollow open-topped staved bamboo outer wall (rotated so oval bronze 签 medallion faces front) */}
      <mesh material={tubeMat} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[0.62, 0.56, 2.05, 48, 1, true]} />
      </mesh>

      {/* Hollow inner wall cavity (visible when looking into the open top) */}
      <mesh material={innerMat}>
        <cylinderGeometry args={[0.555, 0.50, 2.02, 40, 1, true]} />
      </mesh>

      {/* Solid bottom base & deep interior floor */}
      <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={capMat}>
        <circleGeometry args={[0.56, 36]} />
      </mesh>
      <mesh position={[0, -0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.51, 32]} />
        <meshBasicMaterial color="#120604" />
      </mesh>

      {/* Clean turned bamboo lip & refined gold trim rings framing the crimson lacquer bands */}
      <mesh position={[0, 1.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={bambooRimMat}>
        <torusGeometry args={[0.618, 0.036, 12, 48]} />
      </mesh>
      <mesh position={[0, 0.995, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[0.622, 0.014, 8, 48]} />
      </mesh>
      <mesh position={[0, 0.628, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[0.6, 0.02, 8, 44]} />
      </mesh>
      <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[0.578, 0.02, 8, 44]} />
      </mesh>
      <mesh position={[0, -1.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[0.565, 0.038, 10, 44]} />
      </mesh>
      <mesh position={[0, -1.075, 0]} material={capMat}>
        <cylinderGeometry args={[0.5, 0.46, 0.09, 32]} />
      </mesh>

      {/* Cluster of inscribed bamboo fortune sticks with independent bounce */}
      {STICK_OFFSETS.map(([ox, oz, tilt], i) => {
        const faceMat = stickFaceMats[i % stickFaceMats.length];
        return (
          <group
            key={i}
            ref={(el) => {
              stickRefs.current[i] = el;
            }}
            position={[ox, 1.05, oz]}
            rotation={[tilt * 0.6, 0, -tilt]}
          >
            <mesh material={[edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]}>
              <boxGeometry args={[0.088, 1.4, 0.032]} />
            </mesh>
            <mesh position={[0, 0.702, 0]} scale={[1, 0.55, 0.42]} material={goldMat}>
              <sphereGeometry args={[0.044, 10, 6]} />
            </mesh>
          </group>
        );
      })}

      {/* The rising 上上签 hero stick */}
      <group ref={heroStickRef} position={[0, 0.8, 0.08]}>
        <mesh material={[edgeMat, edgeMat, edgeMat, edgeMat, heroFaceMat, heroFaceMat]}>
          <boxGeometry args={[0.135, 1.68, 0.048]} />
        </mesh>
        <mesh position={[0, 0.86, 0]} material={goldMat}>
          <sphereGeometry args={[0.066, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.76, 0]} material={goldMat}>
          <torusGeometry args={[0.076, 0.014, 6, 18]} />
        </mesh>
      </group>
    </group>
  );
}
