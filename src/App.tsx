import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { STRINGS, WISHES, type WishId } from '@/strings';
import { useAppStore } from '@/store';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useViewport } from '@/hooks/useViewport';
import { isWebGlAvailable } from '@/three/glCaps';
import { Stage } from '@/three/Stage';
import { audioEngine } from '@/audio/engine';
import { musicPlayer } from '@/audio/music';
import { playCandlePuff, playChime, playEnvelopeOpen } from '@/audio/sfx';
import { Controls } from '@/ui/Controls';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { Fallback2D } from '@/ui/Fallback2D';
import { Loading } from '@/scenes/Loading';
import { Countdown } from '@/scenes/Countdown';
import { Envelope } from '@/scenes/Envelope';
import { Scroll } from '@/scenes/Scroll';
import { LanternNight } from '@/scenes/LanternNight';

const Noodles = lazy(() =>
  import('@/scenes/Noodles').then((m) => ({ default: m.Noodles })),
);
const Fortune = lazy(() =>
  import('@/scenes/Fortune').then((m) => ({ default: m.Fortune })),
);
const CakeScene = lazy(() =>
  import('@/scenes/CakeScene').then((m) => ({ default: m.CakeScene })),
);
const Finale = lazy(() =>
  import('@/scenes/Finale').then((m) => ({ default: m.Finale })),
);

