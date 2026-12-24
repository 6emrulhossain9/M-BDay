import { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeLanternLayout } from '@/logic/layout';
import { WISHES, type WishId } from '@/strings';
import {
  createLanternTexture,
  createRadialGlowTexture,
  refreshLanternTextureFont,
} from '@/three/textures';

interface HeroLanternsProps {
  visible: boolean;
  width: number;
  height: number;
  openedWishIds: WishId[];
  activeWishId: WishId | null;
  reducedMotion: boolean;
  onSelectLantern: (wishId: WishId) => void;
}

interface LanternState {
  wishId: WishId;
  base: THREE.Vector3;
  scale: number;
  phase: number;
  hoverAmount: number;
  released: boolean;
  releaseT: number;
}

interface LanternTheme {
  char: string;
  tint: string;
  glow: string;
  flameTint: string;
  tiltZ: number;
}

/**
 * 8 translucent pastel Kongming paper sky lanterns matching the reference festival scene:
 * Top row: Warm Ivory-Cream, Soft Sakura Pink, Warm Peach-Apricot, Warm Amber-Orange
 * Bottom row: Warm Ivory-Cream, Soft Sakura Pink, Soft Celadon Mint, Warm Golden Honey
 */
const LANTERN_THEMES: LanternTheme[] = [
  { char: '温', tint: '#f3dfb8', glow: '#ffd988', flameTint: '#ffb248', tiltZ: -0.045 },
  { char: '梅', tint: '#e48d9a', glow: '#ffb8a4', flameTint: '#ff9c42', tiltZ: 0.03 },
  { char: '康', tint: '#e8905c', glow: '#ffc67c', flameTint: '#ffaa3e', tiltZ: -0.025 },
  { char: '乐', tint: '#e48248', glow: '#ffbe6c', flameTint: '#ffa238', tiltZ: 0.04 },
  { char: '月', tint: '#f2e0bc', glow: '#ffdc8c', flameTint: '#ffb44a', tiltZ: 0.025 },
  { char: '莲', tint: '#e694a2', glow: '#ffbaa8', flameTint: '#ffa048', tiltZ: -0.035 },
  { char: '升', tint: '#9cccb2', glow: '#d4f0be', flameTint: '#ffb852', tiltZ: 0.02 },
  { char: '茶', tint: '#e5be6a', glow: '#ffdc82', flameTint: '#ffae40', tiltZ: -0.03 },
];

/**
 * Authentic softly-rounded, slightly square-paneled tapered Kongming paper sky lantern.
 * Open circular bamboo mouth at y = -0.58, swelling gracefully to a full pillowed shoulder
 * and closing smoothly at a soft dome top (y = +0.62). No top metal cap or rod.
 */
function createKongmingBodyGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.32, -0.58),
    new THREE.Vector2(0.355, -0.46),
    new THREE.Vector2(0.415, -0.30),
    new THREE.Vector2(0.495, -0.10),
    new THREE.Vector2(0.565, 0.10),
    new THREE.Vector2(0.595, 0.28),
    new THREE.Vector2(0.575, 0.43),
    new THREE.Vector2(0.495, 0.535),
    new THREE.Vector2(0.34, 0.595),
    new THREE.Vector2(0.15, 0.62),
    new THREE.Vector2(0.001, 0.628),
  ];

  const geo = new THREE.LatheGeometry(profile, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  // Subtle 4-panel pillowed Kongming squaring: corners at 45°, 135°, 225°, 315° slightly fuller,
  // flat-ish faces at 0°, 90°, 180°, 270° where calligraphy sits cleanly.
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const phi = Math.atan2(x, z);
      // Taper squaring off near the circular bamboo bottom rim and the top dome apex
      const verticalMask = THREE.MathUtils.smoothstep(y, -0.56, -0.22) * (1 - THREE.MathUtils.smoothstep(y, 0.42, 0.62));
      const squareFactor = 1 - 0.062 * Math.cos(4 * phi) * verticalMask;
      pos.setX(i, x * squareFactor);
      pos.setZ(i, z * squareFactor);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted teardrop flame geometry for the animated dancing firelight inside each lantern.
 */
function createFlameGeometry(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.68, height * 0.14),
    new THREE.Vector2(radius * 1.0, height * 0.34),
    new THREE.Vector2(radius * 0.82, height * 0.56),
    new THREE.Vector2(radius * 0.45, height * 0.78),
    new THREE.Vector2(radius * 0.14, height * 0.93),
    new THREE.Vector2(0.001, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function HeroLanternMesh({
  state,
  theme,
  index,
  isOpened,
  isActive,
  reducedMotion,
  sharedGeo,
  sharedMaterials,
  haloTexture,
  mouthGlowTexture,
  onSelect,
}: {
  state: LanternState;
  theme: LanternTheme;
  index: number;
  isOpened: boolean;
  isActive: boolean;
  reducedMotion: boolean;
  sharedGeo: {
    body: THREE.BufferGeometry;
    bambooRim: THREE.BufferGeometry;
    wireCross: THREE.BufferGeometry;
    fuelPad: THREE.BufferGeometry;
    outerFlame: THREE.BufferGeometry;
    innerFlame: THREE.BufferGeometry;
    tasselCord: THREE.BufferGeometry;
    tasselBead: THREE.BufferGeometry;
    tasselSkirt: THREE.BufferGeometry;
    hit: THREE.BufferGeometry;
  };
  sharedMaterials: {
    bamboo: THREE.MeshStandardMaterial;
    wire: THREE.MeshStandardMaterial;
    fuel: THREE.MeshStandardMaterial;
    tassel: THREE.MeshStandardMaterial;
    goldBead: THREE.MeshStandardMaterial;
    hit: THREE.MeshBasicMaterial;
  };
  haloTexture: THREE.CanvasTexture;
  mouthGlowTexture: THREE.CanvasTexture;
  onSelect: (wishId: WishId) => void;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const tasselRef = useRef<THREE.Group | null>(null);
  const flameGroupRef = useRef<THREE.Group | null>(null);
  const outerFlameRef = useRef<THREE.Mesh | null>(null);
  const innerFlameRef = useRef<THREE.Mesh | null>(null);
  const mouthGlowRef = useRef<THREE.Sprite | null>(null);
  const haloRef = useRef<THREE.Sprite | null>(null);
  const [hovered, setHovered] = useState(false);

  const paperTexture = useMemo(
    () => createLanternTexture(theme.char, theme.tint),
    [theme.char, theme.tint],
  );

  useEffect(() => {
    void refreshLanternTextureFont(paperTexture, theme.char, theme.tint);
    return () => {
      paperTexture.dispose();
    };
  }, [paperTexture, theme.char, theme.tint]);

  const paperMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paperTexture,
        emissiveMap: paperTexture,
        emissive: new THREE.Color('#ffda94'),
        emissiveIntensity: 0.88,
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      }),
    [paperTexture],
  );

  const outerFlameMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(theme.flameTint),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [theme.flameTint],
  );

  const innerFlameMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fff9dc'),
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  const mouthGlowMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: mouthGlowTexture,
        color: new THREE.Color('#ffcf76'),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [mouthGlowTexture],
  );

  const haloMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: haloTexture,
        color: new THREE.Color(theme.glow),
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [haloTexture, theme.glow],
  );

  useEffect(() => {
    return () => {
      paperMaterial.dispose();
      outerFlameMat.dispose();
      innerFlameMat.dispose();
      mouthGlowMat.dispose();
      haloMat.dispose();
    };
  }, [paperMaterial, outerFlameMat, innerFlameMat, mouthGlowMat, haloMat]);

  useFrame((clockState, delta) => {
    const dt = Math.min(0.05, delta);
    const t = clockState.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    const targetHover = hovered || isActive ? 1 : 0;
    state.hoverAmount += (targetHover - state.hoverAmount) * Math.min(1, dt * 8);

    // Gentle floating drift like real buoyant Kongming paper sky lanterns
    const bob = reducedMotion ? 0 : Math.sin(t * 0.92 + state.phase) * 0.14;
    const driftX = reducedMotion ? 0 : Math.cos(t * 0.56 + state.phase * 1.3) * 0.085;
    const swayZ = reducedMotion ? 0 : Math.sin(t * 0.78 + state.phase) * 0.042;
    const gentleYaw = reducedMotion ? 0 : Math.sin(t * 0.42 + state.phase * 0.9) * 0.085;

    let releaseX = 0;
    let releaseY = 0;
    let releaseZ = 0;
    let releaseScale = 1;
    if (isOpened) {
      // Smooth forward-and-upward flight deep into the night sky toward the full moon
      state.releaseT = Math.min(1.6, state.releaseT + dt * 0.16);
      const u = Math.min(1, state.releaseT);
      // Accelerating buoyant ascent forward into -Z and drifting gently toward the moon (+X, +Y)
      const easeInOut = u * u * (3 - 2 * u);
      const forwardEase = Math.pow(u, 1.35);
      const moonTargetX = 6.8 + ((index % 4) - 1.5) * 1.6;
      const windArc = Math.sin(u * Math.PI) * (index % 2 === 0 ? 0.9 : -0.7);
      const extraFloat = Math.max(0, state.releaseT - 1) * 1.4;

      releaseX = (moonTargetX - state.base.x) * easeInOut * 0.72 + windArc;
      releaseY = easeInOut * 11.8 + extraFloat * 0.85;
      releaseZ = -forwardEase * 36.0 - extraFloat * 3.2;
      // Natural distance taper as it joins the distant floating sky lanterns near the moon
      releaseScale = THREE.MathUtils.lerp(1.0, 0.42, easeInOut);
    }

    g.position.set(
      state.base.x + driftX + releaseX,
      state.base.y + bob + state.hoverAmount * 0.15 + releaseY,
      state.base.z + state.hoverAmount * 0.24 + releaseZ,
    );

    const scale = state.scale * (1 + state.hoverAmount * 0.09) * releaseScale;
    g.scale.setScalar(scale);

    g.rotation.set(
      0.03 + Math.cos(t * 0.62 + state.phase) * 0.02,
      gentleYaw,
      theme.tiltZ + swayZ,
    );

    // Organic multi-frequency flickering/breathing candlelight inside the sky lantern
    const p = state.phase + index * 1.37;
    const rawFlicker = reducedMotion
      ? 0.5
      : 0.5 +
        0.24 * Math.sin(t * 6.8 + p) +
        0.16 * Math.sin(t * 13.7 + p * 1.8) +
        0.10 * Math.sin(t * 23.4 + p * 2.6);
    const flicker = THREE.MathUtils.clamp(rawFlicker, 0.08, 1.0);

    // Paper body softly breathes & flickers with internal firelight ("নিবু নিবু ভাব")
    const baseEmissive = isOpened ? 0.68 : 0.80;
    paperMaterial.emissiveIntensity =
      baseEmissive + flicker * 0.34 + state.hoverAmount * 0.28;

    // Dancing 3D flame inside the open bottom bamboo hoop
    if (flameGroupRef.current) {
      const swayFlameX = reducedMotion ? 0 : Math.sin(t * 9.6 + p) * 0.11 + Math.sin(t * 17.2 + p) * 0.05;
      const swayFlameZ = reducedMotion ? 0 : Math.cos(t * 8.4 + p * 1.4) * 0.09;
      flameGroupRef.current.rotation.set(swayFlameZ, 0, swayFlameX);
    }
    if (outerFlameRef.current) {
      const sy = 0.82 + flicker * 0.42;
      const sxz = 0.88 + (1 - flicker) * 0.22;
      outerFlameRef.current.scale.set(sxz, sy, sxz);
      outerFlameMat.opacity = 0.72 + flicker * 0.26;
    }
    if (innerFlameRef.current) {
      const sy = 0.84 + flicker * 0.36;
      const sxz = 0.9 + flicker * 0.16;
      innerFlameRef.current.scale.set(sxz, sy, sxz);
      innerFlameMat.opacity = 0.85 + flicker * 0.15;
    }

    // Bottom opening firelight spill & soft outer atmospheric halo
    if (mouthGlowRef.current) {
      const ms = 0.78 + flicker * 0.24 + state.hoverAmount * 0.14;
      mouthGlowRef.current.scale.set(ms, ms * 0.82, 1);
      mouthGlowMat.opacity = 0.56 + flicker * 0.34 + state.hoverAmount * 0.16;
    }
    if (haloRef.current) {
      const hs = 2.05 + flicker * 0.24 + state.hoverAmount * 0.36;
      haloRef.current.scale.set(hs, hs * 1.18, 1);
      haloMat.opacity = (isOpened ? 0.22 : 0.30) + flicker * 0.14 + state.hoverAmount * 0.18;
    }

    // Delicate crimson bottom tassel swaying gently
    if (tasselRef.current && !reducedMotion) {
      tasselRef.current.rotation.z = Math.sin(t * 1.65 + state.phase + 0.8) * 0.085;
      tasselRef.current.rotation.x = Math.cos(t * 1.25 + state.phase) * 0.045;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
  };
  const handlePointerOut = () => {
    setHovered(false);
    if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(state.wishId);
  };

  return (
    <group ref={groupRef}>
      {/* Soft warm atmospheric halo behind the sky lantern */}
      <sprite ref={haloRef} material={haloMat} position={[0, -0.06, -0.35]} scale={[2.15, 2.5, 1]} />

      {/* Translucent Kongming paper body rotated so front calligraphy (u=0.25) faces +Z */}
      <mesh
        geometry={sharedGeo.body}
        material={paperMaterial}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* Open circular dark-bamboo bottom rim */}
      <mesh
        geometry={sharedGeo.bambooRim}
        material={sharedMaterials.bamboo}
        position={[0, -0.58, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      {/* Crossed thin wire struts & fuel pad holding the flame */}
      <mesh
        geometry={sharedGeo.wireCross}
        material={sharedMaterials.wire}
        position={[0, -0.58, 0]}
        rotation={[0, 0, Math.PI / 2]}
      />
      <mesh
        geometry={sharedGeo.wireCross}
        material={sharedMaterials.wire}
        position={[0, -0.58, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <mesh
        geometry={sharedGeo.fuelPad}
        material={sharedMaterials.fuel}
        position={[0, -0.568, 0]}
      />

      {/* Animated flickering 3D flame visibly burning inside the open bottom rim */}
      <group ref={flameGroupRef} position={[0, -0.555, 0]}>
        <mesh ref={outerFlameRef} geometry={sharedGeo.outerFlame} material={outerFlameMat} />
        <mesh ref={innerFlameRef} geometry={sharedGeo.innerFlame} material={innerFlameMat} position={[0, 0.015, 0]} />
      </group>

      {/* Warm golden firelight spilling out of the open bottom hoop */}
      <sprite
        ref={mouthGlowRef}
        material={mouthGlowMat}
        position={[0, -0.49, 0.14]}
        scale={[0.88, 0.72, 1]}
      />

      {/* Delicate thin crimson silk tassel hanging from bottom center */}
      <group ref={tasselRef} position={[0, -0.585, 0]}>
        <mesh
          geometry={sharedGeo.tasselCord}
          material={sharedMaterials.tassel}
          position={[0, -0.09, 0]}
        />
        <mesh
          geometry={sharedGeo.tasselBead}
          material={sharedMaterials.goldBead}
          position={[0, -0.175, 0]}
        />
        <mesh
          geometry={sharedGeo.tasselSkirt}
          material={sharedMaterials.tassel}
          position={[0, -0.34, 0]}
        />
      </group>

      {/* Generous invisible hit sphere for effortless tapping */}
      <mesh
        geometry={sharedGeo.hit}
        material={sharedMaterials.hit}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />
    </group>
  );
}

export function HeroLanterns({
  visible,
  width,
  height,
  openedWishIds,
  activeWishId,
  reducedMotion,
  onSelectLantern,
}: HeroLanternsProps) {
  const layout = useMemo(() => computeLanternLayout({ width, height }), [width, height]);

  const states = useMemo<LanternState[]>(() => {
    return WISHES.map((w, i) => {
      const slot = layout[i] ?? { x: 0, y: 0, z: 0, scale: 1 };
      return {
        wishId: w.id,
        base: new THREE.Vector3(slot.x, slot.y, slot.z),
        scale: slot.scale * 1.04,
        phase: i * 0.91 + 0.35,
        hoverAmount: 0,
        released: false,
        releaseT: 0,
      };
    });
  }, [layout]);

  const sharedGeo = useMemo(
    () => ({
      body: createKongmingBodyGeometry(),
      bambooRim: new THREE.TorusGeometry(0.322, 0.014, 10, 32),
      wireCross: new THREE.CylinderGeometry(0.0045, 0.0045, 0.64, 6),
      fuelPad: new THREE.CylinderGeometry(0.048, 0.056, 0.022, 10),
      outerFlame: createFlameGeometry(0.088, 0.27),
      innerFlame: createFlameGeometry(0.046, 0.16),
      tasselCord: new THREE.CylinderGeometry(0.007, 0.007, 0.18, 6),
      tasselBead: new THREE.SphereGeometry(0.022, 10, 8),
      tasselSkirt: new THREE.ConeGeometry(0.036, 0.31, 10, 1, false),
      hit: new THREE.SphereGeometry(0.84, 12, 12),
    }),
    [],
  );

  const sharedMaterials = useMemo(
    () => ({
      bamboo: new THREE.MeshStandardMaterial({
        color: '#5a361e',
        roughness: 0.72,
        metalness: 0.05,
      }),
      wire: new THREE.MeshStandardMaterial({
        color: '#2c1e16',
        roughness: 0.55,
        metalness: 0.45,
      }),
      fuel: new THREE.MeshStandardMaterial({
        color: '#462614',
        emissive: '#ff7d1c',
        emissiveIntensity: 0.75,
        roughness: 0.85,
      }),
      tassel: new THREE.MeshStandardMaterial({
        color: '#9b1c22',
        emissive: '#3c080c',
        emissiveIntensity: 0.25,
        roughness: 0.82,
      }),
      goldBead: new THREE.MeshStandardMaterial({
        color: '#d4a448',
        roughness: 0.34,
        metalness: 0.72,
      }),
      hit: new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    }),
    [],
  );

  const haloTexture = useMemo(() => createRadialGlowTexture('#ffe8ad', '#ff9842', 128), []);
  const mouthGlowTexture = useMemo(() => createRadialGlowTexture('#fff8d6', '#ff9a32', 128), []);

  useEffect(() => {
    return () => {
      Object.values(sharedGeo).forEach((g) => g.dispose());
      Object.values(sharedMaterials).forEach((m) => m.dispose());
      haloTexture.dispose();
      mouthGlowTexture.dispose();
    };
  }, [sharedGeo, sharedMaterials, haloTexture, mouthGlowTexture]);

  if (!visible) return null;

  return (
    <group>
      {states.map((st, idx) => (
        <HeroLanternMesh
          key={st.wishId}
          state={st}
          theme={LANTERN_THEMES[idx % LANTERN_THEMES.length]}
          index={idx}
          isOpened={openedWishIds.includes(st.wishId)}
          isActive={activeWishId === st.wishId}
          reducedMotion={reducedMotion}
          sharedGeo={sharedGeo}
          sharedMaterials={sharedMaterials}
          haloTexture={haloTexture}
          mouthGlowTexture={mouthGlowTexture}
          onSelect={onSelectLantern}
        />
      ))}
    </group>
  );
}
