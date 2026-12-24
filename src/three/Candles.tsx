import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRadialGlowTexture } from '@/three/textures';

interface CandlesProps {
  candlesLit: boolean[];
  blowIntensity: number;
  reducedMotion: boolean;
  onTapCandle: (index: number) => void;
}

const FLAME_VERT = `
  uniform float uTime;
  uniform float uPhase;
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float h = clamp(uv.y, 0.0, 1.0);
    float sway = sin(uTime * 11.0 + uPhase) * 0.028 * h + sin(uTime * 23.0 + uPhase * 2.0) * 0.012 * h;
    pos.x += sway + uBend * h * h * 0.32;
    pos.y *= mix(1.0, 0.52, clamp(uBend, 0.0, 1.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLAME_FRAG = `
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float y = clamp(vUv.y, 0.0, 1.0);
    float cx = 0.5 + sin(y * 7.0) * 0.018 * y;
    float halfWidth = 0.34 * sin(pow(y, 0.62) * 3.14159) * (1.0 - y * 0.34);
    float dist = abs(vUv.x - cx) / max(halfWidth, 0.0001);
    float mask = smoothstep(1.15, 0.2, dist) * smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.84, y);
    if (mask < 0.012) discard;

    float core = smoothstep(0.75, 0.05, dist);
    vec3 outer = vec3(1.25, 0.32, 0.06);
    vec3 mid = vec3(1.85, 0.92, 0.22);
    vec3 inner = vec3(2.1, 1.85, 1.12);
    vec3 blueBase = vec3(0.22, 0.4, 1.2);

    vec3 col = mix(outer, mid, smoothstep(0.0, 0.68, core));
    col = mix(col, inner, smoothstep(0.42, 0.9, core) * smoothstep(0.18, 0.72, y));
    float blueZone = smoothstep(0.24, 0.0, y) * smoothstep(1.0, 0.25, dist);
    col = mix(col, blueBase, blueZone * 0.72);

    float alpha = mask * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

const CANDLE_POSITIONS: [number, number][] = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
  return [Math.cos(angle) * 0.58, Math.sin(angle) * 0.58];
});

// 6 cheerful pastel-rainbow colors for classic spiral birthday candles
const RAINBOW_COLORS = [
  '#f59ab2', // Soft Rose Pink
  '#f8d88a', // Buttercream Yellow
  '#f7b6c8', // Blush Sakura Pink
  '#a6dec4', // Soft Pastel Mint
  '#f4c2a2', // Warm Peach Cream
  '#c8b4ee', // Soft Pastel Lavender
];

