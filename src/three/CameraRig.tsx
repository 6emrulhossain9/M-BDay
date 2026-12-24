import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneId } from '@/store';
import { computeLanternLayout, LANTERN_CAMERA } from '@/logic/layout';
import { WISHES, type WishId } from '@/strings';

interface CameraRigProps {
  scene: SceneId;
  activeWishId: WishId | null;
  reducedMotion: boolean;
  safeTop: number;
  safeBottom: number;
  safeLeft: number;
  safeRight: number;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.4, 0);

export function CameraRig({
  scene,
  activeWishId,
  reducedMotion,
  safeTop,
  safeBottom,
  safeLeft,
  safeRight,
}: CameraRigProps) {
  const { camera, size } = useThree();
  const initialized = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const smoothPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    const onLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(0.08, delta);
    const isPortrait = size.height > size.width;
    const aspect = size.width / Math.max(1, size.height);
    const driftX = reducedMotion
      ? 0
      : Math.sin(state.clock.elapsedTime * 0.25) * 0.16;
    const driftY = reducedMotion
      ? 0
      : Math.cos(state.clock.elapsedTime * 0.2) * 0.08;

    smoothPointerRef.current.x = THREE.MathUtils.damp(
      smoothPointerRef.current.x,
      reducedMotion ? 0 : pointerRef.current.x,
      3.2,
      dt,
    );
    smoothPointerRef.current.y = THREE.MathUtils.damp(
      smoothPointerRef.current.y,
      reducedMotion ? 0 : pointerRef.current.y,
      3.2,
      dt,
    );

    switch (scene) {
      case 'loading':
      case 'countdown':
        _targetPos.set(0, 1.8, isPortrait ? 13.8 : 11.8);
        _targetLook.set(0, 2.2, -10);
        break;
      case 'envelope':
        _targetPos.set(0, 1.15, isPortrait ? 9.6 : 7.6);
        _targetLook.set(0, 0.88, 2.2);
        break;
      case 'scroll':
        _targetPos.set(0, 1.05, isPortrait ? 8.3 : 6.75);
        _targetLook.set(0, 1.02, 2.2);
        break;
      case 'lanterns': {
        if (activeWishId) {
          const idx = WISHES.findIndex((w) => w.id === activeWishId);
          const layout = computeLanternLayout({
            width: size.width,
            height: size.height,
            safeTop,
            safeBottom,
            safeLeft,
            safeRight,
          });
          const pos = layout[Math.max(0, idx)];
          _targetPos.set(pos.x * 0.72, pos.y + 0.1, pos.z + (isPortrait ? 5.8 : 4.8));
          _targetLook.set(pos.x, pos.y, pos.z);
        } else {
          _targetPos.set(0, LANTERN_CAMERA.lookY, LANTERN_CAMERA.cameraZ);
          _targetLook.set(0, LANTERN_CAMERA.lookY, LANTERN_CAMERA.targetZ);
        }
        break;
      }
      case 'noodles':
        _targetPos.set(0, isPortrait ? 3.2 : 2.9, isPortrait ? 8.8 : 6.9);
        _targetLook.set(0, 0.55, 2.2);
        break;
      case 'fortune':
        _targetPos.set(0, isPortrait ? 2.4 : 2.2, isPortrait ? 8.6 : 6.8);
        _targetLook.set(0, 0.85, 2.2);
        break;
      case 'cake':
        _targetPos.set(0, isPortrait ? 4.35 : 4.15, isPortrait ? 12.6 : 9.7);
        _targetLook.set(0, isPortrait ? -0.32 : -0.28, 2.2);
        break;
      case 'finale':
        _targetPos.set(0, isPortrait ? 1.8 : 1.7, isPortrait ? 12.6 : 11.4);
        _targetLook.set(0, isPortrait ? 3.0 : 3.2, -5.5);
        break;
    }

    if (!activeWishId) {
      const dampDrift = scene === 'scroll' ? 0.3 : 1;
      const parallaxStrength =
        scene === 'scroll' ? 0.18 : scene === 'finale' || scene === 'countdown' || scene === 'lanterns' ? 0.65 : 0.38;
      _targetPos.x += driftX * dampDrift + smoothPointerRef.current.x * parallaxStrength;
      _targetPos.y += driftY * dampDrift + smoothPointerRef.current.y * (parallaxStrength * 0.45);
    }

    const fov = scene === 'lanterns' ? LANTERN_CAMERA.fovDeg : aspect < 0.7 ? 48 : 45;
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, fov, 4, dt);
      camera.updateProjectionMatrix();
    }

    if (!initialized.current) {
      initialized.current = true;
      camera.position.copy(_targetPos);
      _currentLook.copy(_targetLook);
      camera.lookAt(_currentLook);
      return;
    }

    const lambda = reducedMotion ? 10 : 2.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _targetLook.x, lambda, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _targetLook.y, lambda, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _targetLook.z, lambda, dt);
    camera.lookAt(_currentLook);
  });

  return null;
}
