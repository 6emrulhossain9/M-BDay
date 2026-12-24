import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRedLanternTexture, createStoneTexture } from '@/three/sceneryTextures';
import { createRadialGlowTexture } from '@/three/textures';

function deckY(x: number): number {
  const t = THREE.MathUtils.clamp(x / 12.5, -1, 1);
  return 0.18 + 4.55 * ((t + 1) / 2) * (1 - (t + 1) / 2);
}

/**
 * Traditional three-arch carved Chinese stone bridge inspired by wish-moon.jpg:
 * central moon arch + two flanking arches, carved voussoir rings & keystones,
 * stepped stone piers, double carved balustrades with stone panels, lotus finial
 * posts, and warm glowing bridge lanterns.
 */
export function Bridge() {
  const bridgeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-24, -2.0);
    shape.lineTo(-24, -0.18);
    shape.lineTo(-12.5, 0.18);
    shape.quadraticCurveTo(0, 2.5, 12.5, 0.18);
    shape.lineTo(24, -0.18);
    shape.lineTo(24, -2.0);

    // Cut 3 graceful arches from right to left along the bottom edge:
    // Right side arch (center x = +6.75, rx = 2.05, ry = 1.48)
    shape.lineTo(8.8, -2.0);
    for (let i = 0; i <= 18; i += 1) {
      const a = (i / 18) * Math.PI;
      shape.lineTo(6.75 + Math.cos(a) * 2.05, -1.42 + Math.sin(a) * 1.48);
    }
    shape.lineTo(4.7, -2.0);

    // Central moon arch (center x = 0, rx = 3.25, ry = 2.38)
    shape.lineTo(3.25, -2.0);
    for (let i = 0; i <= 28; i += 1) {
      const a = (i / 28) * Math.PI;
      shape.lineTo(Math.cos(a) * 3.25, -1.42 + Math.sin(a) * 2.38);
    }
    shape.lineTo(-3.25, -2.0);

    // Left side arch (center x = -6.75, rx = 2.05, ry = 1.48)
    shape.lineTo(-4.7, -2.0);
    for (let i = 0; i <= 18; i += 1) {
      const a = (i / 18) * Math.PI;
      shape.lineTo(-6.75 + Math.cos(a) * 2.05, -1.42 + Math.sin(a) * 1.48);
    }
    shape.lineTo(-8.8, -2.0);
    shape.lineTo(-24, -2.0);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 1.65,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 2,
      curveSegments: 36,
    });

    const positions = geometry.getAttribute('position');
    const uvs = geometry.getAttribute('uv');
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      uvs.setXY(i, ((x + 24) / 48) * 9.8, ((y + 2) / 4.5) * 2.25);
    }
    uvs.needsUpdate = true;
    return geometry;
  }, []);

  // Carved stone voussoir arch rings for all three arches
  const archGeos = useMemo(() => {
    const makeArch = (cx: number, rx: number, ry: number, radius: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 28; i += 1) {
        const a = Math.PI - (i / 28) * Math.PI;
        pts.push(new THREE.Vector3(cx + Math.cos(a) * rx, -1.42 + Math.sin(a) * ry, 0));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, radius, 8, false);
    };
    return [
      makeArch(0, 3.28, 2.41, 0.11),
      makeArch(-6.75, 2.08, 1.51, 0.085),
      makeArch(6.75, 2.08, 1.51, 0.085),
    ];
  }, []);

  // Curved stone coping ledge & double carved balustrades
  const railGeos = useMemo(() => {
    const makeRail = (offsetY: number, radius: number): THREE.TubeGeometry => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 32; i += 1) {
        const x = -13.2 + (i / 32) * 26.4;
        pts.push(new THREE.Vector3(x, deckY(x) + offsetY, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 56, radius, 8, false);
    };
    return [
      makeRail(0.58, 0.062), // Top carved stone coping rail
      makeRail(0.32, 0.038), // Mid decorative rail
      makeRail(0.06, 0.072), // Deck plinth cornice
    ];
  }, []);

  const stoneTex = useMemo(() => {
    const t = createStoneTexture();
    t.repeat.set(1, 1);
    return t;
  }, []);

  const glowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 218, 138, 0.9)', 'rgba(235, 132, 54, 0.42)', 128),
    [],
  );

  const stoneMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        bumpMap: stoneTex,
        bumpScale: 0.145,
        color: '#d6cfc2',
        roughness: 0.88,
        metalness: 0.02,
      }),
    [stoneTex],
  );
  const rimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        bumpMap: stoneTex,
        bumpScale: 0.09,
        color: '#a8a397',
        roughness: 0.84,
        metalness: 0.04,
        emissive: '#18211e',
        emissiveIntensity: 0.08,
      }),
    [stoneTex],
  );
  const railMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        bumpMap: stoneTex,
        bumpScale: 0.025,
        color: '#6b7770',
        roughness: 0.78,
        metalness: 0.06,
        emissive: '#141e1a',
        emissiveIntensity: 0.06,
      }),
    [stoneTex],
  );
  const goldTrimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c29e5f',
        roughness: 0.36,
        metalness: 0.72,
        emissive: '#3d2a12',
        emissiveIntensity: 0.2,
      }),
    [],
  );
  const glowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffe2a6',
        emissive: '#eb9640',
        emissiveIntensity: 0.82,
        roughness: 0.5,
        metalness: 0,
        toneMapped: false,
        fog: false,
      }),
    [],
  );
  const haloMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(1.15, 0.78, 0.42),
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [glowTex],
  );

  // Carved stone lantern posts spaced evenly along the bridge arch
  const posts = useMemo(() => {
    const items: [number, number][] = [];
    for (let x = -9.6; x <= 9.61; x += 3.2) {
      items.push([x, deckY(x) + 0.32]);
    }
    return items;
  }, []);

  // Carved balusters & stone relief panels between posts
  const balusters = useMemo(() => {
    const items: Array<{ x: number; y: number; rot: number }> = [];
    for (let x = -12.6; x <= 12.6; x += 0.95) {
      if (posts.some(([postX]) => Math.abs(postX - x) < 0.32)) continue;
      const y = deckY(x);
      const slope = (deckY(x + 0.2) - deckY(x - 0.2)) / 0.4;
      items.push({ x, y, rot: Math.atan(slope) });
    }
    return items;
  }, [posts]);

  const lanternSpheres = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.02, -0.15),
      new THREE.Vector2(0.09, -0.13),
      new THREE.Vector2(0.14, -0.07),
      new THREE.Vector2(0.145, 0),
      new THREE.Vector2(0.125, 0.09),
      new THREE.Vector2(0.075, 0.13),
      new THREE.Vector2(0.02, 0.15),
    ];
    return new THREE.LatheGeometry(profile, 18);
  }, []);
  const balusterGeo = useMemo(() => new THREE.CylinderGeometry(0.04, 0.056, 0.36, 8), []);
  const pierGeo = useMemo(() => new THREE.BoxGeometry(1.12, 1.85, 2.08), []);
  const pierCapGeo = useMemo(() => new THREE.BoxGeometry(1.36, 0.18, 2.3), []);

  useEffect(() => {
  
  return () => {
      bridgeGeo.dispose();
      archGeos.forEach((g) => g.dispose());
      railGeos.forEach((g) => g.dispose());
      stoneTex.dispose();
      glowTex.dispose();
      stoneMat.dispose();
      rimMat.dispose();
      railMat.dispose();
      goldTrimMat.dispose();
      glowMat.dispose();
      haloMat.dispose();
      lanternSpheres.dispose();
      balusterGeo.dispose();
      pierGeo.dispose();
      pierCapGeo.dispose();
    };
  }, [
    bridgeGeo,
    archGeos,
    railGeos,
    stoneTex,
    glowTex,
    stoneMat,
    rimMat,
    railMat,
    goldTrimMat,
    glowMat,
    haloMat,
    lanternSpheres,
    balusterGeo,
    pierGeo,
    pierCapGeo,
  ]);

  // Festive red silk bunting swags draped along the balustrade between lantern posts
  const swagGeos = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    for (let i = 0; i < posts.length - 1; i += 1) {
      const [x0, y0] = posts[i];
      const [x1, y1] = posts[i + 1];
      const xm = (x0 + x1) * 0.5;
      const ym = Math.min(y0, y1) - 0.14;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, y0 + 0.18, 0.89),
        new THREE.Vector3(x0 + (x1 - x0) * 0.25, ym + 0.06, 0.92),
        new THREE.Vector3(xm, ym - 0.04, 0.94),
        new THREE.Vector3(x0 + (x1 - x0) * 0.75, ym + 0.06, 0.92),
        new THREE.Vector3(x1, y1 + 0.18, 0.89),
      ]);
      geos.push(new THREE.TubeGeometry(curve, 18, 0.068, 8, false));
    }
    return geos;
  }, [posts]);

  // Fairy-light & cherry-blossom garland points curving along the 3 arches & bridge face
  const garlandPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; z: number; s: number }> = [];
    // Deck garland swags across full bridge front
    for (let i = 0; i <= 76; i += 1) {
      const x = -12.6 + (i / 76) * 25.2;
      const sag = Math.abs(Math.sin(((x + 12.6) / 3.15) * Math.PI)) * 0.24;
      pts.push({ x, y: deckY(x) + 0.02 - sag, z: 0.95, s: 0.06 + (i % 3) * 0.018 });
    }
    // Central moon arch garland
    for (let i = 0; i <= 26; i += 1) {
      const a = Math.PI - (i / 26) * Math.PI;
      pts.push({ x: Math.cos(a) * 3.42, y: -1.38 + Math.sin(a) * 2.52, z: 0.96, s: 0.062 });
    }
    // Left & right side arch garlands
    for (const cx of [-6.75, 6.75]) {
      for (let i = 0; i <= 16; i += 1) {
        const a = Math.PI - (i / 16) * Math.PI;
        pts.push({ x: cx + Math.cos(a) * 2.2, y: -1.38 + Math.sin(a) * 1.62, z: 0.96, s: 0.056 });
      }
    }
    return pts;
  }, []);

  // Hanging red paper lanterns suspended under all 3 arches (matching reference)
  const archLanterns = useMemo(() => {
    const items: Array<{ x: number; y: number; chordLen: number; scale: number }> = [
      // Left arch (3 red lanterns)
      { x: -7.55, y: -0.58, chordLen: 0.34, scale: 0.86 },
      { x: -6.75, y: -0.42, chordLen: 0.36, scale: 0.94 },
      { x: -5.95, y: -0.58, chordLen: 0.34, scale: 0.86 },
      // Central moon arch (5 red lanterns)
      { x: -2.15, y: -0.04, chordLen: 0.42, scale: 0.92 },
      { x: -1.1, y: 0.24, chordLen: 0.48, scale: 0.98 },
      { x: 0.0, y: 0.34, chordLen: 0.5, scale: 1.04 },
      { x: 1.1, y: 0.24, chordLen: 0.48, scale: 0.98 },
      { x: 2.15, y: -0.04, chordLen: 0.42, scale: 0.92 },
      // Right arch (3 red lanterns)
      { x: 5.95, y: -0.58, chordLen: 0.34, scale: 0.86 },
      { x: 6.75, y: -0.42, chordLen: 0.36, scale: 0.94 },
      { x: 7.55, y: -0.58, chordLen: 0.34, scale: 0.86 },
    ];
    return items;
  }, []);

  const fairyBulbRef = useRef<THREE.InstancedMesh | null>(null);
  const garlandBlossomRef = useRef<THREE.InstancedMesh | null>(null);
  const fairyGeo = useMemo(() => new THREE.SphereGeometry(0.042, 6, 6), []);
  const blossomPuffGeo = useMemo(() => new THREE.DodecahedronGeometry(0.088, 0), []);
  const redSilkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#a81820',
        emissive: '#42080c',
        emissiveIntensity: 0.28,
        roughness: 0.62,
        metalness: 0.06,
      }),
    [],
  );
  const redLanternTex = useMemo(() => createRedLanternTexture(), []);
  const redGlowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 86, 48, 0.9)', 'rgba(205, 16, 22, 0.38)', 128),
    [],
  );
  const archLanternBodyGeo = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.06, -0.19),
      new THREE.Vector2(0.155, -0.17),
      new THREE.Vector2(0.225, -0.1),
      new THREE.Vector2(0.245, 0.0),
      new THREE.Vector2(0.225, 0.1),
      new THREE.Vector2(0.155, 0.17),
      new THREE.Vector2(0.06, 0.19),
    ];
    return new THREE.LatheGeometry(profile, 20);
  }, []);
  const redLanternMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: redLanternTex,
        color: new THREE.Color(1.38, 0.88, 0.84),
        toneMapped: false,
        fog: false,
      }),
    [redLanternTex],
  );
  const lacquerCapMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2b090c',
        roughness: 0.42,
        metalness: 0.35,
      }),
    [],
  );
  const archLanternGroupRefs = useRef<Array<THREE.Group | null>>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < archLanternGroupRefs.current.length; i += 1) {
      const g = archLanternGroupRefs.current[i];
      if (!g) continue;
      g.rotation.z = Math.sin(t * 1.15 + i * 0.9) * 0.045;
      g.rotation.x = Math.cos(t * 0.95 + i * 1.3) * 0.025;
    }
  });
  const fairyLightMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.9, 1.48, 0.72),
        toneMapped: false,
        fog: false,
      }),
    [],
  );
  const garlandPinkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffbfd2',
        emissive: '#8f3a54',
        emissiveIntensity: 0.35,
        roughness: 0.65,
      }),
    [],
  );
  const redHaloMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: redGlowTex,
        color: new THREE.Color(1.35, 0.24, 0.16),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [redGlowTex],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fb = fairyBulbRef.current;
    const gb = garlandBlossomRef.current;
    if (fb && gb) {
      garlandPoints.forEach((pt, i) => {
        dummy.position.set(pt.x, pt.y - 0.04, pt.z + 0.04);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.2);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fb.setMatrixAt(i, dummy.matrix);

        dummy.position.set(pt.x, pt.y + 0.03, pt.z);
        dummy.scale.set(1.15, 0.9, 0.7);
        dummy.rotation.set(i * 0.6, i * 1.1, i * 0.4);
        dummy.updateMatrix();
        gb.setMatrixAt(i, dummy.matrix);
      });
      fb.instanceMatrix.needsUpdate = true;
      gb.instanceMatrix.needsUpdate = true;
    }
    return () => {
      swagGeos.forEach((g) => g.dispose());
      fairyGeo.dispose();
      blossomPuffGeo.dispose();
      redSilkMat.dispose();
      redLanternMat.dispose();
      fairyLightMat.dispose();
      garlandPinkMat.dispose();
      redHaloMat.dispose();
      redLanternTex.dispose();
      redGlowTex.dispose();
      archLanternBodyGeo.dispose();
      lacquerCapMat.dispose();
    };
  }, [
    garlandPoints,
    swagGeos,
    fairyGeo,
    blossomPuffGeo,
    redSilkMat,
    redLanternMat,
    fairyLightMat,
    garlandPinkMat,
    redHaloMat,
    redLanternTex,
    redGlowTex,
    archLanternBodyGeo,
    lacquerCapMat,
  ]);

  return (
    <group position={[0, -0.35, -9.8]}>
      {/* Main extruded 3-arch carved stone bridge body */}
      <mesh geometry={bridgeGeo} material={stoneMat} position={[0, 0, -0.82]} />

      {/* Heavy stone river piers flanking the central moon arch */}
      {[-3.95, 3.95, -9.4, 9.4].map((px, i) => (
        <group key={i} position={[px, -1.25, 0.04]}>
          <mesh geometry={pierGeo} material={stoneMat} />
          <mesh geometry={pierCapGeo} material={rimMat} position={[0, 0.95, 0]} />
          <mesh geometry={pierCapGeo} material={rimMat} position={[0, -0.62, 0]} scale={[1.1, 1.3, 1.1]} />
        </group>
      ))}

      {/* Carved voussoir arch rings + protruding stone keystones */}
      {archGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={rimMat} position={[0, 0, 0.88]} />
      ))}
      <mesh position={[0, 1.0, 0.92]} material={rimMat}>
        <boxGeometry args={[0.38, 0.42, 0.24]} />
      </mesh>
      <mesh position={[-6.75, 0.1, 0.92]} material={rimMat}>
        <boxGeometry args={[0.28, 0.3, 0.2]} />
      </mesh>
      <mesh position={[6.75, 0.1, 0.92]} material={rimMat}>
        <boxGeometry args={[0.28, 0.3, 0.2]} />
      </mesh>

      {/* Front & back carved stone handrails & deck cornice */}
      {railGeos.map((g, i) => (
        <mesh key={`f-${i}`} geometry={g} material={i === 2 ? rimMat : railMat} position={[0, 0, 0.82]} />
      ))}
      <mesh geometry={railGeos[0]} material={railMat} position={[0, 0, -0.78]} />

      {/* Carved stone balusters */}
      {balusters.map((b, i) => (
        <mesh
          key={i}
          geometry={balusterGeo}
          material={railMat}
          position={[b.x, b.y + 0.26, 0.82]}
          rotation={[0, 0, b.rot]}
        />
      ))}

      {/* Ornate stone lantern posts with lotus finials & warm glow halos */}
      {posts.map(([x, y], idx) => (
        <group key={idx} position={[x, y, 0.82]}>
          <mesh material={stoneMat}>
            <boxGeometry args={[0.24, 0.64, 0.24]} />
          </mesh>
          <mesh position={[0, 0.35, 0]} material={rimMat}>
            <boxGeometry args={[0.32, 0.08, 0.32]} />
          </mesh>
          <mesh geometry={lanternSpheres} material={glowMat} position={[0, 0.5, 0]} />
          <mesh position={[0, 0.5, 0.06]} material={haloMat}>
            <planeGeometry args={[1.35, 1.35]} />
          </mesh>
          <mesh position={[0, 0.64, 0]} material={goldTrimMat}>
            <torusGeometry args={[0.125, 0.015, 6, 16]} />
          </mesh>
          <mesh position={[0, 0.69, 0]} material={railMat}>
            <coneGeometry args={[0.1, 0.14, 6]} />
          </mesh>
        </group>
      ))}

      {/* Festive red silk swags draped between bridge balustrade posts */}
      {swagGeos.map((g, i) => (
        <mesh key={`swag-${i}`} geometry={g} material={redSilkMat} />
      ))}

      {/* Instanced cherry-blossom & warm golden fairy-light garlands along all arches & bridge face */}
      <instancedMesh
        ref={garlandBlossomRef}
        args={[blossomPuffGeo, garlandPinkMat, garlandPoints.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={fairyBulbRef}
        args={[fairyGeo, fairyLightMat, garlandPoints.length]}
        frustumCulled={false}
      />

      {/* Traditional Red Chinese Knots (中国结) with gold accents & silk tassels on bridge piers */}
      {[-9.35, -3.95, 3.95, 9.35].map((kx, i) => {
        const ky = Math.abs(kx) < 5 ? 0.05 : -0.42;
        return (
          <group key={`knot-${i}`} position={[kx, ky, 0.98]}>
            {/* Outer diamond knot frame */}
            <mesh rotation={[0, 0, Math.PI / 4]} material={redSilkMat}>
              <boxGeometry args={[0.52, 0.52, 0.08]} />
            </mesh>
            {/* Inner woven gold-trimmed diamond */}
            <mesh rotation={[0, 0, Math.PI / 4]} position={[0, 0, 0.03]} material={goldTrimMat}>
              <boxGeometry args={[0.32, 0.32, 0.05]} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]} position={[0, 0, 0.05]} material={redSilkMat}>
              <boxGeometry args={[0.2, 0.2, 0.04]} />
            </mesh>
            {/* Hanging crimson silk tassel */}
            <mesh position={[0, -0.58, 0.02]} material={redSilkMat}>
              <cylinderGeometry args={[0.028, 0.065, 0.52, 8]} />
            </mesh>
            <mesh position={[0, -0.34, 0.02]} material={goldTrimMat}>
              <sphereGeometry args={[0.055, 8, 8]} />
            </mesh>
          </group>
        );
      })}

      {/* 11 Detailed Ribbed Crimson Chinese Lanterns suspended under all 3 stone arches */}
      {archLanterns.map((al, i) => (
        <group
          key={`arch-l-${i}`}
          position={[al.x, al.y + al.chordLen, 0.46]}
          scale={al.scale}
          ref={(el) => {
            archLanternGroupRefs.current[i] = el;
          }}
        >
          {/* Suspension cord from stone arch soffit */}
          <mesh position={[0, -al.chordLen * 0.5, 0]} material={goldTrimMat}>
            <cylinderGeometry args={[0.009, 0.009, al.chordLen, 6]} />
          </mesh>
          <group position={[0, -al.chordLen - 0.19, 0]}>
            {/* Top gold hanging ring & stepped lacquer-gold cap */}
            <mesh position={[0, 0.23, 0]} material={goldTrimMat}>
              <torusGeometry args={[0.034, 0.008, 6, 12]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={lacquerCapMat}>
              <cylinderGeometry args={[0.095, 0.125, 0.042, 12]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldTrimMat}>
              <torusGeometry args={[0.122, 0.014, 6, 16]} />
            </mesh>
            {/* Sculpted ribbed crimson-red silk lantern body */}
            <mesh geometry={archLanternBodyGeo} material={redLanternMat} />
            {/* Bottom stepped lacquer-gold collar & rim */}
            <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldTrimMat}>
              <torusGeometry args={[0.122, 0.014, 6, 16]} />
            </mesh>
            <mesh position={[0, -0.2, 0]} material={lacquerCapMat}>
              <cylinderGeometry args={[0.125, 0.095, 0.042, 12]} />
            </mesh>
            {/* Gold knot bead + layered crimson silk tassel (流苏) */}
            <mesh position={[0, -0.245, 0]} material={goldTrimMat}>
              <sphereGeometry args={[0.034, 8, 8]} />
            </mesh>
            <mesh position={[0, -0.37, 0]} material={redSilkMat}>
              <cylinderGeometry args={[0.016, 0.04, 0.24, 8]} />
            </mesh>
            <mesh position={[0, -0.49, 0]} material={goldTrimMat}>
              <cylinderGeometry args={[0.04, 0.02, 0.03, 8]} />
            </mesh>
            {/* Warm crimson glow halo */}
            <mesh position={[0, 0, 0.16]} material={redHaloMat}>
              <planeGeometry args={[1.55, 1.55]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* 2 Ornate Pier Accent Red Lanterns perched above the central Red Chinese Knots */}
      {[-3.95, 3.95].map((px, idx) => (
        <group
          key={`pier-l-${idx}`}
          position={[px, 0.72, 1.04]}
          scale={1.14}
          ref={(el) => {
            archLanternGroupRefs.current[archLanterns.length + idx] = el;
          }}
        >
          <mesh position={[0, 0.22, 0]} material={goldTrimMat}>
            <torusGeometry args={[0.036, 0.009, 6, 12]} />
          </mesh>
          <mesh position={[0, 0.195, 0]} material={lacquerCapMat}>
            <cylinderGeometry args={[0.1, 0.13, 0.044, 12]} />
          </mesh>
          <mesh position={[0, 0.175, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldTrimMat}>
            <torusGeometry args={[0.126, 0.014, 6, 16]} />
          </mesh>
          <mesh geometry={archLanternBodyGeo} material={redLanternMat} />
          <mesh position={[0, -0.175, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldTrimMat}>
            <torusGeometry args={[0.126, 0.014, 6, 16]} />
          </mesh>
          <mesh position={[0, -0.195, 0]} material={lacquerCapMat}>
            <cylinderGeometry args={[0.13, 0.1, 0.044, 12]} />
          </mesh>
          <mesh position={[0, -0.24, 0]} material={goldTrimMat}>
            <sphereGeometry args={[0.036, 8, 8]} />
          </mesh>
          <mesh position={[0, -0.36, 0]} material={redSilkMat}>
            <cylinderGeometry args={[0.018, 0.042, 0.22, 8]} />
          </mesh>
          <mesh position={[0, 0, 0.18]} material={redHaloMat}>
            <planeGeometry args={[1.65, 1.65]} />
          </mesh>
        </group>
      ))}

      {/* Warm crimson-gold arch reflection bounce light */}
      <pointLight position={[0, 0.2, 0.5]} color="#ff6a2b" intensity={4.5} distance={14} decay={1.6} />

    </group>
  );
}
