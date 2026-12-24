import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createMoonTexture } from '@/three/sceneryTextures';

interface MoonProps {
  darkness: number;
  reducedMotion: boolean;
}

const MOON_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MOON_FRAG = `
  uniform sampler2D uMap;
  uniform float uFade;
  uniform float uTime;
  uniform float uDarkness;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 0.992) discard;

    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 col = texture2D(uMap, vUv).rgb;

    // Authentic photographic lunar detail infused with warm golden-yellow luminous radiance
    col = pow(max(col, vec3(0.0)), vec3(0.9));
    col *= vec3(1.24, 1.08, 0.70) * (0.98 + 0.2 * z);
    // Bright warm golden-yellow lunar limb glow
    col += vec3(1.0, 0.86, 0.44) * pow(1.0 - z, 2.5) * 0.28;

    float edge = smoothstep(0.992, 0.968, r);
    col *= mix(1.0, 0.45, clamp(uDarkness, 0.0, 1.0));
    gl_FragColor = vec4(col * uFade * 1.42, edge);
  }
`;

const HALO_FRAG = `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float fall = max(0.0, 1.0 - r);
    float glow = pow(fall, 2.3) * 0.42 + pow(fall, 5.2) * 0.58;
    float a = glow * uStrength;
    gl_FragColor = vec4(uColor, a);
  }
`;

const CLOUD_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Volumetric-style realistic drifting night clouds with backlit golden-silver moonlight
 * piercing through thin cloud edges whenever clouds drift across the moon.
 */
const CLOUD_FRAG = `
  uniform float uTime;
  uniform vec3 uMoonPos;
  uniform float uDarkness;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Soft horizontal & vertical feathering so cloud layer has zero hard edges
    float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
    float edgeY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
    float mask = edgeX * edgeY;
    if (mask <= 0.002) discard;

    // Slowly drifting multi-layered wispy cloud field
    vec2 p1 = vec2(vUv.x * 5.2 - uTime * 0.018, vUv.y * 2.6 + 0.4);
    vec2 p2 = vec2(vUv.x * 8.4 - uTime * 0.029 + 3.1, vUv.y * 3.8 - 1.2);
    float n1 = fbm(p1);
    float n2 = fbm(p2 + vec2(n1 * 0.65, -n1 * 0.35));
    float density = smoothstep(0.46, 0.84, n1 * 0.68 + n2 * 0.44);

    // Subtle wispy veil passing right across the moon corridor
    float alpha = density * mask * 0.56 * mix(1.0, 0.45, clamp(uDarkness, 0.0, 1.0));
    if (alpha < 0.004) discard;

    // Compute alignment to the moon so moonlight pierces & silver-lines clouds near the moon
    vec2 toMoon = vWorldPos.xy - uMoonPos.xy;
    float moonDist = length(toMoon);
    float nearMoon = exp(-pow(moonDist / 11.5, 2.0));
    float directMoon = exp(-pow(moonDist / 5.4, 2.0));

    // Thin cloud wisps near the moon glow brilliantly as moonlight cuts through them
    float silverEdge = smoothstep(0.08, 0.45, density) * (1.0 - smoothstep(0.45, 0.92, density));
    vec3 shadowCol = vec3(0.11, 0.13, 0.21);
    vec3 midCol = vec3(0.24, 0.25, 0.34);
    vec3 moonPierceCol = vec3(1.0, 0.91, 0.68);

    vec3 col = mix(shadowCol, midCol, smoothstep(0.2, 0.85, n2));
    // Warm golden-ivory backlit scatter & luminous silver lining when clouds cross the moon
    col = mix(col, moonPierceCol, clamp(nearMoon * (0.42 + silverEdge * 0.95) + directMoon * 0.55, 0.0, 0.95));
    col += moonPierceCol * directMoon * (0.35 + silverEdge * 0.85);

    gl_FragColor = vec4(col, alpha);
  }
`;

