import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createClosedScrollBrocadeTexture, createScrollPaperTexture, refreshScrollPaperFont } from '@/three/heroTextures';
import { config, getDisplayName } from '@/config';

interface Envelope3DProps {
  visible: boolean;
  opened: boolean;
  readingMode: boolean;
  reducedMotion: boolean;
  onClick: () => void;
}

function makeCord(points: THREE.Vector3[], radius = 0.024): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 36, radius, 10, false);
}

export function Envelope3D(props: Envelope3DProps) {
  if (!props.visible) return null;
  return <ScrollProp {...props} />;
}

/**
 * An imperial handscroll tied with a flush-wrapped crimson brocade sash,
 * antique brass & celadon jade clasp, and weighted silk tassels.
 * On first tap, it unties cleanly and unrolls directly in 3D space—showing
 * the full illustrated birthday greeting on the scroll itself without a
 * redundant second HTML modal.
 */
function ScrollProp({
  opened,
  readingMode,
  reducedMotion,
  onClick,
}: Envelope3DProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const rolledPaperRef = useRef<THREE.Mesh | null>(null);
  const sheetRef = useRef<THREE.Mesh | null>(null);
  const topRollerRef = useRef<THREE.Group | null>(null);
  const bottomRollerRef = useRef<THREE.Group | null>(null);
  const tieGroupRef = useRef<THREE.Group | null>(null);
  const tasselGroupRef = useRef<THREE.Group | null>(null);
  const openDecorRef = useRef<THREE.Group | null>(null);
  const sideTasselLRef = useRef<THREE.Group | null>(null);
  const sideTasselRRef = useRef<THREE.Group | null>(null);
  const openProgress = useRef(0);
  const hoverProgress = useRef(0);
  const [hovered, setHovered] = useState(false);

  const displayName = getDisplayName(config);
  const paperTex = useMemo(() => createScrollPaperTexture(displayName), [displayName]);
  const closedBrocadeTex = useMemo(() => createClosedScrollBrocadeTexture(), []);

  // Core scroll cylinder (radius 0.31)
  const rollGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.31, 0.31, 2.74, 48, 1, false);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }, []);

  // Wooden scroll rods & ornate brass endcaps
  const rodGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.095, 0.095, 3.08, 28);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }, []);
  const endGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.145, 0.145, 0.17, 28);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }, []);
  const finialGeo = useMemo(() => new THREE.SphereGeometry(0.102, 18, 14), []);
  const capRingGeo = useMemo(() => new THREE.TorusGeometry(0.122, 0.017, 8, 24), []);

  // Full unrolled parchment sheet (slightly taller & crisp for reading in-place)
  const sheetGeo = useMemo(() => new THREE.PlaneGeometry(2.74, 3.36, 1, 1), []);

  // Flush-wrapped crimson silk brocade sash around the rolled scroll (r = 0.322 > 0.31)
  const sashBandGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.322, 0.322, 0.24, 48, 1, true);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }, []);
  const sashTrimGeo = useMemo(() => {
    const geo = new THREE.TorusGeometry(0.324, 0.014, 10, 48);
    geo.rotateY(Math.PI / 2);
    return geo;
  }, []);

  // Antique brass bezel & celadon jade medallion sitting flush on front of sash (z = 0.335)
  const claspBezelGeo = useMemo(() => new THREE.TorusGeometry(0.145, 0.022, 12, 32), []);
  const claspJadeGeo = useMemo(() => new THREE.CylinderGeometry(0.132, 0.132, 0.032, 28), []);
  const claspCenterGeo = useMemo(() => new THREE.SphereGeometry(0.042, 14, 12), []);

  // Properly anchored silk bow loops (all points strictly OUTSIDE cylinder radius r=0.31)
  const bowLoopsGeo = useMemo(
    () => [
      // Left graceful bow ear curving outward from behind the clasp at z=0.33
      makeCord(
        [
          new THREE.Vector3(-0.08, 0.03, 0.335),
          new THREE.Vector3(-0.28, 0.17, 0.375),
          new THREE.Vector3(-0.46, 0.09, 0.35),
          new THREE.Vector3(-0.39, -0.09, 0.345),
          new THREE.Vector3(-0.09, -0.02, 0.335),
        ],
        0.024,
      ),
      // Right graceful bow ear curving symmetrically outward
      makeCord(
        [
          new THREE.Vector3(0.08, 0.03, 0.335),
          new THREE.Vector3(0.28, 0.17, 0.375),
          new THREE.Vector3(0.46, 0.09, 0.35),
          new THREE.Vector3(0.39, -0.09, 0.345),
          new THREE.Vector3(0.09, -0.02, 0.335),
        ],
        0.024,
      ),
    ],
    [],
  );

  // Two gracefully draping silk ribbon tails anchored beneath the jade clasp (y = -0.12 -> -0.78)
  const ribbonTailsGeo = useMemo(
    () => [
      makeCord(
        [
          new THREE.Vector3(-0.045, -0.11, 0.335),
          new THREE.Vector3(-0.14, -0.34, 0.365),
          new THREE.Vector3(-0.11, -0.62, 0.345),
          new THREE.Vector3(-0.15, -0.78, 0.33),
        ],
        0.02,
      ),
      makeCord(
        [
          new THREE.Vector3(0.045, -0.11, 0.335),
          new THREE.Vector3(0.13, -0.32, 0.365),
          new THREE.Vector3(0.18, -0.58, 0.345),
          new THREE.Vector3(0.14, -0.72, 0.33),
        ],
        0.02,
      ),
    ],
    [],
  );
  const bellGeo = useMemo(() => new THREE.SphereGeometry(0.036, 12, 10), []);
  const tasselConeGeo = useMemo(() => new THREE.ConeGeometry(0.04, 0.16, 12), []);
  // Golden hanging cord arching above the top roller (matching image_54435d.jpg)
  const hangCordGeo = useMemo(
    () =>
      makeCord(
        [
          new THREE.Vector3(-1.12, 0.06, -0.02),
          new THREE.Vector3(-0.56, 0.34, -0.02),
          new THREE.Vector3(0, 0.56, -0.02),
          new THREE.Vector3(0.56, 0.34, -0.02),
          new THREE.Vector3(1.12, 0.06, -0.02),
        ],
        0.014,
      ),
    [],
  );
  const goldSilkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c8ab72',
        roughness: 0.72,
        metalness: 0.18,
        emissive: '#3e2e14',
        emissiveIntensity: 0.12,
      }),
    [],
  );

  const paperMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paperTex,
        bumpMap: paperTex,
        bumpScale: 0.012,
        color: '#fffbf2',
        emissive: '#3a2b18',
        emissiveIntensity: 0.16,
        roughness: 0.96,
        metalness: 0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: true,
      }),
    [paperTex],
  );
  const rolledPaperMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: closedBrocadeTex,
        color: '#f2e6cf',
        roughness: 0.92,
        metalness: 0.04,
        bumpMap: closedBrocadeTex,
        bumpScale: 0.022,
        emissive: '#342312',
        emissiveIntensity: 0.09,
      }),
    [closedBrocadeTex],
  );
  const woodMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#4a2b20',
        roughness: 0.74,
        metalness: 0.02,
        emissive: '#1a0e09',
        emissiveIntensity: 0.08,
      }),
    [],
  );
  const brassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#cba662',
        roughness: 0.56,
        metalness: 0.44,
        emissive: '#3b290e',
        emissiveIntensity: 0.1,
      }),
    [],
  );
  const sashMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#a32438',
        roughness: 0.82,
        metalness: 0.02,
        emissive: '#360a14',
        emissiveIntensity: 0.14,
      }),
    [],
  );
  const jadeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#69b49c',
        roughness: 0.44,
        metalness: 0.04,
        emissive: '#1e5242',
        emissiveIntensity: 0.18,
      }),
    [],
  );

  useEffect(() => {
    void refreshScrollPaperFont(paperTex, displayName);
  }, [paperTex, displayName]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.style.cursor = hovered && !opened ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, opened]);

  useEffect(() => {
    return () => {
      paperTex.dispose();
      closedBrocadeTex.dispose();
      rollGeo.dispose();
      rodGeo.dispose();
      endGeo.dispose();
      finialGeo.dispose();
      capRingGeo.dispose();
      sheetGeo.dispose();
      sashBandGeo.dispose();
      sashTrimGeo.dispose();
      claspBezelGeo.dispose();
      claspJadeGeo.dispose();
      claspCenterGeo.dispose();
      bowLoopsGeo.forEach((g) => g.dispose());
      ribbonTailsGeo.forEach((g) => g.dispose());
      bellGeo.dispose();
      tasselConeGeo.dispose();
      hangCordGeo.dispose();
      goldSilkMat.dispose();
      paperMat.dispose();
      rolledPaperMat.dispose();
      woodMat.dispose();
      brassMat.dispose();
      sashMat.dispose();
      jadeMat.dispose();
    };
  }, [
    paperTex,
    closedBrocadeTex,
    rollGeo,
    rodGeo,
    endGeo,
    finialGeo,
    capRingGeo,
    sheetGeo,
    sashBandGeo,
    sashTrimGeo,
    claspBezelGeo,
    claspJadeGeo,
    claspCenterGeo,
    bowLoopsGeo,
    ribbonTailsGeo,
    bellGeo,
    tasselConeGeo,
    hangCordGeo,
    goldSilkMat,
    paperMat,
    rolledPaperMat,
    woodMat,
    brassMat,
    sashMat,
    jadeMat,
  ]);

  useEffect(() => {
    if (!opened) openProgress.current = 0;
  }, [opened]);

  useFrame((state, delta) => {
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;
    const isTargetOpen = opened || readingMode;
    openProgress.current = THREE.MathUtils.damp(
      openProgress.current,
      isTargetOpen ? 1 : 0,
      3.4,
      dt,
    );
    hoverProgress.current = THREE.MathUtils.damp(
      hoverProgress.current,
      hovered && !isTargetOpen ? 1 : 0,
      6.5,
      dt,
    );

    const untie = THREE.MathUtils.smoothstep(openProgress.current, 0.0, 0.3);
    const unroll = THREE.MathUtils.smoothstep(openProgress.current, 0.14, 0.96);

    if (rootRef.current) {
      const floatAmp = readingMode ? 0.028 : 0.055;
      const floatY = reducedMotion ? 0 : Math.sin(t * 0.8) * floatAmp;
      const baseY = readingMode ? 1.06 : 0.88;
      rootRef.current.position.y = THREE.MathUtils.damp(
        rootRef.current.position.y,
        baseY + floatY + hoverProgress.current * 0.07,
        4.5,
        dt,
      );
      const targetRotY = readingMode
        ? reducedMotion
          ? 0
          : Math.sin(t * 0.35) * 0.025
        : reducedMotion
          ? -0.05
          : -0.05 + Math.sin(t * 0.36) * 0.045;
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        targetRotY,
        4.5,
        dt,
      );
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        readingMode ? -0.02 : -0.035 + hoverProgress.current * 0.025,
        4.5,
        dt,
      );
      const s = 1 + hoverProgress.current * 0.035;
      rootRef.current.scale.setScalar(s);
    }

    rolledPaperMat.emissiveIntensity = 0.08 + hoverProgress.current * 0.08;
    brassMat.emissiveIntensity = 0.1 + hoverProgress.current * 0.14;
    jadeMat.emissiveIntensity = 0.18 + hoverProgress.current * 0.16;

    // Rolled cylinder turns into the thin rolled upper bundle
    if (rolledPaperRef.current) {
      rolledPaperRef.current.position.y = unroll * 1.66;
      const thin = Math.max(0.32, 1 - unroll * 0.68);
      rolledPaperRef.current.scale.set(1, thin, thin);
      rolledPaperRef.current.rotation.x = -unroll * Math.PI * 2.2;
    }

    // Parchment sheet unrolls vertically at true full width (zero horizontal stretch!)
    if (sheetRef.current) {
      sheetRef.current.visible = unroll > 0.02;
      sheetRef.current.scale.set(1, Math.max(0.015, unroll), 1);
      paperMat.opacity = THREE.MathUtils.smoothstep(unroll, 0.02, 0.16);
    }

    // Walnut & brass rollers physically spin and separate top/bottom
    if (topRollerRef.current) {
      topRollerRef.current.position.y = unroll * 1.68;
      topRollerRef.current.rotation.x = -unroll * Math.PI * 2.4;
    }
    if (bottomRollerRef.current) {
      bottomRollerRef.current.position.y = -unroll * 1.68;
      bottomRollerRef.current.rotation.x = unroll * Math.PI * 2.4;
      bottomRollerRef.current.visible = unroll > 0.02;
    }

    // Silk sash & jade clasp untie gently forward and vanish cleanly
    if (tieGroupRef.current) {
      const kScale = Math.max(0.001, 1 - untie);
      tieGroupRef.current.scale.setScalar(kScale);
      tieGroupRef.current.position.z = untie * 0.32;
      tieGroupRef.current.visible = untie < 0.97;
    }
    if (tasselGroupRef.current && !reducedMotion) {
      tasselGroupRef.current.rotation.z = Math.sin(t * 1.45) * 0.055;
    }
    if (openDecorRef.current) {
      openDecorRef.current.position.y = unroll * 1.68;
      openDecorRef.current.visible = unroll > 0.35;
      const ds = THREE.MathUtils.smoothstep(unroll, 0.35, 0.92);
      openDecorRef.current.scale.setScalar(Math.max(0.01, ds));
    }
    if (!reducedMotion) {
      if (sideTasselLRef.current) sideTasselLRef.current.rotation.z = Math.sin(t * 1.2 + 0.4) * 0.04;
      if (sideTasselRRef.current) sideTasselRRef.current.rotation.z = Math.sin(t * 1.2 + 1.8) * 0.04;
    }
  });

  const renderRollerCaps = (prefix: string) => (
    <>
      <mesh geometry={rodGeo} material={woodMat} />
      {[-1.54, 1.54].map((x) => (
        <group key={`${prefix}-${x}`} position={[x, 0, 0]}>
          <mesh geometry={endGeo} material={brassMat} />
          <mesh geometry={finialGeo} position={[Math.sign(x) * 0.135, 0, 0]} material={woodMat} />
        </group>
      ))}
      {[-1.2, 1.2].map((x) => (
        <mesh
          key={`${prefix}-ring-${x}`}
          geometry={capRingGeo}
          material={brassMat}
          position={[x, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        />
      ))}
    </>
  );

  return (
    <group
      ref={rootRef}
      position={[0, 0.88, 2.2]}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!opened && !readingMode) setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(event) => {
        event.stopPropagation();
        if (!opened && !readingMode) onClick();
      }}
    >
      {/* Rolled parchment & unrolling painted xuan-paper sheet */}
      <mesh ref={rolledPaperRef} geometry={rollGeo} material={rolledPaperMat} />
      <mesh ref={sheetRef} geometry={sheetGeo} material={paperMat} position={[0, 0, 0.1]} />

      {/* Top and bottom carved walnut & antique brass rollers */}
      <group ref={topRollerRef}>{renderRollerCaps('top')}</group>
      {/* Hanging golden cord & two golden-beige silk side tassels on the open scroll */}
      <group ref={openDecorRef} visible={false}>
        <mesh geometry={hangCordGeo} material={goldSilkMat} />
        {([-1.46, 1.46] as number[]).map((tx, idx) => (
          <group
            key={`side-tassel-${idx}`}
            ref={idx === 0 ? sideTasselLRef : sideTasselRRef}
            position={[tx, -0.04, 0.03]}
          >
            <mesh position={[0, -0.17, 0]} material={goldSilkMat}>
              <cylinderGeometry args={[0.008, 0.008, 0.34, 6]} />
            </mesh>
            <mesh position={[0, -0.35, 0]} material={brassMat}>
              <sphereGeometry args={[0.036, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.58, 0]} material={goldSilkMat}>
              <cylinderGeometry args={[0.022, 0.052, 0.42, 10]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={bottomRollerRef}>{renderRollerCaps('bottom')}</group>

      {/* Flush-wrapped crimson brocade silk sash + brass & jade clasp + draped tassels */}
      <group ref={tieGroupRef}>
        <mesh geometry={sashBandGeo} material={sashMat} />
        <mesh geometry={sashTrimGeo} material={brassMat} position={[-0.12, 0, 0]} />
        <mesh geometry={sashTrimGeo} material={brassMat} position={[0.12, 0, 0]} />

        {/* Brass & celadon jade medallion flush on front of sash */}
        <group position={[0, 0, 0.335]}>
          <mesh geometry={claspBezelGeo} material={brassMat} />
          <mesh geometry={claspJadeGeo} material={jadeMat} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={claspCenterGeo} material={brassMat} position={[0, 0, 0.02]} />
        </group>

        {/* Crisp symmetrical crimson silk bow loops strictly outside the scroll surface */}
        {bowLoopsGeo.map((geo, idx) => (
          <mesh key={`bow-${idx}`} geometry={geo} material={sashMat} />
        ))}

        {/* Gently swaying silk ribbon tails with golden bells & crimson tassels */}
        <group ref={tasselGroupRef}>
          {ribbonTailsGeo.map((geo, idx) => (
            <mesh key={`tail-${idx}`} geometry={geo} material={sashMat} />
          ))}
          <mesh geometry={bellGeo} material={brassMat} position={[-0.15, -0.78, 0.33]} />
          <mesh geometry={tasselConeGeo} material={sashMat} position={[-0.15, -0.89, 0.33]} />
          <mesh geometry={bellGeo} material={brassMat} position={[0.14, -0.72, 0.33]} />
          <mesh geometry={tasselConeGeo} material={sashMat} position={[0.14, -0.83, 0.33]} />
        </group>
      </group>
    </group>
  );
}
