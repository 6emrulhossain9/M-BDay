import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Candles } from '@/three/Candles';
import {
  createCakePlaqueTexture,
  refreshCakePlaqueFont,
} from '@/three/textures';
import { createCakePlateTexture, createIvoryTierTexture } from '@/three/heroTextures';
import { config } from '@/config';

interface CakeProps {
  visible: boolean;
  candlesLit: boolean[];
  blowIntensity: number;
  reducedMotion: boolean;
  onTapCandle: (index: number) => void;
}

export function Cake(props: CakeProps) {
  if (!props.visible) return null;
  return <CakeScene {...props} />;
}

/** 3D Sculpted 5-petal pink sakura blossom ornament for the cake */
function CakeSakuraFlower({
  position,
  rotation,
  scale = 1,
  petalMat,
  centerMat,
  goldMat,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
  petalMat: THREE.Material;
  centerMat: THREE.Material;
  goldMat: THREE.Material;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {[0, 1, 2, 3, 4].map((p) => {
        const a = (p / 5) * Math.PI * 2;
        return (
          <mesh
            key={p}
            position={[Math.cos(a) * 0.11, 0.015, Math.sin(a) * 0.11]}
            rotation={[0.22 * Math.sin(a), -a, -0.22 * Math.cos(a)]}
            scale={[1.15, 0.36, 0.85]}
            material={petalMat}
          >
            <sphereGeometry args={[0.095, 10, 8]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.032, 0]} scale={[1, 0.55, 1]} material={centerMat}>
        <sphereGeometry args={[0.048, 8, 6]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((s) => {
        const a = (s / 5) * Math.PI * 2 + 0.3;
        return (
          <mesh
            key={`st-${s}`}
            position={[Math.cos(a) * 0.055, 0.052, Math.sin(a) * 0.055]}
            material={goldMat}
          >
            <sphereGeometry args={[0.014, 6, 6]} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Artisanal two-tier blush-pink & ivory ombre buttercream birthday cake (matching image_54401f.jpg):
 * ornate vintage ivory-and-gold scrolled porcelain plate, piped blush buttercream shell borders
 * on all 4 rims, edible gold-leaf flakes, 3D sculpted pink cherry blossoms, crimson-gold nameplate,
 * and 6 slender pastel striped candles.
 */
function CakeScene({
  visible,
  candlesLit,
  blowIntensity,
  reducedMotion,
  onTapCandle,
}: CakeProps) {
  const lightRef = useRef<THREE.PointLight | null>(null);
  const pipingRef = useRef<THREE.InstancedMesh | null>(null);
  const plaqueTex = useMemo(() => createCakePlaqueTexture(config.name), []);
  const ombreTex = useMemo(() => createIvoryTierTexture(), []);
  const plateTex = useMemo(() => createCakePlateTexture(), []);

  // Blush-pink to creamy-ivory ombre buttercream frosting with edible gold leaf
  const tierMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: ombreTex,
        color: '#ffffff',
        bumpMap: ombreTex,
        bumpScale: 0.018,
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.14,
        clearcoatRoughness: 0.46,
        sheen: 0.3,
        sheenColor: new THREE.Color('#ffeff4'),
        sheenRoughness: 0.5,
      }),
    [ombreTex],
  );
  // Creamy ivory buttercream top surface
  const topCreamMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#fdf3ea',
        roughness: 0.42,
        metalness: 0.01,
        clearcoat: 0.22,
        clearcoatRoughness: 0.38,
      }),
    [],
  );
  // Piped blush-pink buttercream rosette/shell borders
  const pipingMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#efb5c5',
        roughness: 0.46,
        metalness: 0.01,
        sheen: 0.28,
        sheenColor: new THREE.Color('#ffe8ef'),
        emissive: '#421a26',
        emissiveIntensity: 0.08,
      }),
    [],
  );
  const sakuraPetalMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f8c8d8',
        roughness: 0.42,
        metalness: 0.01,
        sheen: 0.35,
        sheenColor: new THREE.Color('#fff5f8'),
        emissive: '#4e1c2c',
        emissiveIntensity: 0.1,
      }),
    [],
  );
  const sakuraCenterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d45d7e',
        roughness: 0.55,
      }),
    [],
  );
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dfb768',
        metalness: 0.64,
        roughness: 0.32,
        emissive: '#4a3210',
        emissiveIntensity: 0.16,
      }),
    [],
  );
  const plateTopMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: plateTex,
        color: '#ffffff',
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      }),
    [plateTex],
  );
  const plateSideMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f2e8d8',
        roughness: 0.26,
        metalness: 0.08,
        clearcoat: 0.55,
      }),
    [],
  );
  const plaqueMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        color: '#FFFFFF',
        roughness: 0.5,
        metalness: 0.06,
        emissive: '#3a0c16',
        emissiveIntensity: 0.1,
      }),
    [plaqueTex],
  );

  // Sculpted buttercream piping shell geometry & positions around all 4 cake rims
  const shellGeo = useMemo(() => new THREE.SphereGeometry(0.082, 10, 8), []);
  const pipingShells = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; rotY: number; scale: number }> = [];
    const addRing = (radius: number, y: number, count: number, scale: number) => {
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        items.push({
          x: Math.cos(a) * radius,
          y,
          z: Math.sin(a) * radius,
          rotY: -a,
          scale,
        });
      }
    };
    addRing(1.56, 0.055, 44, 1.04); // Tier 1 bottom rim
    addRing(1.46, 0.875, 38, 0.82); // Tier 1 top outer edge
    addRing(1.13, 0.905, 32, 0.88); // Tier 2 bottom rim
    addRing(1.04, 1.565, 28, 0.86); // Tier 2 top crown rim
    return items;
  }, []);

  useEffect(() => {
    const mesh = pipingRef.current;
    if (mesh) {
      const dummy = new THREE.Object3D();
      pipingShells.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0.18, s.rotY, 0.35);
        dummy.scale.set(s.scale * 1.15, s.scale * 0.82, s.scale * 1.38);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [pipingShells]);

  useEffect(() => {
    void refreshCakePlaqueFont(plaqueTex, config.name);
    return () => {
      plaqueTex.dispose();
      ombreTex.dispose();
      plateTex.dispose();
      shellGeo.dispose();
      tierMat.dispose();
      topCreamMat.dispose();
      pipingMat.dispose();
      sakuraPetalMat.dispose();
      sakuraCenterMat.dispose();
      goldMat.dispose();
      plateTopMat.dispose();
      plateSideMat.dispose();
      plaqueMat.dispose();
    };
  }, [
    plaqueTex,
    ombreTex,
    plateTex,
    shellGeo,
    tierMat,
    topCreamMat,
    pipingMat,
    sakuraPetalMat,
    sakuraCenterMat,
    goldMat,
    plateTopMat,
    plateSideMat,
    plaqueMat,
  ]);

  const litCount = candlesLit.filter(Boolean).length;

  useFrame((state) => {
    if (!lightRef.current) return;
    const t = state.clock.elapsedTime;
    const flicker = reducedMotion
      ? 1
      : 0.93 + Math.sin(t * 9.5) * 0.05 + Math.sin(t * 17.3) * 0.03;
    lightRef.current.intensity = (litCount / 6) * 2.5 * flicker;
  });

  if (!visible) return null;

  return (
    <group position={[0, -0.55, 2.2]}>
      {/* Warm flickering candlelight */}
      <pointLight
        ref={lightRef}
        position={[0, 2.5, 0.35]}
        color="#ffd8b0"
        intensity={2.5}
        distance={8.5}
        decay={2}
      />

      {/* Ornate vintage ivory-and-gold scrolled porcelain cake charger plate */}
      <mesh position={[0, -0.055, 0]} material={[plateSideMat, plateTopMat, plateSideMat]}>
        <cylinderGeometry args={[2.16, 2.02, 0.09, 64]} />
      </mesh>
      <mesh position={[0, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[2.15, 0.028, 10, 64]} />
      </mesh>
      <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[1.64, 0.016, 8, 56]} />
      </mesh>
      <mesh position={[0, -0.24, 0]} material={plateSideMat}>
        <cylinderGeometry args={[0.92, 1.15, 0.28, 36]} />
      </mesh>

      {/* Tier 1 (bottom): blush-pink to creamy-ivory ombre buttercream */}
      <mesh position={[0, 0.43, 0]} material={[tierMat, topCreamMat, topCreamMat]}>
        <cylinderGeometry args={[1.5, 1.54, 0.88, 56]} />
      </mesh>

      {/* Tier 2 (top): matching blush-pink to ivory ombre buttercream */}
      <mesh position={[0, 1.21, 0]} material={[tierMat, topCreamMat, topCreamMat]}>
        <cylinderGeometry args={[1.06, 1.1, 0.7, 56]} />
      </mesh>

      {/* Instanced piped blush-pink buttercream shell borders around all 4 cake rims */}
      <instancedMesh
        ref={pipingRef}
        args={[shellGeo, pipingMat, pipingShells.length]}
        frustumCulled={false}
      />

      {/* 3D Sculpted Pink Cherry Blossom Clusters (matching image_54401f.jpg) */}
      {/* Front-right cascading blossom cluster on Tier 2 & Tier 1 shoulder */}
      <CakeSakuraFlower
        position={[0.76, 1.06, 0.84]}
        rotation={[0.95, 0.65, -0.3]}
        scale={1.35}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />
      <CakeSakuraFlower
        position={[1.05, 0.94, 0.56]}
        rotation={[0.75, 1.0, -0.2]}
        scale={1.08}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />
      <CakeSakuraFlower
        position={[0.92, 1.32, 0.64]}
        rotation={[1.15, 0.85, -0.35]}
        scale={0.86}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />
      {/* Front-left blossom cluster on Tier 1 lower shoulder */}
      <CakeSakuraFlower
        position={[-1.16, 0.28, 1.02]}
        rotation={[1.1, -0.78, 0.25]}
        scale={1.25}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />
      <CakeSakuraFlower
        position={[-1.34, 0.52, 0.78]}
        rotation={[1.2, -1.0, 0.3]}
        scale={0.88}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />
      {/* Top center delicate sakura blossom nestled among the candles */}
      <CakeSakuraFlower
        position={[0.24, 1.575, 0.18]}
        rotation={[0.05, 0.5, 0.04]}
        scale={1.0}
        petalMat={sakuraPetalMat}
        centerMat={sakuraCenterMat}
        goldMat={goldMat}
      />

      {/* Crimson-red & gold-framed front nameplate (Feng Meng) */}
      <mesh position={[0, 0.42, 1.54]} material={plaqueMat}>
        <boxGeometry args={[0.84, 0.27, 0.042]} />
      </mesh>

      {/* 6 Slender Pastel Striped Candles with animated shader flames */}
      <Candles
        candlesLit={candlesLit}
        blowIntensity={blowIntensity}
        reducedMotion={reducedMotion}
        onTapCandle={onTapCandle}
      />
    </group>
  );
}
