import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createNebulaTexture } from '@/three/sceneryTextures';
import { createSparkTexture } from '@/three/textures';
import type { FireworkFlashSlot } from '@/three/River';

interface SkyProps {
  shimmerActive: boolean;
  darkness: number;
  reducedMotion: boolean;
  flashSlotsRef?: MutableRefObject<FireworkFlashSlot[]>;
}

const SKY_VERT = `
  varying vec3 vWorldDir;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform sampler2D uNebula;
  uniform float uTime;
  uniform float uShimmer;
  uniform float uDarkness;
  uniform vec3 uMoonDir;
  uniform vec3 uFlashDir0;
  uniform vec3 uFlashCol0;
  uniform float uFlashInt0;
  uniform vec3 uFlashDir1;
  uniform vec3 uFlashCol1;
  uniform float uFlashInt1;
  varying vec3 vWorldDir;
  varying vec2 vUv;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, -0.2, 1.0);

    vec3 zenith = vec3(0.014, 0.028, 0.064);
    vec3 upper = vec3(0.028, 0.056, 0.112);
    vec3 mid = vec3(0.064, 0.102, 0.156);
    vec3 horizon = vec3(0.138, 0.164, 0.204);
    vec3 ember = vec3(0.28, 0.145, 0.095);

    float t2 = smoothstep(0.2, 0.52, h);
    float t3 = smoothstep(0.46, 0.92, h);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, h));
    col = mix(col, upper, t2);
    col = mix(col, zenith, t3);

    float az = atan(dir.x, -dir.z);
    float glowAz = exp(-pow((az + 0.34) * 1.25, 2.0));
    float glowBand = exp(-pow(max(h, 0.0) * 7.2, 2.0));
    col += ember * glowAz * glowBand * 0.78;

    float tealAz = exp(-pow((az + 1.35) * 1.1, 2.0));
    col += vec3(0.14, 0.4, 0.46) * tealAz * glowBand * 0.26;

    // Warm golden-ivory lunar atmospheric scatter
    float moonAmt = max(dot(dir, uMoonDir), 0.0);
    float moonHalo = pow(moonAmt, 12.0) * 0.28 + pow(moonAmt, 3.0) * 0.065;
    col += vec3(0.82, 0.76, 0.58) * moonHalo * 0.72;

    vec3 neb = texture2D(uNebula, vUv).rgb;
    float nebFade = smoothstep(-0.02, 0.18, h);
    col += neb * nebFade * 0.34;

    // Living golden-jade aurora ribbons when all 8 wishes shine
    float auroraMask = exp(-pow((h - 0.2) * 6.0, 2.0));
    float wave1 = sin(dir.x * 4.6 + uTime * 0.35) * 0.5 + 0.5;
    float wave2 = sin(dir.x * 9.0 - uTime * 0.22 + dir.z * 3.0) * 0.5 + 0.5;
    vec3 auroraCol = mix(vec3(0.32, 0.92, 0.74), vec3(1.0, 0.82, 0.44), wave2);
    col += auroraCol * uShimmer * auroraMask * (0.07 + 0.11 * wave1);

    // Subtle drifting cirrus clouds that also catch firework light
    float cirrus = sin(az * 7.0 + uTime * 0.015 + 0.6) * sin(h * 31.0 - az * 11.0 + 1.3);
    float cirrusMask = smoothstep(0.45, 0.94, 0.5 + 0.5 * cirrus) * smoothstep(0.08, 0.42, h);
    col += vec3(0.018, 0.036, 0.044) * cirrusMask;

    // Subtle localized sky-cloud glow right around distant firework bursts (never washes whole sky)
    if (uFlashInt0 > 0.004) {
      float d0 = max(dot(dir, uFlashDir0), 0.0);
      float glow0 = pow(d0, 16.0) * 0.22 + pow(d0, 6.0) * 0.042;
      col += uFlashCol0 * glow0 * uFlashInt0 * (1.0 + cirrusMask * 1.15);
    }
    if (uFlashInt1 > 0.004) {
      float d1 = max(dot(dir, uFlashDir1), 0.0);
      float glow1 = pow(d1, 16.0) * 0.20 + pow(d1, 6.0) * 0.038;
      col += uFlashCol1 * glow1 * uFlashInt1 * (1.0 + cirrusMask * 1.15);
    }

    col *= mix(1.0, 0.28, clamp(uDarkness, 0.0, 1.0));

    float dither = (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col + dither, 1.0);
  }
`;

const STAR_VERT = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 color;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw1 = sin(uTime * (0.85 + fract(aPhase) * 2.1) + aPhase * 17.0);
    float tw2 = sin(uTime * (2.3 + fract(aPhase * 3.1) * 1.8) - aPhase * 9.0);
    float tw = 0.62 + 0.26 * tw1 + 0.12 * tw2;
    vAlpha = mix(1.0, clamp(tw, 0.28, 1.15), uTwinkle);
    gl_PointSize = aSize * uPixelRatio * (0.8 + 0.34 * vAlpha);
  }