function createSpiralCandleTexture(baseHex: string): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, W, H);

    // Crisp diagonal white spiral stripes wrapping seamlessly around the candle
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.lineWidth = 18;
    for (let offset = -H; offset < H * 2; offset += 56) {
      ctx.beginPath();
      ctx.moveTo(0, offset);
      ctx.lineTo(W, offset + 112);
      ctx.stroke();
    }

    // Subtle thin pastel-gold highlight along the spiral edge
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.lineWidth = 3;
    for (let offset = -H; offset < H * 2; offset += 56) {
      ctx.beginPath();
      ctx.moveTo(0, offset + 10);
      ctx.lineTo(W, offset + 122);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function Candles({
  candlesLit,
  blowIntensity,
  reducedMotion,
  onTapCandle,
}: CandlesProps) {
  const smokeARefs = useRef<(THREE.Mesh | null)[]>([]);
  const smokeBRefs = useRef<(THREE.Mesh | null)[]>([]);
  const wishSparkRefs = useRef<(THREE.Mesh | null)[]>([]);
  const haloRefs = useRef<(THREE.Mesh | null)[]>([]);
  const smokeProgress = useRef<number[]>(candlesLit.map(() => 0));
  const flameOpacity = useRef<number[]>(candlesLit.map((l) => (l ? 1 : 0)));
  const [hoveredCandle, setHoveredCandle] = useState<number | null>(null);

  const glowTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 236, 190, 0.95)', 'rgba(255, 150, 60, 0.55)', 128),
    [],
  );

  const spiralTextures = useMemo(
    () => RAINBOW_COLORS.map((hex) => createSpiralCandleTexture(hex)),
    [],
  );

  const candleMats = useMemo(
    () =>
      spiralTextures.map(
        (tex, idx) =>
          new THREE.MeshPhysicalMaterial({
            map: tex,
            color: '#FFFFFF',
            roughness: 0.42,
            metalness: 0.01,
            clearcoat: 0.24,
            clearcoatRoughness: 0.38,
            emissive: RAINBOW_COLORS[idx],
            emissiveIntensity: 0.14,
          }),
      ),
    [spiralTextures],
  );

  const holderMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff7ec',
        roughness: 0.35,
        metalness: 0.06,
      }),
    [],
  );
  const wickMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1F1614' }), []);
  const emberMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 0.8, 0.25),
        toneMapped: false,
      }),
    [],
  );
  const flameMats = useMemo(
    () =>
      CANDLE_POSITIONS.map(
        (_, i) =>
          new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: 0 },
              uPhase: { value: i * 1.37 },
              uBend: { value: 0 },
              uOpacity: { value: 1 },
            },
            vertexShader: FLAME_VERT,
            fragmentShader: FLAME_FRAG,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [],
  );
  const haloMats = useMemo(
    () =>
      CANDLE_POSITIONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: new THREE.Color(1.0, 0.72, 0.38),
            transparent: true,
            opacity: 0.5,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
            fog: false,
          }),
      ),
    [glowTex],
  );
  const smokeAMats = useMemo(
    () =>
      CANDLE_POSITIONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: '#CFD8DF',
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [glowTex],
  );
  const smokeBMats = useMemo(
    () =>
      CANDLE_POSITIONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: '#BAC8D4',
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [glowTex],
  );
  const wishSparkMats = useMemo(
    () =>
      CANDLE_POSITIONS.map(
        () =>
          new THREE.MeshBasicMaterial({
            map: glowTex,
            color: new THREE.Color(1.5, 1.15, 0.55),
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [glowTex],
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const isLit = hoveredCandle !== null && candlesLit[hoveredCandle];
    document.body.style.cursor = isLit ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredCandle, candlesLit]);

  useEffect(() => {
    return () => {
      glowTex.dispose();
      spiralTextures.forEach((t) => t.dispose());
      candleMats.forEach((m) => m.dispose());
      holderMat.dispose();
      wickMat.dispose();
      emberMat.dispose();
      flameMats.forEach((m) => m.dispose());
      haloMats.forEach((m) => m.dispose());
      smokeAMats.forEach((m) => m.dispose());
      smokeBMats.forEach((m) => m.dispose());
      wishSparkMats.forEach((m) => m.dispose());
    };
  }, [
    glowTex,
    spiralTextures,
    candleMats,
    holderMat,
    wickMat,
    emberMat,
    flameMats,
    haloMats,
    smokeAMats,
    smokeBMats,
    wishSparkMats,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.06, delta);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < CANDLE_POSITIONS.length; i += 1) {
      const lit = candlesLit[i];
      flameOpacity.current[i] = THREE.MathUtils.damp(
        flameOpacity.current[i],
        lit ? 1 : 0,
        lit ? 8 : 11,
        dt,
      );
      const fm = flameMats[i];
      fm.uniforms.uTime.value = reducedMotion ? 0 : t;
      fm.uniforms.uBend.value = THREE.MathUtils.damp(
        fm.uniforms.uBend.value,
        lit ? blowIntensity : 0,
        9,
        dt,
      );
      fm.uniforms.uOpacity.value = flameOpacity.current[i];

      const halo = haloRefs.current[i];
      if (halo) {
        const flick = reducedMotion
          ? 1
          : 0.9 + Math.sin(t * 13.0 + i * 2.1) * 0.06 + Math.sin(t * 7.3 + i) * 0.04;
        halo.scale.setScalar((0.42 + 0.05 * flick) * (0.55 + 0.45 * flameOpacity.current[i]));
        haloMats[i].opacity = flameOpacity.current[i] * 0.62 * flick;
      }

      if (!lit && smokeProgress.current[i] < 1) {
        smokeProgress.current[i] = Math.min(1, smokeProgress.current[i] + dt * 0.44);
      } else if (lit) {
        smokeProgress.current[i] = 0;
      }
      const sp = smokeProgress.current[i];

      const smokeA = smokeARefs.current[i];
      if (smokeA) {
        smokeA.visible = !lit && sp > 0 && sp < 1;
        if (smokeA.visible) {
          smokeA.position.y = 0.64 + sp * 1.45;
          smokeA.position.x = Math.sin(t * 2.1 + i * 1.7) * 0.18 * sp;
          smokeA.scale.set(0.26 + sp * 0.88, 0.42 + sp * 1.18, 1);
          smokeA.rotation.z = Math.sin(t * 1.4 + i) * 0.38 * sp;
          smokeAMats[i].opacity = Math.sin(Math.min(1, sp * 1.15) * Math.PI * 0.5) * (1 - sp) * 0.46;
        }
      }

      const smokeB = smokeBRefs.current[i];
      if (smokeB) {
        const spB = Math.max(0, (sp - 0.16) / 0.84);
        smokeB.visible = !lit && spB > 0 && spB < 1;
        if (smokeB.visible) {
          smokeB.position.y = 0.62 + spB * 1.12;
          smokeB.position.x = -Math.sin(t * 1.8 + i * 2.2) * 0.15 * spB;
          smokeB.scale.set(0.2 + spB * 0.72, 0.34 + spB * 0.92, 1);
          smokeBMats[i].opacity = Math.sin(spB * Math.PI) * 0.32;
        }
      }

      const spark = wishSparkRefs.current[i];
      if (spark) {
        spark.visible = !lit && sp > 0 && sp < 0.95;
        if (spark.visible) {
          spark.position.y = 0.66 + sp * 2.1;
          spark.position.x = Math.cos(t * 2.6 + i * 1.9) * 0.22 * sp;
          spark.scale.setScalar(0.18 * (1 - sp * 0.4));
          wishSparkMats[i].opacity = Math.sin(sp * Math.PI) * 0.9;
        }
      }
    }
  });

  return (
    <group position={[0, 1.56, 0]}>
      {CANDLE_POSITIONS.map(([x, z], idx) => (
        <group
          key={idx}
          position={[x, 0, z]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredCandle(idx);
          }}
          onPointerOut={() => setHoveredCandle((cur) => (cur === idx ? null : cur))}
          onClick={(e) => {
            e.stopPropagation();
            if (candlesLit[idx]) onTapCandle(idx);
          }}
        >
          {/* Simple cute birthday candle base cup */}
          <mesh position={[0, 0.025, 0]} material={holderMat}>
            <cylinderGeometry args={[0.068, 0.075, 0.05, 14]} />
          </mesh>
          {/* Slim rainbow spiral candle body */}
          <mesh position={[0, 0.26, 0]} material={candleMats[idx]}>
            <cylinderGeometry args={[0.044, 0.048, 0.46, 18]} />
          </mesh>
          {/* Wick */}
          <mesh position={[0, 0.525, 0]} material={wickMat}>
            <cylinderGeometry args={[0.007, 0.009, 0.08, 6]} />
          </mesh>
          <mesh position={[0, 0.565, 0]} material={emberMat} visible={candlesLit[idx]}>
            <sphereGeometry args={[0.012, 6, 6]} />
          </mesh>
          <mesh
            ref={(el) => {
              haloRefs.current[idx] = el;
            }}
            position={[0, 0.72, 0]}
            material={haloMats[idx]}
            renderOrder={4}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh position={[0, 0.715, 0]} material={flameMats[idx]} renderOrder={5}>
            <planeGeometry args={[0.25, 0.39]} />
          </mesh>
          <mesh
            ref={(el) => {
              smokeARefs.current[idx] = el;
            }}
            visible={false}
            material={smokeAMats[idx]}
            renderOrder={3}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh
            ref={(el) => {
              smokeBRefs.current[idx] = el;
            }}
            visible={false}
            material={smokeBMats[idx]}
            renderOrder={3}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh
            ref={(el) => {
              wishSparkRefs.current[idx] = el;
            }}
            visible={false}
            material={wishSparkMats[idx]}
            renderOrder={6}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
