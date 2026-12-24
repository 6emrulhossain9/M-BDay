import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createBoatLanternTexture,
  createWoodPlankTexture,
  createWovenBambooTexture,
} from '@/three/sceneryTextures';
import { createRadialGlowTexture } from '@/three/textures';

export interface FireworkRiverFlash {
  x: number;
  intensity: number;
  r: number;
  g: number;
  b: number;
}

export interface FireworkFlashSlot {
  x: number;
  y: number;
  z: number;
  intensity: number;
  r: number;
  g: number;
  b: number;
}

const RIVER_VERT = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWaveH;

  float vertexWave(vec2 p, float t) {
    float w = sin(p.x * 0.42 + p.y * 0.55 + t * 0.95) * 0.055;
    w += sin(p.x * -0.78 + p.y * 0.85 - t * 1.25) * 0.032;
    w += cos(p.x * 1.45 + p.y * 1.35 + t * 1.55) * 0.016;
    return w;
  }

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    // Real 3D surface swell fades gently near the far bank embankment
    float amp = smoothstep(1.0, 0.72, uv.y) * smoothstep(0.0, 0.08, uv.y);
    float wh = vertexWave(vec2(wp.x, wp.z), uTime) * amp;
    wp.y += wh;
    vWaveH = wh;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const RIVER_FRAG = `
  uniform float uTime;
  uniform float uShimmer;
  uniform float uDarkness;
  uniform float uMoonX;
  uniform float uFlashX0;
  uniform float uFlashInt0;
  uniform vec3 uFlashCol0;
  uniform float uFlashX1;
  uniform float uFlashInt1;
  uniform vec3 uFlashCol1;
  uniform float uFlashX2;
  uniform float uFlashInt2;
  uniform vec3 uFlashCol2;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWaveH;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float swell(vec2 p, float t) {
    float h = sin(p.x * 0.46 + p.y * 0.38 + t * 0.68) * 0.088;
    h += sin(p.x * -0.92 + p.y * 0.74 - t * 0.92) * 0.052;
    h += sin(p.x * 2.15 + p.y * 1.65 + t * 1.24) * 0.026;
    h += sin(p.x * 4.4 - p.y * 3.5 - t * 1.56) * 0.013;
    h += sin(p.x * 9.2 + p.y * 6.8 + t * 2.05) * 0.0055;
    h += cos(p.x * 15.5 - p.y * 11.2 + t * 2.45) * 0.0024;
    return h;
  }

  void main() {
    vec2 p = vec2(vWorldPos.x, vWorldPos.z);
    float t = uTime;

    float e = 0.075;
    float h0 = swell(p, t);
    float hx = swell(p + vec2(e, 0.0), t);
    float hz = swell(p + vec2(0.0, e), t);
    vec3 normal = normalize(vec3((h0 - hx) * 9.6, 1.0, (h0 - hz) * 9.6));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), 3.6);

    float depthMix = clamp(vUv.y, 0.0, 1.0);
    vec3 deepWater = vec3(0.006, 0.012, 0.024);
    vec3 midWater = vec3(0.014, 0.026, 0.046);
    vec3 horizonRefl = vec3(0.068, 0.092, 0.125);
    vec3 warmRefl = vec3(0.42, 0.20, 0.085);
    vec3 col = mix(deepWater, midWater, smoothstep(0.0, 0.8, depthMix));
    col = mix(col, horizonRefl, smoothstep(0.48, 1.0, depthMix) * 0.45);

    float sheenMix = smoothstep(0.16, 1.0, depthMix);
    vec3 sakuraRefl = vec3(0.24, 0.16, 0.24);
    vec3 sheenCol = mix(sakuraRefl, warmRefl, sheenMix * 0.42);
    col = mix(col, sheenCol, clamp(fresnel * 0.88 + 0.03, 0.0, 0.48));

    float crest = smoothstep(-0.03, 0.04, h0);
    float width = mix(2.25, 0.58, depthMix);
    float sway = sin(p.y * 0.42 + t * 0.55) * 0.32 + sin(p.y * 1.05 - t * 0.42) * 0.11;
    float moonDist = (p.x - uMoonX - sway) / width;
    float moonColumn = exp(-moonDist * moonDist * 0.82);
    float dashField = 0.5 + 0.5 * sin(p.y * 2.6 + sin(p.x * 0.78 + t * 0.65) * 1.45);
    float dash = smoothstep(0.3, 0.92, dashField + crest * 0.22);
    float moonReflection = moonColumn * dash * (0.2 + 0.64 * crest);
    // Bright warm golden-yellow lunar reflection shimmering across ripples
    col += vec3(1.0, 0.86, 0.50) * moonReflection * (0.62 + depthMix * 0.58);
    float softMoonPath = exp(-moonDist * moonDist * 0.2) * smoothstep(0.08, 0.9, depthMix);
    col += vec3(0.38, 0.30, 0.16) * softMoonPath * 0.12;

    // Crisp dancing specular glints along realistic liquid wave crests
    vec3 lightDir = normalize(vec3(0.2, 0.82, -0.54));
    vec3 halfDir = normalize(lightDir + viewDir);
    float specular = pow(max(dot(normal, halfDir), 0.0), 96.0);
    float microSpec = pow(max(dot(normal, normalize(vec3(-0.12, 0.76, -0.64) + viewDir)), 0.0), 120.0);
    col += vec3(1.0, 0.9, 0.62) * specular * 0.58 + vec3(1.0, 0.72, 0.78) * microSpec * 0.24;

    // Warm golden-amber reflection lanes from bridge & bank lanterns
    float lanternWidth = mix(0.86, 0.3, depthMix);
    float laneA = exp(-pow((p.x + 9.2) / lanternWidth, 2.0));
    float laneB = exp(-pow((p.x + 5.2) / lanternWidth, 2.0));
    float laneC = exp(-pow((p.x + 1.8) / lanternWidth, 2.0));
    float laneD = exp(-pow((p.x - 2.2) / lanternWidth, 2.0));
    float laneE = exp(-pow((p.x - 5.8) / lanternWidth, 2.0));
    float laneF = exp(-pow((p.x - 9.6) / lanternWidth, 2.0));
    float rippleMask = smoothstep(0.24, 0.92, 0.5 + 0.5 * sin(p.y * 3.4 + t * 0.78 + h0 * 13.0));
    // Rich glowing reflections from bridge arch red lanterns, boat lantern, and riverside halls
    float boatLane = exp(-pow((p.x + 5.6) / 0.72, 2.0)) * smoothstep(0.52, 0.08, depthMix);
    float centerArchGlow = exp(-pow(p.x / 2.6, 2.0)) * smoothstep(0.25, 0.85, depthMix);
    float leftArchGlow = exp(-pow((p.x + 6.75) / 1.8, 2.0)) * smoothstep(0.25, 0.85, depthMix);
    float rightArchGlow = exp(-pow((p.x - 6.75) / 1.8, 2.0)) * smoothstep(0.25, 0.85, depthMix);
    float goldMask = (laneA * 0.58 + laneC * 0.72 + laneE * 0.66 + boatLane * 1.45) * rippleMask;
    float redMask = (laneB * 0.62 + laneD * 0.58 + laneF * 0.62 + (centerArchGlow * 0.95 + leftArchGlow * 0.78 + rightArchGlow * 0.78)) * rippleMask;
    col += vec3(1.0, 0.68, 0.26) * goldMask * (0.14 + 0.24 * crest);
    col += vec3(1.0, 0.32, 0.16) * redMask * (0.11 + 0.18 * crest);

    // Multi-firework live reflections rippling across the water waves
    float flashRipple = (0.28 + 0.72 * crest) * (0.42 + 0.58 * rippleMask);
    float flashWidth = mix(3.9, 1.5, depthMix);
    if (uFlashInt0 > 0.005) {
      float fDist0 = (p.x - uFlashX0 - sway * 0.85) / flashWidth;
      float flashCol0 = exp(-fDist0 * fDist0 * 0.58);
      col += uFlashCol0 * flashCol0 * flashRipple * uFlashInt0 * 0.58;
      col += uFlashCol0 * fresnel * uFlashInt0 * 0.1;
    }
    if (uFlashInt1 > 0.005) {
      float fDist1 = (p.x - uFlashX1 - sway * 0.85) / flashWidth;
      float flashCol1 = exp(-fDist1 * fDist1 * 0.58);
      col += uFlashCol1 * flashCol1 * flashRipple * uFlashInt1 * 0.52;
      col += uFlashCol1 * fresnel * uFlashInt1 * 0.08;
    }
    if (uFlashInt2 > 0.005) {
      float fDist2 = (p.x - uFlashX2 - sway * 0.85) / flashWidth;
      float flashCol2 = exp(-fDist2 * fDist2 * 0.58);
      col += uFlashCol2 * flashCol2 * flashRipple * uFlashInt2 * 0.46;
    }

    // Subtle gold-ink wave crest lines inspired by wish-moon.jpg & festival-sky.jpg
    float crossWave = sin(p.x * 1.2 + p.y * 2.75 + t * 1.15)
      * sin(p.x * -0.68 + p.y * 3.9 - t * 0.88);
    float crossGlint = smoothstep(0.24, 0.68, crossWave) * crest;
    col += vec3(0.32, 0.34, 0.25) * crossGlint * (0.1 + depthMix * 0.22);

    float facets = smoothstep(0.022, 0.062, h0 + vWaveH * 0.5) * (0.55 + 0.45 * sin(p.y * 1.85 - t * 0.45));
    col += vec3(0.2, 0.28, 0.26) * fresnel * facets * 0.032;

    col += vec3(0.35, 0.33, 0.22) * uShimmer * (0.012 + 0.032 * facets) * moonColumn;

    float bankFade = smoothstep(0.84, 1.0, vUv.y);
    col = mix(col, vec3(0.026, 0.05, 0.056), bankFade * 0.55);
    col *= mix(1.0, 0.42, clamp(uDarkness, 0.0, 1.0));

    col += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;

    gl_FragColor = vec4(col, 1.0);
  }
`;


