import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isSoftwareGl } from '@/three/glCaps';
import { CameraRig } from '@/three/CameraRig';
import { Sky } from '@/three/Sky';
import { Moon } from '@/three/Moon';
import { Mountains } from '@/three/Mountains';
import { Skyline } from '@/three/Skyline';
import { Bridge } from '@/three/Bridge';
import { River, type FireworkFlashSlot } from '@/three/River';
import { Fireflies } from '@/three/Fireflies';
import { WaterLanterns } from '@/three/WaterLanterns';
import { Blossoms } from '@/three/Blossoms';
import { Petals } from '@/three/Petals';
import { SkyLanterns } from '@/three/SkyLanterns';
import { HeroLanterns } from '@/three/HeroLanterns';
import { Envelope3D } from '@/three/Envelope3D';
import { NoodleBowl } from '@/three/NoodleBowl';
import { FortuneCylinder } from '@/three/FortuneCylinder';
import { Cake } from '@/three/Cake';
import { Fireworks } from '@/three/Fireworks';
import type { SceneId } from '@/store';
import type { WishId } from '@/strings';

const LazyEffects = lazy(() =>
  import('@/three/Effects').then((module) => ({ default: module.Effects })),
);

interface StageProps {
  scene: SceneId;
  width: number;
  height: number;
  safeTop: number;
  safeBottom: number;
  safeLeft: number;
  safeRight: number;
  isMobile: boolean;
  isPortrait: boolean;
  reducedMotion: boolean;
  envelopeOpened: boolean;
  openedWishIds: WishId[];
  activeWishId: WishId | null;
  skyShimmerActive: boolean;
  noodleProgress: number;
  fortuneShaking: boolean;
  fortuneDrawn: boolean;
  candlesLit: boolean[];
  blowIntensity: number;
  cakeAllOut: boolean;
  fireworkTrigger: number;
  onFirstFrame: () => void;
  onContextLost: () => void;
  onEnvelopeClick: () => void;
  onLanternClick: (id: WishId) => void;
  onFortuneClick: () => void;
  onCandleClick: (index: number) => void;
  onFireworkBurst: () => void;
}

function StudioEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const target = pmrem.fromScene(env, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.44;
    env.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  return null;
}

function FirstFrameSignal({ onFirstFrame }: { onFirstFrame: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => onFirstFrame());
    return () => cancelAnimationFrame(id);
  }, [onFirstFrame]);
  return null;
}

function FlashSlotDecay({ slotsRef }: { slotsRef: MutableRefObject<FireworkFlashSlot[]> }) {
  useFrame((_state, delta) => {
    const dt = Math.min(0.1, delta);
    const slots = slotsRef.current;
    for (let i = 0; i < slots.length; i += 1) {
      if (slots[i].intensity > 0) {
        slots[i].intensity = slots[i].intensity > 0.006 ? slots[i].intensity * Math.pow(0.42, dt) : 0;
      }
    }
  });
  return null;
}

function AdaptiveDprMonitor({
  onLowFps,
  onHighFps,
}: {
  onLowFps: () => void;
  onHighFps: () => void;
}) {
  const sample = useRef({
    elapsed: 0,
    frames: 0,
    lowSamples: 0,
    highSamples: 0,
    degraded: false,
  });

  useFrame((_state, delta) => {
    const current = sample.current;
    current.elapsed += Math.min(0.25, Math.max(0, delta));
    current.frames += 1;
    if (current.elapsed < 2.5) return;

    const fps = current.frames / current.elapsed;
    current.elapsed = 0;
    current.frames = 0;

    if (fps < 36) {
      current.lowSamples += 1;
      current.highSamples = 0;
      if (current.lowSamples >= 2 && !current.degraded) {
        current.degraded = true;
        onLowFps();
      }
    } else if (fps > 52) {
      current.highSamples += 1;
      current.lowSamples = 0;
      if (current.highSamples >= 3 && current.degraded) {
        current.degraded = false;
        onHighFps();
      }
    } else {
      current.lowSamples = 0;
      current.highSamples = 0;
    }
  });

  return null;
}

function SoftwareGlPacer({ active }: { active: boolean }) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    if (!active) return undefined;
    let alive = true;
    let timerId = 0;

    const scheduleNext = () => {
      if (!alive) return;
      const rawGl = gl.getContext() as WebGL2RenderingContext | WebGLRenderingContext | null;
      if (rawGl && typeof (rawGl as WebGL2RenderingContext).fenceSync === 'function') {
        const gl2 = rawGl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (!alive) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          const state = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
          if (state === gl2.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl2.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (!alive) return;
              invalidate();
              scheduleNext();
            }, 90);
          }
        };
        timerId = window.setTimeout(poll, 8);
      } else {
        timerId = window.setTimeout(() => {
          if (!alive) return;
          invalidate();
          scheduleNext();
        }, 120);
      }
    };

    invalidate();
    scheduleNext();
    return () => {
      alive = false;
      window.clearTimeout(timerId);
    };
  }, [active, gl, invalidate]);
  return null;
}

