import { useEffect, useState } from 'react';

export interface ViewportSize {
  width: number;
  height: number;
  isPortrait: boolean;
  isMobile: boolean;
  aspect: number;
  safeTop: number;
  safeBottom: number;
  safeLeft: number;
  safeRight: number;
}

function readSafeAreaInsets() {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { safeTop: 0, safeBottom: 0, safeLeft: 0, safeRight: 0 };
  }

  const styles = window.getComputedStyle(document.documentElement);
  const read = (property: string) =>
    Math.max(0, Number.parseFloat(styles.getPropertyValue(property)) || 0);

  return {
    safeTop: read('--safe-top'),
    safeBottom: read('--safe-bottom'),
    safeLeft: read('--safe-left'),
    safeRight: read('--safe-right'),
  };
}

function readViewport(): ViewportSize {
  if (typeof window === 'undefined') {
    return {
      width: 390,
      height: 844,
      isPortrait: true,
      isMobile: true,
      aspect: 390 / 844,
      safeTop: 0,
      safeBottom: 0,
      safeLeft: 0,
      safeRight: 0,
    };
  }
  const width = Math.max(1, document.documentElement.clientWidth || window.innerWidth);
  const height = Math.max(1, document.documentElement.clientHeight || window.innerHeight);
  return {
    width,
    height,
    isPortrait: height >= width,
    isMobile: Math.min(width, height) < 640 || width < 768,
    aspect: width / Math.max(1, height),
    ...readSafeAreaInsets(),
  };
}

export function useViewport(): ViewportSize {
  const [size, setSize] = useState<ViewportSize>(readViewport);

  useEffect(() => {
    let rafId = 0;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const next = readViewport();
        setSize((current) =>
          current.width === next.width &&
          current.height === next.height &&
          current.safeTop === next.safeTop &&
          current.safeBottom === next.safeBottom &&
          current.safeLeft === next.safeLeft &&
          current.safeRight === next.safeRight
            ? current
            : next,
        );
      });
    };
    const visualViewport = window.visualViewport;
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    visualViewport?.addEventListener('resize', handleResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  return size;
}