function AppInner() {
  const scene = useAppStore((s) => s.scene);
  const lang = useAppStore((s) => s.lang);
  const announcement = useAppStore((s) => s.announcement);
  const envelopeOpened = useAppStore((s) => s.envelopeOpened);
  const openedWishIds = useAppStore((s) => s.openedWishIds);
  const activeWishId = useAppStore((s) => s.activeWishId);
  const skyShimmerActive = useAppStore((s) => s.skyShimmerActive);
  const noodleProgress = useAppStore((s) => s.noodleProgress);
  const fortuneShaking = useAppStore((s) => s.fortuneShaking);
  const currentFortuneId = useAppStore((s) => s.currentFortuneId);
  const candlesLit = useAppStore((s) => s.candlesLit);
  const blowIntensity = useAppStore((s) => s.blowIntensity);
  const cakeAllOut = useAppStore((s) => s.cakeAllOut);
  const fireworkTrigger = useAppStore((s) => s.fireworkTrigger);

  const finishLoading = useAppStore((s) => s.finishLoading);
  const setEnvelopeOpened = useAppStore((s) => s.setEnvelopeOpened);
  const setTransitionLocked = useAppStore((s) => s.setTransitionLocked);
  const goToScene = useAppStore((s) => s.goToScene);
  const openWish = useAppStore((s) => s.openWish);
  const requestFortuneTap = useAppStore((s) => s.requestFortuneTap);
  const extinguishCandle = useAppStore((s) => s.extinguishCandle);
  const makeWish = useAppStore((s) => s.makeWish);
  const incrementFireworkBurst = useAppStore((s) => s.incrementFireworkBurst);
  const announce = useAppStore((s) => s.announce);

  const reducedMotion = useReducedMotion();
  const viewport = useViewport();
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGlAvailable());
  const [firstFrameReady, setFirstFrameReady] = useState<boolean>(
    () => !isWebGlAvailable(),
  );
  const [fontsReady, setFontsReady] = useState(false);
  const [loadingDone, setLoadingDone] = useState(false);
  const envTimerRef = useRef(0);

  useEffect(() => {
    document.documentElement.lang = STRINGS[lang].htmlLang;
    document.title = STRINGS[lang].pageTitle;
  }, [lang]);

  useEffect(() => {
    let active = true;
    const loadFonts = async () => {
      try {
        if (typeof document !== 'undefined' && 'fonts' in document) {
          await Promise.race([
            Promise.all([
              document.fonts.load('400 48px "Ma Shan Zheng"', '寿福生日快乐'),
              document.fonts.load('400 20px "Cormorant Garamond"', 'Feng Meng'),
            ]),
            new Promise<void>((res) => window.setTimeout(res, 4500)),
          ]);
        }
      } catch {
        // Proceed gracefully if font API is restricted
      }
      if (active) setFontsReady(true);
    };
    void loadFonts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (scene !== 'loading') return undefined;
    const maxTimer = window.setTimeout(() => {
      setLoadingDone(true);
      finishLoading();
    }, 8000);

    let doneTimer = 0;
    if (fontsReady && firstFrameReady) {
      doneTimer = window.setTimeout(() => {
        setLoadingDone(true);
        finishLoading();
      }, 450);
    }

    return () => {
      window.clearTimeout(maxTimer);
      window.clearTimeout(doneTimer);
    };
  }, [scene, fontsReady, firstFrameReady, finishLoading]);

  useEffect(() => {
    return () => {
      window.clearTimeout(envTimerRef.current);
      musicPlayer.stop();
    };
  }, []);

  const handleFirstFrame = useCallback(() => {
    setFirstFrameReady(true);
  }, []);

  const handleContextLost = useCallback(() => {
    setWebglOk(false);
    setFirstFrameReady(true);
  }, []);

  const handleEnvelope3DClick = useCallback(() => {
    const state = useAppStore.getState();
    if (state.scene !== 'envelope' || state.envelopeOpened) return;
    audioEngine.unlock();
    playEnvelopeOpen();
    musicPlayer.start();
    setEnvelopeOpened(true);
    setTransitionLocked(true);
    envTimerRef.current = window.setTimeout(() => {
      setTransitionLocked(false);
      goToScene('scroll');
    }, 1050);
  }, [setEnvelopeOpened, setTransitionLocked, goToScene]);

  const handleLantern3DClick = useCallback(
    (id: WishId) => {
      const idx = WISHES.findIndex((w) => w.id === id);
      playChime(0.88 + Math.max(0, idx) * 0.06);
      openWish(id);
      const wish = WISHES[idx];
      if (wish) {
        const curLang = useAppStore.getState().lang;
        announce(`${wish.titleZh}: ${curLang === 'zh' ? wish.zh : wish.en}`);
      }
    },
    [openWish, announce],
  );

  const handleCandle3DClick = useCallback(
    (index: number) => {
      const state = useAppStore.getState();
      if (!state.candlesLit[index]) return;
      if (!state.wishMade) makeWish();
      const allOut = extinguishCandle(index);
      playCandlePuff();
      if (allOut) {
        playChime(1.0);
        announce(STRINGS[state.lang].cake.allOut);
      }
    },
    [makeWish, extinguishCandle, announce],
  );

  return (
    <div className="app-shell" data-scene={scene}>
      {webglOk ? (
        <Stage
          scene={scene}
          width={viewport.width}
          height={viewport.height}
          safeTop={viewport.safeTop}
          safeBottom={viewport.safeBottom}
          safeLeft={viewport.safeLeft}
          safeRight={viewport.safeRight}
          isMobile={viewport.isMobile}
          isPortrait={viewport.isPortrait}
          reducedMotion={reducedMotion}
          envelopeOpened={envelopeOpened}
          openedWishIds={openedWishIds}
          activeWishId={activeWishId}
          skyShimmerActive={skyShimmerActive}
          noodleProgress={noodleProgress}
          fortuneShaking={fortuneShaking}
          fortuneDrawn={currentFortuneId !== null}
          candlesLit={candlesLit}
          blowIntensity={blowIntensity}
          cakeAllOut={cakeAllOut}
          fireworkTrigger={fireworkTrigger}
          onFirstFrame={handleFirstFrame}
          onContextLost={handleContextLost}
          onEnvelopeClick={handleEnvelope3DClick}
          onLanternClick={handleLantern3DClick}
          onFortuneClick={requestFortuneTap}
          onCandleClick={handleCandle3DClick}
          onFireworkBurst={incrementFireworkBurst}
        />
      ) : (
        <Fallback2D />
      )}

      <Controls />

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {scene === 'loading' && <Loading ready={loadingDone} />}
      {scene === 'countdown' && <Countdown />}
      {scene === 'envelope' && <Envelope />}
      {scene === 'scroll' && <Scroll />}
      {scene === 'lanterns' && <LanternNight />}

      <Suspense fallback={null}>
        {scene === 'noodles' && <Noodles />}
        {scene === 'fortune' && <Fortune />}
        {scene === 'cake' && <CakeScene />}
        {scene === 'finale' && <Finale />}
      </Suspense>
    </div>
  );
}

export default function App() {
  const lang = useAppStore((s) => s.lang);
  const replay = useAppStore((s) => s.replay);

  return (
    <ErrorBoundary lang={lang} onRestart={replay}>
      <AppInner />
    </ErrorBoundary>
  );
}
