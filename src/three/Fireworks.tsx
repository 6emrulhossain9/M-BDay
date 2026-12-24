import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playFireworkBurst } from '@/audio/sfx';
import { config } from '@/config';
import { createSparkTexture } from '@/three/textures';

interface FireworksProps {
  active: boolean;
  triggerCount: number;
  isPortrait: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  onBurst?: () => void;
  onFlash?: (x: number, y: number, z: number, color: THREE.Color) => void;
}

interface ParticlePool {
  count: number;
  pos: Float32Array;
  vel: Float32Array;
  col: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  targetX: Float32Array;
  targetY: Float32Array;
  targetZ: Float32Array;
  isFormed: Uint8Array;
  size: Float32Array;
  alpha: Float32Array;
  phase: Float32Array;
  gravity: Float32Array;
  drag: Float32Array;
}

interface FlashLightState {
  intensity: number;
  x: number;
  y: number;
  z: number;
  color: THREE.Color;
}

const PALETTE = [
  new THREE.Color('#FF0618'), // Pure bright crimson red
  new THREE.Color('#00F258'), // Pure vivid emerald green
  new THREE.Color('#0C6AFF'), // Pure electric royal blue
  new THREE.Color('#FF0A20'), // Vivid festival red
  new THREE.Color('#08EA62'), // Bright spring green
  new THREE.Color('#1878FF'), // Deep sky sapphire blue
  new THREE.Color('#FFCC00'), // Vivid imperial gold
  new THREE.Color('#00EAFF'), // Bright cyan sparkle
  new THREE.Color('#FF168A'), // Vivid magenta accent
];

const FIREWORK_VERT = `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uProjScale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = max(0.2, -mv.z);
    gl_PointSize = clamp(aSize * uProjScale / dist, 1.0, 130.0);
  }
`;

const FIREWORK_FRAG = `
  uniform sampler2D uMap;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.004) discard;
    vec4 tex = texture2D(uMap, gl_PointCoord);
    float a = tex.a * vAlpha;
    if (a < 0.004) discard;
    vec3 vivid = vColor * (1.32 + tex.r * 0.52);
    gl_FragColor = vec4(vivid * tex.rgb, a);
  }
`;

function sampleTextPoints(
  lines: string[],
  fontSpec: string,
  maxPoints: number,
  worldWidth: number,
  centerY: number,
): { x: number; y: number }[] {
  if (typeof document === 'undefined') return [];
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = lines.length > 1 ? 380 : 220;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lineHeight = canvas.height / (lines.length + 0.35);
  lines.forEach((line, i) => {
    const y = lineHeight * (i + 0.68);
    ctx.fillText(line, canvas.width * 0.5, y);
  });

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const hits: { x: number; y: number }[] = [];
  const step = 4;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const a = data[(y * canvas.width + x) * 4 + 3];
      if (a > 128) {
        hits.push({ x, y });
      }
    }
  }
  if (hits.length === 0) return [];

  const stride = Math.max(1, hits.length / maxPoints);
  const scale = worldWidth / canvas.width;
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < hits.length && out.length < maxPoints; i += stride) {
    const p = hits[Math.floor(i)];
    out.push({
      x: (p.x - canvas.width * 0.5) * scale,
      y: centerY - (p.y - canvas.height * 0.5) * scale,
    });
  }
  return out;
}

type BurstStyle = 'peony' | 'ring' | 'willow' | 'double' | 'chrysanthemum';

export function Fireworks(props: FireworksProps) {
  if (!props.active) return null;
  return <FireworksScene {...props} />;
}