`;

const STAR_FRAG = `
  uniform sampler2D uMap;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 tex = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
  }
`;

const METEOR_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const METEOR_FRAG = `
  uniform float uOpacity;
  uniform vec3 uTint;
  varying vec2 vUv;
  void main() {
    float head = smoothstep(0.0, 1.0, vUv.x);
    float tail = pow(head, 2.2);
    float core = pow(head, 12.0) * exp(-pow((vUv.y - 0.5) * 4.2, 2.0));
    float width = exp(-pow((vUv.y - 0.5) * 7.2, 2.0));
    float a = (tail * width + core * 0.95) * uOpacity;
    if (a < 0.004) discard;
    vec3 col = mix(uTint, vec3(1.85, 1.72, 1.35), smoothstep(0.55, 1.0, head));
    gl_FragColor = vec4(col, a);
  }
`;

interface MeteorSlot {
  active: boolean;
  progress: number;
  speed: number;
  cooldown: number;
  startX: number;
  startY: number;
  z: number;
  dirX: number;
  dropY: number;
  angle: number;
  scaleX: number;
}

const METEOR_COUNT = 3;
const _tmpDir = new THREE.Vector3();

export function Sky({ shimmerActive, darkness, reducedMotion, flashSlotsRef }: SkyProps) {
  const { gl } = useThree();
  const meteorRefs = useRef<(THREE.Mesh | null)[]>([]);
  const meteorStates = useRef<MeteorSlot[]>([
    { active: false, progress: 0, speed: 1.15, cooldown: 1.8, startX: -16, startY: 16, z: -44, dirX: 1, dropY: 7.2, angle: -0.36, scaleX: 1 },
    { active: false, progress: 0, speed: 1.32, cooldown: 5.2, startX: 18, startY: 19, z: -48, dirX: -1, dropY: 6.4, angle: Math.PI + 0.32, scaleX: 0.85 },
    { active: false, progress: 0, speed: 1.05, cooldown: 9.4, startX: -12, startY: 20, z: -46, dirX: 1, dropY: 8.0, angle: -0.42, scaleX: 1.15 },
  ]);

  const nebulaTex = useMemo(() => createNebulaTexture(), []);
  const sparkTex = useMemo(() => createSparkTexture(), []);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uNebula: { value: nebulaTex },
          uTime: { value: 0 },
          uShimmer: { value: 0 },
          uDarkness: { value: 0 },
          uMoonDir: { value: new THREE.Vector3(16.5, 29.8, -76).normalize() },
          uFlashDir0: { value: new THREE.Vector3(0, 0.3, -1).normalize() },
          uFlashCol0: { value: new THREE.Color('#FFD27A') },
          uFlashInt0: { value: 0 },
          uFlashDir1: { value: new THREE.Vector3(0, 0.3, -1).normalize() },
          uFlashCol1: { value: new THREE.Color('#FF9DB7') },
          uFlashInt1: { value: 0 },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [nebulaTex],
  );

  const meteorMats = useMemo(
    () =>
      [
        new THREE.Color(0.76, 0.94, 0.98),
        new THREE.Color(1.0, 0.88, 0.65),
        new THREE.Color(0.84, 0.9, 1.0),
      ].map(
        (tint) =>
          new THREE.ShaderMaterial({
            uniforms: {
              uOpacity: { value: 0 },
              uTint: { value: tint },
            },
            vertexShader: METEOR_VERT,
            fragmentShader: METEOR_FRAG,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            fog: false,
          }),
      ),
    [],
  );

  const starGeo = useMemo(() => {
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const c = new THREE.Color();
    let seed = 90210;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i += 1) {
      const theta = rnd() * Math.PI * 2;
      const phi = Math.acos(0.03 + rnd() * 0.96);
      const r = 76 + rnd() * 12;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;

      const tint = rnd();
      if (tint < 0.22) c.set('#FFE6B3');       // Warm Gongbi gold dust star
      else if (tint < 0.42) c.set('#FFF9E8');  // Ivory star
      else if (tint < 0.66) c.set('#D4E5E2');  // Jade-silver star
      else if (tint < 0.86) c.set('#BFD6FF');  // Cool sapphire star
      else c.set('#FFD0A0');                   // Warm amber star

      const bright = 0.88 + rnd() * 0.68;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;

      const tier = rnd();
      sizes[i] =
        tier > 0.96
          ? 5.6 + rnd() * 3.0
          : tier > 0.78
            ? 3.1 + rnd() * 1.8
            : 1.6 + rnd() * 1.4;
      phases[i] = rnd() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, []);

  const starMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: sparkTex },
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(2, gl.getPixelRatio()) },
          uTwinkle: { value: 1 },
        },
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [gl, sparkTex],
  );

  useEffect(() => {
    return () => {
      skyMat.dispose();
      meteorMats.forEach((m) => m.dispose());
      starMat.dispose();
      starGeo.dispose();
      nebulaTex.dispose();
      sparkTex.dispose();
    };
  }, [skyMat, meteorMats, starMat, starGeo, nebulaTex, sparkTex]);

  useFrame((state, delta) => {
    const dt = Math.min(0.1, delta);
    const t = state.clock.elapsedTime;
    skyMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    skyMat.uniforms.uShimmer.value = THREE.MathUtils.damp(
      skyMat.uniforms.uShimmer.value,
      shimmerActive ? 1 : 0,
      1.4,
      dt,
    );
    skyMat.uniforms.uDarkness.value = THREE.MathUtils.damp(
      skyMat.uniforms.uDarkness.value,
      darkness,
      2.2,
      dt,
    );

    // Sync top 2 firework flashes to sky dome illumination
    if (flashSlotsRef && flashSlotsRef.current.length >= 2) {
      const f0 = flashSlotsRef.current[0];
      const f1 = flashSlotsRef.current[1];
      _tmpDir.set(f0.x, Math.max(1.5, f0.y), f0.z - 12).normalize();
      (skyMat.uniforms.uFlashDir0.value as THREE.Vector3).copy(_tmpDir);
      (skyMat.uniforms.uFlashCol0.value as THREE.Color).setRGB(f0.r, f0.g, f0.b);
      skyMat.uniforms.uFlashInt0.value = f0.intensity;

      _tmpDir.set(f1.x, Math.max(1.5, f1.y), f1.z - 12).normalize();
      (skyMat.uniforms.uFlashDir1.value as THREE.Vector3).copy(_tmpDir);
      (skyMat.uniforms.uFlashCol1.value as THREE.Color).setRGB(f1.r, f1.g, f1.b);
      skyMat.uniforms.uFlashInt1.value = f1.intensity;
    }

    starMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    starMat.uniforms.uTwinkle.value = reducedMotion ? 0 : 1;

    // Pool of 3 independent shooting stars streaking gracefully across the upper sky
    for (let i = 0; i < METEOR_COUNT; i += 1) {
      const m = meteorRefs.current[i];
      const ms = meteorStates.current[i];
      const mat = meteorMats[i];
      if (!m || !ms || !mat) continue;

      if (reducedMotion || darkness > 0.55) {
        m.visible = false;
        mat.uniforms.uOpacity.value = 0;
        continue;
      }

      if (!ms.active) {
        ms.cooldown -= dt;
        m.visible = false;
        if (ms.cooldown <= 0) {
          ms.active = true;
          ms.progress = 0;
          ms.dirX = Math.random() > 0.45 ? 1 : -1;
          ms.startX = ms.dirX > 0 ? -24 + Math.random() * 14 : 24 - Math.random() * 14;
          ms.startY = 12.5 + Math.random() * 9.5;
          ms.z = -36 - Math.random() * 8;
          ms.dropY = 5.5 + Math.random() * 4.2;
          ms.speed = 0.95 + Math.random() * 0.55;
          ms.scaleX = 0.8 + Math.random() * 0.65;
          const runX = 18 + Math.random() * 6;
          ms.angle = Math.atan2(-ms.dropY, ms.dirX * runX);
        }
      } else {
        ms.progress += dt * ms.speed;
        if (ms.progress >= 1) {
          ms.active = false;
          ms.cooldown = 3.2 + Math.random() * 5.8 + i * 1.4;
          m.visible = false;
          mat.uniforms.uOpacity.value = 0;
        } else {
          m.visible = true;
          const p = ms.progress;
          const ease = 1 - Math.pow(1 - p, 1.35);
          m.position.set(
            ms.startX + ms.dirX * ease * 21,
            ms.startY - ease * ms.dropY,
            ms.z,
          );
          m.rotation.z = ms.angle;
          m.scale.set(ms.scaleX * (0.7 + Math.sin(p * Math.PI) * 0.5), 1, 1);
          mat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.92;
        }
      }
    }
  });

  return (
    <group>
      <mesh renderOrder={-10} material={skyMat}>
        <sphereGeometry args={[95, 48, 32]} />
      </mesh>
      <points geometry={starGeo} material={starMat} frustumCulled={false} renderOrder={-9} />
      {meteorMats.map((mat, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meteorRefs.current[i] = el;
          }}
          visible={false}
          material={mat}
          renderOrder={-5}
        >
          <planeGeometry args={[5.4, 0.2]} />
        </mesh>
      ))}
    </group>
  );
}
