export interface ViewportMetrics {
  width: number;
  height: number;
  safeTop?: number;
  safeBottom?: number;
  safeLeft?: number;
  safeRight?: number;
}

export interface LanternWorldPos {
  index: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  screenX: number;
  screenY: number;
  tapSizePx: number;
}

export interface LanternCameraSpec {
  fovDeg: number;
  cameraZ: number;
  lookY: number;
  targetZ: number;
}

export const LANTERN_CAMERA: LanternCameraSpec = {
  fovDeg: 45,
  cameraZ: 12,
  lookY: 1.4,
  targetZ: 2.0,
};

/**
 * Deterministic 8-lantern positions calculated inside the visible camera
 * frustum and safe HUD margins so every lantern stays on-screen, non-overlapping,
 * and at least 48px wide across 320x568, 360x640, 390x844, 844x390, and 1440x900.
 */
export function computeLanternLayout(
  viewport: ViewportMetrics,
  cam: LanternCameraSpec = LANTERN_CAMERA,
): LanternWorldPos[] {
  const width = Math.max(280, viewport.width);
  const height = Math.max(280, viewport.height);
  const isPortrait = height > width;
  const isShortLandscape = !isPortrait && height < 460;

  const safeTop = viewport.safeTop ?? 0;
  const safeBottom = viewport.safeBottom ?? 0;
  const safeLeft = viewport.safeLeft ?? 0;
  const safeRight = viewport.safeRight ?? 0;

  // Reserve space for header bar at top and hint/progress/continue bar at bottom
  const topReserve = Math.max(safeTop + 76, height * (isPortrait ? 0.14 : 0.18));
  const bottomReserve = Math.max(
    safeBottom + (isShortLandscape ? 78 : 112),
    height * (isPortrait ? 0.19 : 0.22),
  );
  const sideReserve = Math.max(
    safeLeft,
    safeRight,
    isPortrait ? 34 : Math.min(96, width * 0.08),
  );

  const usableLeft = sideReserve;
  const usableRight = width - sideReserve;
  const usableTop = topReserve;
  const usableBottom = height - bottomReserve;
  const usableW = Math.max(200, usableRight - usableLeft);
  const usableH = Math.max(160, usableBottom - usableTop);

  // Use a 2x4 grid in portrait and a 4x2 grid in landscape with gentle organic stagger
  const cols = isPortrait ? 2 : 4;
  const rows = isPortrait ? 4 : 2;
  const cellW = usableW / cols;
  const cellH = usableH / rows;

  const tapSizePx = Math.max(
    48,
    Math.min(82, Math.min(cellW * 0.68, cellH * 0.68)),
  );

  const halfFovRad = (cam.fovDeg * Math.PI) / 360;
  const distBase = Math.max(4, cam.cameraZ - cam.targetZ);
  const frustumHBase = 2 * distBase * Math.tan(halfFovRad);
  const aspect = width / height;
  const frustumWBase = frustumHBase * aspect;

  // Slightly push outer lanterns for gentle depth without clipping
  const result: LanternWorldPos[] = [];
  for (let i = 0; i < 8; i += 1) {
    const row = Math.floor(i / cols);
    const col = i % cols;

    // Gentle staggered sway offsets kept small so neighbors never overlap
    const staggerX = isPortrait
      ? (row % 2 === 0 ? -0.06 : 0.06) * cellW
      : (col % 2 === 0 ? -0.02 : 0.02) * cellW;
    const staggerY = isPortrait
      ? (col === 0 ? -0.04 : 0.04) * cellH
      : (col % 2 === 0 ? -0.08 : 0.08) * cellH;

    const rawX = usableLeft + (col + 0.5) * cellW + staggerX;
    const rawY = usableTop + (row + 0.5) * cellH + staggerY;

    const halfTap = tapSizePx * 0.52;
    const screenX = Math.max(
      usableLeft + halfTap * 0.5,
      Math.min(usableRight - halfTap * 0.5, rawX),
    );
    const screenY = Math.max(
      usableTop + halfTap * 0.5,
      Math.min(usableBottom - halfTap * 0.5, rawY),
    );

    const ndcX = (screenX / width) * 2 - 1;
    const ndcY = 1 - (screenY / height) * 2;

    const zOffset = (i % 3 - 1) * 0.35;
    const z = cam.targetZ + zOffset;
    const dist = Math.max(4, cam.cameraZ - z);
    const scaleFactor = dist / distBase;

    const worldX = ndcX * (frustumWBase * 0.5) * scaleFactor;
    const worldY = cam.lookY + ndcY * (frustumHBase * 0.5) * scaleFactor;
    const scale = isPortrait
      ? Math.max(0.54, Math.min(0.86, Math.min(frustumWBase * 0.145, frustumHBase * 0.082)))
      : Math.max(0.68, Math.min(1.05, Math.min(frustumWBase * 0.072, frustumHBase * 0.115)));

    result.push({
      index: i,
      x: worldX,
      y: worldY,
      z,
      scale,
      screenX,
      screenY,
      tapSizePx,
    });
  }

  return result;
}