function FireworksScene({
  active,
  triggerCount,
  isPortrait,
  isMobile,
  reducedMotion,
  onBurst,
  onFlash,
}: FireworksProps) {
  const maxParticles = isMobile ? 1150 : 2200;
  const timelineRef = useRef(0);
  const phaseRef = useRef(0);
  const cursorRef = useRef(0);
  const flashLightRefs = useRef<(THREE.PointLight | null)[]>([null, null, null]);
  const envDirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const envHemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const envFlashState = useRef({ intensity: 0, color: new THREE.Color('#FF0A1E'), x: 0, y: 12 });
  const flashStatesRef = useRef<FlashLightState[]>([
    { intensity: 0, x: 0, y: 5, z: -5, color: new THREE.Color('#FFE18A') },
    { intensity: 0, x: -4, y: 5, z: -5, color: new THREE.Color('#FF9DB7') },
    { intensity: 0, x: 4, y: 5, z: -5, color: new THREE.Color('#63E6B8') },
  ]);
  const flashSlotCursorRef = useRef(0);
  const lastBurstXRef = useRef(0);
  const lastTapRef = useRef(0);
  const autoTimerRef = useRef(0);
  const zhPointsRef = useRef<{ x: number; y: number }[]>([]);
  const namePointsRef = useRef<{ x: number; y: number }[]>([]);

  const pool = useMemo<ParticlePool>(() => {
    const pos = new Float32Array(maxParticles * 3);
    const vel = new Float32Array(maxParticles * 3);
    const col = new Float32Array(maxParticles * 3);
    const life = new Float32Array(maxParticles);
    const maxLife = new Float32Array(maxParticles);
    const targetX = new Float32Array(maxParticles);
    const targetY = new Float32Array(maxParticles);
    const targetZ = new Float32Array(maxParticles);
    const isFormed = new Uint8Array(maxParticles);
    const size = new Float32Array(maxParticles);
    const alpha = new Float32Array(maxParticles);
    const phase = new Float32Array(maxParticles);
    const gravity = new Float32Array(maxParticles);
    const drag = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i += 1) {
      pos[i * 3 + 1] = -999;
      life[i] = 0;
      gravity[i] = 1.65;
      drag[i] = 0.985;
    }
    return {
      count: maxParticles,
      pos,
      vel,
      col,
      life,
      maxLife,
      targetX,
      targetY,
      targetZ,
      isFormed,
      size,
      alpha,
      phase,
      gravity,
      drag,
    };
  }, [maxParticles]);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pool.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(pool.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(pool.size, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(pool.alpha, 1));
    return g;
  }, [pool]);

  const sparkTex = useMemo(() => createSparkTexture(), []);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: sparkTex },
          uProjScale: { value: 800 },
        },
        vertexShader: FIREWORK_VERT,
        fragmentShader: FIREWORK_FRAG,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
      }),
    [sparkTex],
  );

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
      sparkTex.dispose();
    };
  }, [geo, mat, sparkTex]);

  const baseSize = isMobile ? 0.50 : 0.44;

  const spawnFlash = (cx: number, cy: number, cz: number, color: THREE.Color) => {
    // Rotate through 3 environmental pointLights positioned at the real burst coordinates
    const slotIdx = flashSlotCursorRef.current % 3;
    flashSlotCursorRef.current += 1;
    const slot = flashStatesRef.current[slotIdx];
    slot.x = cx * 0.42;
    slot.y = Math.max(6.5, cy * 0.65);
    slot.z = -5.5;
    slot.intensity = 8.5;
    slot.color.copy(color);

    // Drive global directional + hemisphere firework wash across bridge, trees, buildings & mountains
    envFlashState.current.intensity = 1.15;
    envFlashState.current.color.copy(color);
    envFlashState.current.x = cx * 0.5;
    envFlashState.current.y = Math.max(8, cy);
    if (envDirLightRef.current) {
      envDirLightRef.current.color.copy(color);
      envDirLightRef.current.position.set(cx * 0.45, Math.max(10, cy), -12);
      envDirLightRef.current.intensity = 1.15;
    }
    if (envHemiLightRef.current) {
      envHemiLightRef.current.color.copy(color);
      envHemiLightRef.current.groundColor.copy(color).multiplyScalar(0.55);
      envHemiLightRef.current.intensity = 0.52;
    }

    const light = flashLightRefs.current[slotIdx];
    if (light) {
      light.position.set(slot.x, slot.y, slot.z);
      light.color.copy(color);
      light.intensity = slot.intensity;
    }

    onFlash?.(cx, cy, cz, color);

    const idx = cursorRef.current % pool.count;
    cursorRef.current += 1;
    pool.pos[idx * 3] = cx;
    pool.pos[idx * 3 + 1] = cy;
    pool.pos[idx * 3 + 2] = cz;
    pool.vel[idx * 3] = 0;
    pool.vel[idx * 3 + 1] = 0;
    pool.vel[idx * 3 + 2] = 0;
    pool.col[idx * 3] = Math.min(2.6, color.r * 2.2 + 0.45);
    pool.col[idx * 3 + 1] = Math.min(2.6, color.g * 2.2 + 0.45);
    pool.col[idx * 3 + 2] = Math.min(2.6, color.b * 2.2 + 0.45);
    pool.life[idx] = 0.01;
    pool.maxLife[idx] = 0.36;
    pool.isFormed[idx] = 0;
    pool.size[idx] = baseSize * (reducedMotion ? 3.5 : 6.2);
    pool.alpha[idx] = 1;
    pool.phase[idx] = 0;
    pool.gravity[idx] = 0;
    pool.drag[idx] = 0.86;
  };

  const spawnTrail = (cx: number, cy: number, cz: number) => {
    if (reducedMotion) return;
    const gold = PALETTE[0];
    const trailSteps = 16;
    for (let s = 0; s < trailSteps; s += 1) {
      const idx = cursorRef.current % pool.count;
      cursorRef.current += 1;
      const frac = s / trailSteps;
      pool.pos[idx * 3] = cx + (Math.random() - 0.5) * 0.14;
      pool.pos[idx * 3 + 1] = cy - frac * 4.2;
      pool.pos[idx * 3 + 2] = cz;
      pool.vel[idx * 3] = (Math.random() - 0.5) * 0.25;
      pool.vel[idx * 3 + 1] = -0.35 - frac * 0.5;
      pool.vel[idx * 3 + 2] = 0;
      pool.col[idx * 3] = gold.r * 1.5;
      pool.col[idx * 3 + 1] = gold.g * 1.25;
      pool.col[idx * 3 + 2] = gold.b * 0.88;
      pool.life[idx] = 0.01;
      pool.maxLife[idx] = 0.55 + (1 - frac) * 0.34;
      pool.isFormed[idx] = 0;
      pool.size[idx] = baseSize * (0.45 + (1 - frac) * 0.36);
      pool.alpha[idx] = 0.9;
      pool.phase[idx] = s * 0.6;
      pool.gravity[idx] = 0.95;
      pool.drag[idx] = 0.96;
    }
  };

  const launchBurst = (
    cx: number,
    cy: number,
    cz: number,
    count = 165,
    forcedStyle?: BurstStyle,
  ) => {
    const styles: BurstStyle[] = ['peony', 'ring', 'willow', 'double', 'chrysanthemum'];
    const style =
      forcedStyle ?? styles[Math.floor(Math.random() * styles.length)];
    const idx1 = Math.floor(Math.random() * PALETTE.length);
    const idx2 = (idx1 + 1 + Math.floor(Math.random() * (PALETTE.length - 1))) % PALETTE.length;
    const c1 = PALETTE[idx1];
    const c2 = PALETTE[idx2];
    const gold = PALETTE[0];
    const motionScale = reducedMotion ? 0.55 : 1;

    const n = new THREE.Vector3(
      Math.random() - 0.5,
      Math.random() - 0.5,
      (Math.random() - 0.5) * 0.5,
    ).normalize();
    const u = new THREE.Vector3(1, 0, 0);
    if (Math.abs(n.x) > 0.85) u.set(0, 1, 0);
    u.cross(n).normalize();
    const v = new THREE.Vector3().crossVectors(n, u).normalize();
    const tilt = Math.random() * Math.PI;
    const ringU = u
      .clone()
      .multiplyScalar(Math.cos(tilt))
      .addScaledVector(v, Math.sin(tilt));

    spawnTrail(cx, cy, cz);

    for (let i = 0; i < count; i += 1) {
      const idx = cursorRef.current % pool.count;
      cursorRef.current += 1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const rnd = Math.random();

      let vx = 0;
      let vy = 0;
      let vz = 0;
      let pSize = baseSize * (0.74 + rnd * 0.65);
      let lifeBase = 3.2 + Math.random() * 1.25;
      let grav = 1.55;
      let drag = 0.986;
      const isSprinkle = i % 5 === 0;
      let color = isSprinkle ? c2 : c1;
      if (isSprinkle) pSize *= 0.72;

      if (style === 'ring') {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.05;
        const speed = (5.4 + (Math.random() - 0.5) * 0.65) * motionScale;
        const x = Math.cos(a) * ringU.x + Math.sin(a) * ringU.z;
        const y = Math.cos(a) * ringU.y + Math.sin(a) * v.y;
        const z = Math.sin(a) * ringU.z * 0.45 + Math.sin(a) * 0.25;
        vx = x * speed;
        vy = y * speed;
        vz = z * speed * 0.6;
        color = i % 5 === 0 ? gold : c1;
        pSize *= 0.88;
        lifeBase = 3.3 + Math.random() * 0.85;
      } else if (style === 'willow') {
        const speed = (3.6 + Math.random() * 2.2) * motionScale;
        const th = Math.random() * Math.PI * 2;
        const yUnit = Math.random() * 1.5 - 0.25;
        const rad = Math.sqrt(Math.max(0.05, 1 - Math.min(1, yUnit * yUnit) * 0.55));
        vx = Math.cos(th) * rad * speed;
        vy = yUnit * speed * 1.12;
        vz = Math.sin(th) * rad * speed * 0.45;
        color = i % 6 === 0 ? PALETTE[4] : gold;
        pSize *= 0.84;
        lifeBase = 4.1 + Math.random() * 1.35;
        grav = 2.35;
        drag = 0.986;
      } else if (style === 'double') {
        const inner = i % 3 === 0;
        const speed = (inner ? 2.6 : 6.1) * (0.82 + Math.random() * 0.34) * motionScale;
        vx = Math.sin(phi) * Math.cos(theta) * speed;
        vy = Math.cos(phi) * speed * 0.95;
        vz = Math.sin(phi) * Math.sin(theta) * speed * 0.45;
        color = inner ? PALETTE[4] : c1;
        pSize *= inner ? 0.88 : 1.04;
        lifeBase = inner ? 2.6 + Math.random() * 0.7 : 3.4 + Math.random() * 1.05;
      } else if (style === 'chrysanthemum') {
        // Dense radial burst with crisp golden tips & long luminous hang time
        const layer = i % 4;
        const speed = (2.7 + layer * 1.25 + Math.random() * 0.55) * motionScale;
        vx = Math.sin(phi) * Math.cos(theta) * speed;
        vy = Math.cos(phi) * speed * 0.96;
        vz = Math.sin(phi) * Math.sin(theta) * speed * 0.42;
        color = layer === 3 ? gold : c1;
        pSize *= layer === 3 ? 1.1 : 0.78;
        lifeBase = 3.5 + Math.random() * 1.1;
        grav = 1.48;
        drag = 0.988;
      } else {
        // Radiant starburst streak rays: 3 stepped-speed sparks along the same radial angle
        const rayIdx = Math.floor(i / 3);
        const stepInRay = i % 3;
        const rayTheta = (rayIdx * 2.399963) % (Math.PI * 2);
        const rayPhi = Math.acos(1 - 2 * ((rayIdx + 0.5) / Math.max(1, Math.floor(count / 3))));
        const speed = (2.8 + stepInRay * 1.95 + Math.random() * 0.35) * motionScale;
        vx = Math.sin(rayPhi) * Math.cos(rayTheta) * speed;
        vy = Math.cos(rayPhi) * speed * 0.94;
        vz = Math.sin(rayPhi) * Math.sin(rayTheta) * speed * 0.38;
        pSize *= stepInRay === 2 ? 1.15 : 0.76;
        lifeBase = 3.1 + stepInRay * 0.45 + Math.random() * 0.55;
        drag = 0.987;
        if (stepInRay === 0) color = PALETTE[6]; // warm golden inner core
      }

      pool.pos[idx * 3] = cx;
      pool.pos[idx * 3 + 1] = cy;
      pool.pos[idx * 3 + 2] = cz;
      pool.vel[idx * 3] = vx + (Math.random() - 0.5) * 0.25;
      pool.vel[idx * 3 + 1] = vy + (Math.random() - 0.5) * 0.25;
      pool.vel[idx * 3 + 2] = vz;
      const boost = 1.25 + Math.random() * 0.25;
      pool.col[idx * 3] = color.r * boost;
      pool.col[idx * 3 + 1] = color.g * boost;
      pool.col[idx * 3 + 2] = color.b * boost;
      pool.life[idx] = 0.01;
      pool.maxLife[idx] = reducedMotion ? Math.min(2.0, lifeBase) : lifeBase;
      pool.isFormed[idx] = 0;
      pool.size[idx] = pSize;
      pool.alpha[idx] = 1;
      pool.phase[idx] = Math.random() * Math.PI * 2;
      pool.gravity[idx] = grav;
      pool.drag[idx] = drag;
    }
    spawnFlash(cx, cy, cz, c1);
    playFireworkBurst(reducedMotion);
    onBurst?.();
  };

  const launchTextFormation = (
    pts: { x: number; y: number }[],
    color: THREE.Color,
  ) => {
    if (pts.length === 0) return;
    const cap = Math.min(pts.length, Math.floor(pool.count * 0.64));
    for (let i = 0; i < cap; i += 1) {
      const idx = cursorRef.current % pool.count;
      cursorRef.current += 1;
      const p = pts[i];
      // Burst from directly above the Imperial Palace roof so sparkles bloom into glowing sky text
      pool.pos[idx * 3] = p.x * 0.18;
      pool.pos[idx * 3 + 1] = 10.6;
      pool.pos[idx * 3 + 2] = -16.5;
      pool.targetX[idx] = p.x;
      pool.targetY[idx] = p.y;
      pool.targetZ[idx] = -16.5 + (Math.random() - 0.5) * 0.45;
      pool.vel[idx * 3] = 0;
      pool.vel[idx * 3 + 1] = 0;
      pool.vel[idx * 3 + 2] = 0;
      pool.col[idx * 3] = color.r * 1.65;
      pool.col[idx * 3 + 1] = color.g * 1.65;
      pool.col[idx * 3 + 2] = color.b * 1.65;
      pool.life[idx] = 0.01;
      pool.maxLife[idx] = reducedMotion ? 3.8 : 3.75 + Math.random() * 0.55;
      pool.isFormed[idx] = 1;
      pool.size[idx] = baseSize * (0.58 + (i % 5) * 0.035);
      pool.alpha[idx] = 1;
      pool.phase[idx] = Math.random() * Math.PI * 2;
      pool.gravity[idx] = 0.45;
      pool.drag[idx] = 0.985;
    }
    spawnFlash(0, 10.6, -16.5, color);
    playFireworkBurst(false);
    onBurst?.();
  };

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    timelineRef.current = 0;
    phaseRef.current = 0;
    autoTimerRef.current = 0.35;

    const buildSamples = async () => {
      try {
        if (typeof document !== 'undefined' && document.fonts) {
          await Promise.all([
            document.fonts.load('140px "Ma Shan Zheng"', '生日快乐'),
            document.fonts.load('600 108px "Cormorant Garamond"', config.name),
          ]);
        }
      } catch {
        // Proceed with fallback serif font
      }
      if (cancelled) return;
      const textCap = isMobile ? 760 : 1400;
      const widthZh = isPortrait ? 11.4 : 18.8;
      const widthEn = isPortrait ? 11.6 : 18.2;
      zhPointsRef.current = sampleTextPoints(
        isPortrait ? ['生日', '快乐'] : ['生日快乐'],
        isPortrait
          ? '150px "Ma Shan Zheng", "Noto Serif SC", serif'
          : '140px "Ma Shan Zheng", "Noto Serif SC", serif',
        textCap,
        widthZh,
        10.7,
      );
      namePointsRef.current = sampleTextPoints(
        [config.name],
        '600 112px "Cormorant Garamond", serif',
        textCap,
        widthEn,
        10.4,
      );
    };

    void buildSamples();
    return () => {
      cancelled = true;
    };
  }, [active, triggerCount, isMobile, isPortrait]);

  useEffect(() => {
    if (!active) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, [role="dialog"]')) return;
      const now = performance.now();
      if (now - lastTapRef.current < 280) return;
      lastTapRef.current = now;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = 1 - (e.clientY / Math.max(1, window.innerHeight)) * 2;
      const worldX = nx * (isPortrait ? 11.0 : 21.0);
      const worldY = Math.max(5.5, ny * 7.5 + 10.2);
      launchBurst(worldX, worldY, -24 - Math.random() * 10, isMobile ? 95 : 155);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  });

  // Pick a distant high-sky position well-separated from the previous burst
  const pickRandomBurstPos = () => {
    const spanX = isPortrait ? 14.0 : 34.0;
    let bx = (Math.random() - 0.5) * spanX;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      if (Math.abs(bx - lastBurstXRef.current) > spanX * 0.28) break;
      bx = (Math.random() - 0.5) * spanX;
    }
    lastBurstXRef.current = bx;
    const by = 8.4 + Math.random() * 8.2;
    const bz = -24.0 - Math.random() * 12.0;
    return { bx, by, bz };
  };

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;

    // Smooth decay of all 3 environmental firework pointLights
    for (let i = 0; i < 3; i += 1) {
      const slot = flashStatesRef.current[i];
      if (slot.intensity > 0.01) {
        slot.intensity = Math.max(0, slot.intensity * Math.pow(0.42, dt));
      } else {
        slot.intensity = 0;
      }
      const light = flashLightRefs.current[i];
      if (light) {
        light.intensity = slot.intensity;
      }
    }
    if (envFlashState.current.intensity > 0.01) {
      envFlashState.current.intensity = Math.max(0, envFlashState.current.intensity * Math.pow(0.42, dt));
    } else {
      envFlashState.current.intensity = 0;
    }
    if (envDirLightRef.current) {
      envDirLightRef.current.intensity = envFlashState.current.intensity;
    }
    if (envHemiLightRef.current) {
      envHemiLightRef.current.intensity = envFlashState.current.intensity * 0.45;
    }

    if (active) {
      timelineRef.current += dt;
      const tl = timelineRef.current;

      // Celebratory opening fireworks -> cascading sparkles reveal 生日快乐 above the castle ->
      // bridging firework burst -> cascading sparkles reveal Feng Meng above the castle
      if (phaseRef.current === 0 && tl > 0.35) {
        phaseRef.current = 1;
        launchBurst(-10.5, 11.8, -26.0, isMobile ? 115 : 175, 'chrysanthemum');
        launchBurst(10.8, 12.4, -28.0, isMobile ? 115 : 175, 'willow');
        launchBurst(0.2, 13.8, -24.0, isMobile ? 105 : 165, 'peony');
      } else if (phaseRef.current === 1 && tl > 1.45) {
        phaseRef.current = 2;
        launchBurst(-6.2, 13.2, -23.0, isMobile ? 105 : 155, 'double');
        launchBurst(6.4, 13.0, -23.5, isMobile ? 105 : 155, 'chrysanthemum');
      } else if (phaseRef.current === 2 && tl > 2.65) {
        phaseRef.current = 3;
        launchTextFormation(zhPointsRef.current, new THREE.Color('#FFD478'));
      } else if (phaseRef.current === 3 && tl > 6.15) {
        phaseRef.current = 4;
        launchBurst(0.0, 12.2, -22.5, isMobile ? 120 : 185, 'willow');
      } else if (phaseRef.current === 4 && tl > 7.05) {
        phaseRef.current = 5;
        launchTextFormation(namePointsRef.current, new THREE.Color('#FFA2B2'));
      } else if (phaseRef.current === 5 && tl > 10.6) {
        phaseRef.current = 6;
      }

      // Ongoing randomized festival fireworks across varied sky positions (even while letter is open)
      if (phaseRef.current >= 6 && !reducedMotion) {
        autoTimerRef.current -= dt;
        if (autoTimerRef.current <= 0) {
          autoTimerRef.current = 2.65 + Math.random() * 2.25;
          const { bx, by, bz } = pickRandomBurstPos();
          launchBurst(bx, by, bz, isMobile ? 105 : 165);
          // Occasional joyful paired burst on the opposite side of the sky
          if (Math.random() < 0.28) {
            const p2 = pickRandomBurstPos();
            launchBurst(p2.bx, p2.by, p2.bz, isMobile ? 85 : 130);
          }
        }
      }
    }

    const cam = state.camera as THREE.PerspectiveCamera;
    const hPx = state.gl.domElement.height;
    const fovRad = THREE.MathUtils.degToRad(cam.fov || 45);
    mat.uniforms.uProjScale.value = hPx / (2 * Math.tan(fovRad * 0.5));

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const colAttr = geo.attributes.color as THREE.BufferAttribute;
    const sizeAttr = geo.attributes.aSize as THREE.BufferAttribute;
    const alphaAttr = geo.attributes.aAlpha as THREE.BufferAttribute;

    for (let i = 0; i < pool.count; i += 1) {
      if (pool.life[i] <= 0) continue;
      pool.life[i] += dt;
      const life = pool.life[i];
      if (life >= pool.maxLife[i]) {
        pool.life[i] = 0;
        pool.pos[i * 3 + 1] = -999;
        pool.alpha[i] = 0;
        pool.size[i] = 0;
        continue;
      }

      const norm = life / pool.maxLife[i];
      if (pool.isFormed[i] === 1) {
        if (norm < 0.72) {
          pool.pos[i * 3] = THREE.MathUtils.damp(pool.pos[i * 3], pool.targetX[i], 4.2, dt);
          pool.pos[i * 3 + 1] = THREE.MathUtils.damp(pool.pos[i * 3 + 1], pool.targetY[i], 4.2, dt);
          pool.pos[i * 3 + 2] = THREE.MathUtils.damp(pool.pos[i * 3 + 2], pool.targetZ[i], 4.2, dt);
        } else {
          const sink = (norm - 0.72) / 0.28;
          pool.pos[i * 3 + 1] -= (0.3 + sink * 0.55) * dt;
        }
        const settle = THREE.MathUtils.smoothstep(norm, 0.14, 0.3);
        const fadeText = norm > 0.74 ? Math.max(0, 1 - (norm - 0.74) / 0.26) : 1;
        const twinkle = 0.82 + 0.18 * Math.sin(t * 9.0 + pool.phase[i] * 5.0);
        pool.alpha[i] = (0.25 + 0.75 * settle) * fadeText * twinkle;
      } else {
        const grav = pool.gravity[i];
        pool.vel[i * 3 + 1] -= grav * dt;
        const drag = pool.drag[i];
        const dragF = Math.pow(drag, dt * 60);
        pool.vel[i * 3] *= dragF;
        pool.vel[i * 3 + 1] *= dragF;
        pool.vel[i * 3 + 2] *= dragF;
        pool.pos[i * 3] += pool.vel[i * 3] * dt;
        pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
        pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

        const popIn = THREE.MathUtils.smoothstep(norm, 0.0, 0.05);
        const fade = norm > 0.42 ? Math.max(0, 1 - (norm - 0.42) / 0.58) : 1;
        const isWillow = pool.maxLife[i] > 2.85;
        const twinkle =
          isWillow || norm > 0.38
            ? 0.6 + 0.4 * Math.sin(t * 17.0 + pool.phase[i] * 7.0 + norm * 12.0)
            : 0.9 + 0.1 * Math.sin(t * 21.0 + pool.phase[i] * 9.0);
        pool.alpha[i] = popIn * fade * fade * Math.max(0.25, twinkle);
      }
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <>
      {[0, 1, 2].map((slotIdx) => (
        <pointLight
          key={slotIdx}
          ref={(el) => {
            flashLightRefs.current[slotIdx] = el;
          }}
          position={[0, 8.0, -5.5]}
          intensity={0}
          distance={120}
          decay={0.55}
        />
      ))}
      <directionalLight
        ref={envDirLightRef}
        position={[0, 14, -12]}
        intensity={0}
        color="#FF0A1E"
      />
      <hemisphereLight
        ref={envHemiLightRef}
        args={['#FF0A1E', '#660410', 0]}
      />
      <points geometry={geo} material={mat} frustumCulled={false} />
    </>
  );
}