/** Traditional Chinese covered wooden sampan boat (乌篷船) in the lower-left foreground with bow lantern & oar */
function SampanBoat({ reducedMotion }: { reducedMotion: boolean }) {
  const boatRef = useRef<THREE.Group | null>(null);
  const lanternSwingRef = useRef<THREE.Group | null>(null);

  // Helper profile curves for an authentic tapered Jiangnan sampan hull
  const { hullGeo, portRailGeo, stbdRailGeo, canopyGeo, canopyRibGeos, poleGeo, bowLanternGeo } = useMemo(() => {
    const stations = 26;
    const xMin = -1.98;
    const xMax = 2.08;

    const beamAt = (u: number) => Math.pow(Math.sin(u * Math.PI), 0.62) * 0.64;
    const keelYAt = (u: number) => {
      const c = (u - 0.48) * 2; // -0.96..1.04
      return -0.24 + c * c * 0.44 + (u > 0.5 ? (u - 0.5) * 0.14 : 0);
    };
    const gunwaleYAt = (u: number) => {
      const c = (u - 0.48) * 2;
      return 0.18 + c * c * 0.24 + (u > 0.5 ? (u - 0.5) * 0.14 : 0);
    };

    // Build lofted 3D tapered hull shell (7 cross-section points per station)
    const ringPts = 7;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const portPts: THREE.Vector3[] = [];
    const stbdPts: THREE.Vector3[] = [];

    for (let i = 0; i <= stations; i += 1) {
      const u = i / stations;
      const x = THREE.MathUtils.lerp(xMin, xMax, u);
      const halfB = Math.max(0.018, beamAt(u));
      const yK = keelYAt(u);
      const yG = gunwaleYAt(u);
      const chineB = halfB * 0.66;
      const midB = halfB * 0.92;
      const yChine = THREE.MathUtils.lerp(yK, yG, 0.18);
      const yMid = THREE.MathUtils.lerp(yK, yG, 0.62);

      const profile: Array<[number, number, number]> = [
        [x, yG, -halfB],
        [x, yMid, -midB],
        [x, yChine, -chineB],
        [x, yK, 0],
        [x, yChine, chineB],
        [x, yMid, midB],
        [x, yG, halfB],
      ];

      portPts.push(new THREE.Vector3(x, yG + 0.015, -halfB));
      stbdPts.push(new THREE.Vector3(x, yG + 0.015, halfB));

      for (let j = 0; j < ringPts; j += 1) {
        positions.push(profile[j][0], profile[j][1], profile[j][2]);
        uvs.push(u * 2.2, j / (ringPts - 1));
      }

      if (i < stations) {
        const rowA = i * ringPts;
        const rowB = (i + 1) * ringPts;
        for (let j = 0; j < ringPts - 1; j += 1) {
          indices.push(rowA + j, rowB + j, rowB + j + 1);
          indices.push(rowA + j, rowB + j + 1, rowA + j + 1);
        }
      }
    }

    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    hGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hGeo.setIndex(indices);
    hGeo.computeVertexNormals();

    const pRail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(portPts), 36, 0.032, 7, false);
    const sRail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stbdPts), 36, 0.032, 7, false);

    // Upright arched woven bamboo canopy (乌篷) lofted along x in [-0.92, 0.56]
    const axSegs = 14;
    const arcSegs = 18;
    const cPos: number[] = [];
    const cUv: number[] = [];
    const cIdx: number[] = [];
    const canopyX0 = -0.92;
    const canopyX1 = 0.56;

    const canopyPoint = (x: number, theta: number, pad = 0) => {
      const u = THREE.MathUtils.clamp((x - xMin) / (xMax - xMin), 0.1, 0.9);
      const halfW = beamAt(u) * 0.96 + pad;
      const baseY = gunwaleYAt(u) - 0.04;
      const archH = 0.68 + Math.sin(((x - canopyX0) / (canopyX1 - canopyX0)) * Math.PI) * 0.06 + pad;
      return new THREE.Vector3(x, baseY + Math.sin(theta) * archH, Math.cos(theta) * halfW);
    };

    for (let ix = 0; ix <= axSegs; ix += 1) {
      const tx = ix / axSegs;
      const x = THREE.MathUtils.lerp(canopyX0, canopyX1, tx);
      for (let ia = 0; ia <= arcSegs; ia += 1) {
        const ta = ia / arcSegs;
        const theta = ta * Math.PI;
        const pt = canopyPoint(x, theta, 0);
        cPos.push(pt.x, pt.y, pt.z);
        cUv.push(tx * 1.8, ta * 1.6);
      }
      if (ix < axSegs) {
        const stride = arcSegs + 1;
        for (let ia = 0; ia < arcSegs; ia += 1) {
          const a = ix * stride + ia;
          const b = (ix + 1) * stride + ia;
          cIdx.push(a, b, b + 1, a, b + 1, a + 1);
        }
      }
    }
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    cGeo.setIndex(cIdx);
    cGeo.computeVertexNormals();

    // 5 arched dark bamboo hoop ribs hugging the exact canopy curve
    const ribXs = [-0.91, -0.54, -0.18, 0.18, 0.55];
    const ribs = ribXs.map((rx) => {
      const pts: THREE.Vector3[] = [];
      for (let ia = 0; ia <= 18; ia += 1) {
        pts.push(canopyPoint(rx, (ia / 18) * Math.PI, 0.016));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.024, 6, false);
    });

    // Curved wooden bow lantern pole with overhanging hook
    const poleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.28, 0.12, 0.08),
      new THREE.Vector3(1.42, 0.62, 0.1),
      new THREE.Vector3(1.52, 1.06, 0.1),
      new THREE.Vector3(1.66, 1.18, 0.1),
      new THREE.Vector3(1.78, 1.11, 0.1),
    ]);
    const pGeo = new THREE.TubeGeometry(poleCurve, 20, 0.022, 7, false);

    // Traditional rounded cylindrical paper lantern for the bow
    const lProfile = [
      new THREE.Vector2(0.04, -0.19),
      new THREE.Vector2(0.11, -0.17),
      new THREE.Vector2(0.145, -0.09),
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.145, 0.09),
      new THREE.Vector2(0.11, 0.17),
      new THREE.Vector2(0.04, 0.19),
    ];
    const lGeo = new THREE.LatheGeometry(lProfile, 16);

    return {
      hullGeo: hGeo,
      portRailGeo: pRail,
      stbdRailGeo: sRail,
      canopyGeo: cGeo,
      canopyRibGeos: ribs,
      poleGeo: pGeo,
      bowLanternGeo: lGeo,
    };
  }, []);

  const woodTex = useMemo(() => createWoodPlankTexture(), []);
  const bambooTex = useMemo(() => createWovenBambooTexture(), []);
  const boatLanternTex = useMemo(() => createBoatLanternTexture(), []);
  const glowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 224, 148, 0.92)', 'rgba(255, 148, 48, 0.36)', 128),
    [],
  );

  const woodMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: woodTex,
        bumpMap: woodTex,
        bumpScale: 0.04,
        color: '#8c664a',
        roughness: 0.84,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    [woodTex],
  );
  const darkWoodMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#2b1b12', roughness: 0.9, metalness: 0.04 }),
    [],
  );
  const bambooMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: bambooTex,
        bumpMap: bambooTex,
        bumpScale: 0.05,
        color: '#a88660',
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    [bambooTex],
  );
  const lanternMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: boatLanternTex,
        color: new THREE.Color(1.42, 1.18, 0.82),
        toneMapped: false,
      }),
    [boatLanternTex],
  );
  const lanternHaloMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(1.4, 0.94, 0.42),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [glowTex],
  );
  const tasselMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#b81c22', emissive: '#4a080c', emissiveIntensity: 0.3, roughness: 0.7 }),
    [],
  );

  useEffect(() => {
    return () => {
      hullGeo.dispose();
      portRailGeo.dispose();
      stbdRailGeo.dispose();
      canopyGeo.dispose();
      canopyRibGeos.forEach((g) => g.dispose());
      poleGeo.dispose();
      bowLanternGeo.dispose();
      woodTex.dispose();
      bambooTex.dispose();
      boatLanternTex.dispose();
      glowTex.dispose();
      woodMat.dispose();
      darkWoodMat.dispose();
      bambooMat.dispose();
      lanternMat.dispose();
      lanternHaloMat.dispose();
      tasselMat.dispose();
    };
  }, [
    hullGeo,
    portRailGeo,
    stbdRailGeo,
    canopyGeo,
    canopyRibGeos,
    poleGeo,
    bowLanternGeo,
    woodTex,
    bambooTex,
    boatLanternTex,
    glowTex,
    woodMat,
    darkWoodMat,
    bambooMat,
    lanternMat,
    lanternHaloMat,
    tasselMat,
  ]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (boatRef.current) {
      boatRef.current.position.y = -1.58 + Math.sin(t * 0.92 + 0.7) * 0.032;
      boatRef.current.rotation.z = Math.sin(t * 0.72) * 0.022;
      boatRef.current.rotation.x = Math.cos(t * 0.62) * 0.016;
    }
    if (lanternSwingRef.current) {
      lanternSwingRef.current.rotation.z = Math.sin(t * 1.45 + 0.5) * 0.06;
      lanternSwingRef.current.rotation.x = Math.cos(t * 1.15) * 0.035;
    }
  });

  return (
    <group ref={boatRef} position={[-6.2, -1.58, -2.55]} rotation={[0, 0.28, 0]} scale={1.04}>
      {/* Tapered planked wooden sampan hull + curved gunwale rails */}
      <mesh geometry={hullGeo} material={woodMat} />
      <mesh geometry={portRailGeo} material={darkWoodMat} />
      <mesh geometry={stbdRailGeo} material={darkWoodMat} />

      {/* Interior deck floorboards & wooden cross-thwarts (benches) */}
      <mesh position={[0.04, -0.09, 0]} material={darkWoodMat}>
        <boxGeometry args={[2.55, 0.04, 0.74]} />
      </mesh>
      {[-1.12, 0.74, 1.24].map((bx, i) => (
        <mesh key={i} position={[bx, 0.14 + (i === 2 ? 0.08 : 0), 0]} material={woodMat}>
          <boxGeometry args={[0.26, 0.045, i === 2 ? 0.74 : 1.02]} />
        </mesh>
      ))}

      {/* Upright arched woven bamboo canopy (乌篷) + 5 structural bamboo hoop ribs */}
      <mesh geometry={canopyGeo} material={bambooMat} />
      {canopyRibGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={darkWoodMat} />
      ))}

      {/* Traditional wooden sculling oar resting on the stern & dipping into the river */}
      <group position={[-1.42, 0.24, 0.44]} rotation={[0.24, 0.28, 0.58]}>
        <mesh material={woodMat}>
          <cylinderGeometry args={[0.02, 0.028, 2.25, 8]} />
        </mesh>
        {/* Sculpted flat wooden paddle blade at the water end */}
        <mesh position={[0, -1.18, 0]} scale={[1.0, 1.0, 0.22]} material={woodMat}>
          <cylinderGeometry args={[0.075, 0.11, 0.64, 8]} />
        </mesh>
        {/* Grip handle collar */}
        <mesh position={[0, 1.05, 0]} material={darkWoodMat}>
          <cylinderGeometry args={[0.026, 0.026, 0.18, 8]} />
        </mesh>
      </group>

      {/* Curved bow lantern pole & swaying glowing warm-gold paper lantern */}
      <mesh geometry={poleGeo} material={darkWoodMat} />
      <group ref={lanternSwingRef} position={[1.77, 1.1, 0.1]}>
        <mesh position={[0, -0.07, 0]} material={darkWoodMat}>
          <cylinderGeometry args={[0.006, 0.006, 0.14, 5]} />
        </mesh>
        <mesh position={[0, -0.32, 0]} geometry={bowLanternGeo} material={lanternMat} />
        <mesh position={[0, -0.14, 0]} material={darkWoodMat}>
          <cylinderGeometry args={[0.085, 0.115, 0.036, 12]} />
        </mesh>
        <mesh position={[0, -0.5, 0]} material={darkWoodMat}>
          <cylinderGeometry args={[0.115, 0.085, 0.036, 12]} />
        </mesh>
        <mesh position={[0, -0.61, 0]} material={tasselMat}>
          <cylinderGeometry args={[0.014, 0.024, 0.18, 6]} />
        </mesh>
        <mesh position={[0, -0.32, 0.08]} material={lanternHaloMat}>
          <planeGeometry args={[1.35, 1.35]} />
        </mesh>
        <pointLight position={[0, -0.32, 0]} color="#ffad48" intensity={4.2} distance={10} decay={1.5} />
      </group>
    </group>
  );
}