export function Stage(props: StageProps) {
  const swGl = useMemo(() => isSoftwareGl(), []);
  const [lowDpr, setLowDpr] = useState(false);
  const flashCursorRef = useRef(0);
  const flashSlotsRef = useRef<FireworkFlashSlot[]>([
    { x: 0, y: 5, z: -5, intensity: 0, r: 1, g: 0.85, b: 0.52 },
    { x: -4, y: 5, z: -5, intensity: 0, r: 1, g: 0.62, b: 0.72 },
    { x: 4, y: 5, z: -5, intensity: 0, r: 0.38, g: 0.9, b: 0.72 },
  ]);

  const handleFireworkFlash = useCallback((x: number, y: number, z: number, color: THREE.Color) => {
    const idx = flashCursorRef.current % 3;
    flashCursorRef.current += 1;
    const f = flashSlotsRef.current[idx];
    f.x = x;
    f.y = y;
    f.z = z;
    f.intensity = 1.0;
    f.r = color.r;
    f.g = color.g;
    f.b = color.b;
  }, []);

  // Keep post-processing stable (never mount/unmount mid-session, preventing brightness snaps & stutter)
  const maxDpr = swGl ? 1 : props.isMobile ? 1.25 : 1.5;
  const dpr = lowDpr ? 1 : maxDpr;
  const enableEffects = !swGl && !props.reducedMotion;

  // Consistent luminous moonlit environment across every scene (no artificial darkening)
  const darkness = 0;

  return (
    <div className="canvas-host" data-testid="three-stage">
      <Canvas
        frameloop={swGl ? 'demand' : 'always'}
        dpr={dpr}
        camera={{ fov: 45, near: 0.1, far: 160, position: [0, 1.8, 12] }}
        gl={{
          antialias: !swGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            props.onContextLost();
          });
        }}
      >
        <color attach="background" args={['#070b16']} />
        <fog attach="fog" args={['#12192a', 28, 88]} />

        <StudioEnv />
        <FirstFrameSignal onFirstFrame={props.onFirstFrame} />
        <FlashSlotDecay slotsRef={flashSlotsRef} />
        <SoftwareGlPacer active={swGl} />

        {!swGl && (
          <AdaptiveDprMonitor
            onLowFps={() => setLowDpr(true)}
            onHighFps={() => setLowDpr(false)}
          />
        )}

        <hemisphereLight args={['#EED4E2', '#171526', 0.54]} />
        <directionalLight
          position={[5, 12, -7]}
          intensity={0.84}
          color="#EFE4C8"
        />
        <directionalLight
          position={[-7, 5, 6]}
          intensity={0.26}
          color="#D4A8C4"
        />

        <CameraRig
          scene={props.scene}
          activeWishId={props.activeWishId}
          reducedMotion={props.reducedMotion}
          safeTop={props.safeTop}
          safeBottom={props.safeBottom}
          safeLeft={props.safeLeft}
          safeRight={props.safeRight}
        />

        {/* Persistent layered Lantern Festival world */}
        <Sky
          shimmerActive={props.skyShimmerActive}
          darkness={darkness}
          reducedMotion={props.reducedMotion}
          flashSlotsRef={flashSlotsRef}
        />
        <Moon darkness={darkness} reducedMotion={props.reducedMotion} />
        <Mountains />
        <Skyline reducedMotion={props.reducedMotion} />
        <Bridge />
        <River
          shimmerActive={props.skyShimmerActive}
          darkness={darkness}
          reducedMotion={props.reducedMotion}
          flashSlotsRef={flashSlotsRef}
        />
        <WaterLanterns
          count={props.isMobile ? 14 : 26}
          darkness={darkness}
          reducedMotion={props.reducedMotion}
        />
        <Fireflies
          count={props.isMobile ? 18 : 28}
          darkness={darkness}
          reducedMotion={props.reducedMotion}
        />
        <SkyLanterns
          count={props.isMobile ? 44 : 72}
          finaleMode={props.scene === 'finale'}
          reducedMotion={props.reducedMotion}
        />
        <Blossoms scene={props.scene} />
        <Petals
          count={props.isMobile ? 54 : 86}
          burst={props.envelopeOpened ? 1 : 0}
          reducedMotion={props.reducedMotion}
        />

        {/* Scene-specific heroes */}
        <Envelope3D
          visible={props.scene === 'envelope' || props.scene === 'scroll'}
          opened={props.envelopeOpened || props.scene === 'scroll'}
          readingMode={props.scene === 'scroll'}
          reducedMotion={props.reducedMotion}
          onClick={props.onEnvelopeClick}
        />
        <HeroLanterns
          visible={props.scene === 'lanterns'}
          width={props.width}
          height={props.height}
          openedWishIds={props.openedWishIds}
          activeWishId={props.activeWishId}
          reducedMotion={props.reducedMotion}
          onSelectLantern={props.onLanternClick}
        />
        <NoodleBowl
          visible={props.scene === 'noodles'}
          progress={props.noodleProgress}
          reducedMotion={props.reducedMotion}
        />
        <FortuneCylinder
          visible={props.scene === 'fortune'}
          shaking={props.fortuneShaking}
          hasDrawn={props.fortuneDrawn}
          reducedMotion={props.reducedMotion}
          onShake={props.onFortuneClick}
        />
        <Cake
          visible={props.scene === 'cake'}
          candlesLit={props.candlesLit}
          blowIntensity={props.blowIntensity}
          reducedMotion={props.reducedMotion}
          onTapCandle={props.onCandleClick}
        />
        <Fireworks
          active={props.scene === 'finale'}
          triggerCount={props.fireworkTrigger}
          isPortrait={props.isPortrait}
          isMobile={props.isMobile}
          reducedMotion={props.reducedMotion}
          onBurst={props.onFireworkBurst}
          onFlash={handleFireworkFlash}
        />

        {enableEffects && (
          <Suspense fallback={null}>
            <LazyEffects
              enabled={enableEffects}
              intensity={props.scene === 'finale' ? 0.96 : 0.65}
            />
          </Suspense>
        )}
      </Canvas>
    </div>
  );
}