export function Moon({ darkness, reducedMotion }: MoonProps) {
  const { size } = useThree();
  const isPortrait = size.height > size.width;
  const wideHaloRef = useRef<THREE.Mesh | null>(null);
  const tightHaloRef = useRef<THREE.Mesh | null>(null);

  const fallbackTex = useMemo(() => createMoonTexture(), []);

  const moonX = isPortrait ? 8.2 : 16.5;
  const moonY = 29.8;
  const moonZ = -76;

  const moonMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: fallbackTex },
          uFade: { value: 1 },
          uTime: { value: 0 },
          uDarkness: { value: 0 },
        },
        vertexShader: MOON_VERT,
        fragmentShader: MOON_FRAG,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        fog: false,
      }),
    [fallbackTex],
  );

  // Load high-resolution photorealistic lunar photograph seamlessly
  useEffect(() => {
    let disposed = false;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load('/art/moon-real.jpg', (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      loadedTex = tex;
      moonMat.uniforms.uMap.value = tex;
    });
    return () => {
      disposed = true;
      loadedTex?.dispose();
    };
  }, [moonMat]);

  const wideHaloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(1.0, 0.84, 0.44) },
          uStrength: { value: 0.42 },
        },
        vertexShader: MOON_VERT,
        fragmentShader: HALO_FRAG,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );

  const tightHaloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(1.0, 0.92, 0.62) },
          uStrength: { value: 0.58 },
        },
        vertexShader: MOON_VERT,
        fragmentShader: HALO_FRAG,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );

  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uMoonPos: { value: new THREE.Vector3(moonX, moonY, moonZ) },
          uDarkness: { value: 0 },
        },
        vertexShader: CLOUD_VERT,
        fragmentShader: CLOUD_FRAG,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        fog: false,
      }),
    [moonX],
  );

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
      moonMat.dispose();
      wideHaloMat.dispose();
      tightHaloMat.dispose();
      cloudMat.dispose();
    };
  }, [fallbackTex, moonMat, wideHaloMat, tightHaloMat, cloudMat]);

  useFrame((state, delta) => {
    const dt = Math.min(0.08, delta);
    const t = state.clock.elapsedTime;
    moonMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    moonMat.uniforms.uDarkness.value = THREE.MathUtils.damp(
      moonMat.uniforms.uDarkness.value,
      darkness,
      2.2,
      dt,
    );

    cloudMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    cloudMat.uniforms.uDarkness.value = moonMat.uniforms.uDarkness.value;
    (cloudMat.uniforms.uMoonPos.value as THREE.Vector3).set(moonX, moonY, moonZ);

    const breathe = reducedMotion ? 1 : 1 + Math.sin(t * 0.42) * 0.032;
    if (wideHaloRef.current) wideHaloRef.current.scale.setScalar(breathe);
    if (tightHaloRef.current) tightHaloRef.current.scale.setScalar(0.95 + (breathe - 1) * 0.55);
    wideHaloMat.uniforms.uStrength.value =
      (0.42 - darkness * 0.1) * (reducedMotion ? 1 : 0.96 + Math.sin(t * 0.42 + 0.8) * 0.04);
    tightHaloMat.uniforms.uStrength.value = 0.58 - darkness * 0.12;
  });

  return (
    <group>
      {/* Moon positioned high & up-right in the deep sky (z = -76) */}
      <group position={[moonX, moonY, moonZ]}>
        <mesh ref={wideHaloRef} position={[0, 0, -1.5]} material={wideHaloMat} renderOrder={-7}>
          <planeGeometry args={[34, 34]} />
        </mesh>
        <mesh ref={tightHaloRef} position={[0, 0, -1.0]} material={tightHaloMat} renderOrder={-7}>
          <planeGeometry args={[13.0, 13.0]} />
        </mesh>
        <mesh material={moonMat} renderOrder={-6}>
          <circleGeometry args={[3.85, 128]} />
        </mesh>
      </group>

      {/* Realistic drifting high-altitude night clouds passing in front of the moon with backlit golden silver-lining */}
      <mesh position={[0, 24.5, -66]} material={cloudMat} renderOrder={-5}>
        <planeGeometry args={[145, 34]} />
      </mesh>
    </group>
  );
}