export function River({
  shimmerActive,
  darkness,
  reducedMotion,
  flashRef,
  flashSlotsRef,
}: {
  shimmerActive: boolean;
  darkness: number;
  reducedMotion: boolean;
  flashRef?: MutableRefObject<FireworkRiverFlash>;
  flashSlotsRef?: MutableRefObject<FireworkFlashSlot[]>;
}) {
  const { size } = useThree();
  const moonX = size.height > size.width ? 5.8 : 11.2;
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const waterPetalsRef = useRef<THREE.InstancedMesh | null>(null);
  const petalDummy = useMemo(() => new THREE.Object3D(), []);
  const floatingPetals = useMemo(() => {
    let seed = 8831;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return Array.from({ length: 160 }, () => ({
      x: (rnd() - 0.5) * 34,
      z: -8.5 + rnd() * 14.5,
      scale: 0.08 + rnd() * 0.11,
      rotY: rnd() * Math.PI * 2,
      drift: 0.12 + rnd() * 0.22,
      phase: rnd() * Math.PI * 2,
      tint: rnd(),
    }));
  }, []);
  const waterPetalGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(-0.45, 0.2, -0.5, 0.85, -0.1, 1.0);
    s.lineTo(0, 0.82);
    s.lineTo(0.1, 1.0);
    s.bezierCurveTo(0.5, 0.85, 0.45, 0.2, 0, 0);
    const g = new THREE.ShapeGeometry(s, 5);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const waterPetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffd6e4',
        emissive: '#78344c',
        emissiveIntensity: 0.32,
        roughness: 0.55,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uShimmer: { value: 0 },
          uDarkness: { value: 0 },
          uMoonX: { value: moonX },
          uFlashX0: { value: 0 },
          uFlashInt0: { value: 0 },
          uFlashCol0: { value: new THREE.Color('#FFD27A') },
          uFlashX1: { value: 0 },
          uFlashInt1: { value: 0 },
          uFlashCol1: { value: new THREE.Color('#FF9DB7') },
          uFlashX2: { value: 0 },
          uFlashInt2: { value: 0 },
          uFlashCol2: { value: new THREE.Color('#61E2B3') },
        },
        vertexShader: RIVER_VERT,
        fragmentShader: RIVER_FRAG,
      }),
    [],
  );

  useEffect(() => {
    const mesh = waterPetalsRef.current;
    if (mesh) {
      const c = new THREE.Color();
      floatingPetals.forEach((p, i) => {
        if (p.tint < 0.35) c.set('#fff0f5');
        else if (p.tint < 0.72) c.set('#ffcadc');
        else c.set('#f59db8');
        mesh.setColorAt(i, c);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    return () => {
      mat.dispose();
      waterPetalGeo.dispose();
      waterPetalMat.dispose();
    };
  }, [mat, waterPetalGeo, waterPetalMat, floatingPetals]);

  useFrame((state, delta) => {
    const dt = Math.min(0.1, delta);
    if (!matRef.current) return;
    matRef.current.uniforms.uMoonX.value = moonX;
    matRef.current.uniforms.uTime.value = reducedMotion
      ? 0
      : state.clock.elapsedTime;
    matRef.current.uniforms.uShimmer.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uShimmer.value,
      shimmerActive ? 1 : 0,
      1.6,
      dt,
    );
    matRef.current.uniforms.uDarkness.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uDarkness.value,
      darkness,
      2.2,
      dt,
    );

    if (waterPetalsRef.current) {
      const tWater = reducedMotion ? 0 : state.clock.elapsedTime;
      for (let i = 0; i < floatingPetals.length; i += 1) {
        const p = floatingPetals[i];
        const px = ((p.x + tWater * p.drift + 17) % 34) - 17;
        const pz = p.z + Math.sin(tWater * 0.45 + p.phase) * 0.16;
        const bob = Math.sin(px * 0.46 + pz * 0.38 + tWater * 0.68) * 0.032;
        petalDummy.position.set(px, -1.70 + bob, pz);
        petalDummy.rotation.set(
          Math.sin(tWater * 0.8 + p.phase) * 0.08,
          p.rotY + tWater * 0.12,
          Math.cos(tWater * 0.7 + p.phase) * 0.08,
        );
        petalDummy.scale.setScalar(p.scale);
        petalDummy.updateMatrix();
        waterPetalsRef.current.setMatrixAt(i, petalDummy.matrix);
      }
      waterPetalsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flashSlotsRef && flashSlotsRef.current.length >= 3) {
      const slots = flashSlotsRef.current;
      matRef.current.uniforms.uFlashX0.value = slots[0].x;
      matRef.current.uniforms.uFlashInt0.value = slots[0].intensity;
      (matRef.current.uniforms.uFlashCol0.value as THREE.Color).setRGB(slots[0].r, slots[0].g, slots[0].b);

      matRef.current.uniforms.uFlashX1.value = slots[1].x;
      matRef.current.uniforms.uFlashInt1.value = slots[1].intensity;
      (matRef.current.uniforms.uFlashCol1.value as THREE.Color).setRGB(slots[1].r, slots[1].g, slots[1].b);

      matRef.current.uniforms.uFlashX2.value = slots[2].x;
      matRef.current.uniforms.uFlashInt2.value = slots[2].intensity;
      (matRef.current.uniforms.uFlashCol2.value as THREE.Color).setRGB(slots[2].r, slots[2].g, slots[2].b);
    } else if (flashRef) {
      const f = flashRef.current;
      f.intensity = Math.max(0, f.intensity - dt * 1.8);
      matRef.current.uniforms.uFlashX0.value = f.x;
      matRef.current.uniforms.uFlashInt0.value = f.intensity;
      (matRef.current.uniforms.uFlashCol0.value as THREE.Color).setRGB(f.r, f.g, f.b);
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.75, -1.5]}>
        <planeGeometry args={[66, 26, 72, 36]} />
        <primitive object={mat} attach="material" ref={matRef} />
      </mesh>
      <instancedMesh
        ref={waterPetalsRef}
        args={[waterPetalGeo, waterPetalMat, floatingPetals.length]}
        frustumCulled={false}
      />
      <SampanBoat reducedMotion={reducedMotion} />
    </group>
  );
}
