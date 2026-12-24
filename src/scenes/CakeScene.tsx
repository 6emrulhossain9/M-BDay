import { useCallback, useEffect, useRef } from 'react';
import { STRINGS } from '@/strings';
import { TOTAL_CANDLES, useAppStore } from '@/store';
import { useBlowDetector } from '@/hooks/useBlowDetector';
import { playCandlePuff, playChime } from '@/audio/sfx';
import { IconFlame, IconMic } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function CakeScene() {
  const lang = useAppStore((s) => s.lang);
  const wishMade = useAppStore((s) => s.wishMade);
  const candlesLit = useAppStore((s) => s.candlesLit);
  const cakeAllOut = useAppStore((s) => s.cakeAllOut);
  const makeWish = useAppStore((s) => s.makeWish);
  const extinguishNextCandle = useAppStore((s) => s.extinguishNextCandle);
  const extinguishCandle = useAppStore((s) => s.extinguishCandle);
  const setBlowIntensity = useAppStore((s) => s.setBlowIntensity);
  const goToScene = useAppStore((s) => s.goToScene);
  const announce = useAppStore((s) => s.announce);
  const copy = STRINGS[lang].cake;

  const advanceTimerRef = useRef<number>(0);

  const handleBlowOne = useCallback(() => {
    const allOut = extinguishNextCandle();
    playCandlePuff();
    if (allOut) {
      playChime(1.0);
      announce(copy.allOut);
    }
    return allOut;
  }, [extinguishNextCandle, announce, copy.allOut]);

  const handleTapSpecific = (index: number) => {
    if (!candlesLit[index]) return;
    if (!wishMade) makeWish();
    const allOut = extinguishCandle(index);
    playCandlePuff();
    if (allOut) {
      playChime(1.0);
      announce(copy.allOut);
    }
  };

  const mic = useBlowDetector(
    handleBlowOne,
    setBlowIntensity,
    wishMade && !cakeAllOut,
  );

  // Let curling smoke wisps and rising golden wish embers breathe before the fireworks open
  useEffect(() => {
    if (!cakeAllOut) return undefined;
    mic.stop();
    advanceTimerRef.current = window.setTimeout(() => {
      goToScene('finale');
    }, 1350);
    return () => window.clearTimeout(advanceTimerRef.current);
  }, [cakeAllOut, goToScene, mic.stop]);

  const litCount = candlesLit.filter(Boolean).length;

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <p className="scene-subtitle">
          {cakeAllOut ? copy.allOut : `${litCount} / ${TOTAL_CANDLES} ${copy.candlesLeft}`}
        </p>
        <JourneyTrail scene="cake" lang={lang} />
      </header>

      <footer className="scene-footer interactive">
        <div className="lacquer-bar" style={{ width: '100%' }}>
          {!wishMade ? (
            <>

              <button
                type="button"
                className="btn-primary"
                onClick={makeWish}
                data-testid="make-wish-btn"
              >
                <span>{copy.makeWish}</span>
                {lang === 'en' && (
                  <span className="zh-body" style={{ fontSize: '0.92rem', opacity: 0.92 }}>
                    / 许个愿
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              {mic.active && (
                <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'rgba(246, 234, 212, 0.9)' }}>
                  {mic.phase === 'calibrating' ? copy.calibrating : copy.blowNow}
                </p>
              )}

              {mic.active && (
                <div
                  className="meter-track"
                  role="meter"
                  aria-label={copy.breathMeter}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(mic.breathLevel * 100)}
                  style={{ marginBottom: '12px' }}
                >
                  <div
                    className="meter-fill"
                    style={{ width: `${Math.min(100, Math.round(mic.breathLevel * 100))}%` }}
                  />
                </div>
              )}

              {mic.errorKey && (
                <p
                  role="status"
                  style={{
                    margin: '0 0 10px',
                    fontSize: '0.88rem',
                    color: '#F6C2C9',
                  }}
                >
                  {copy.errors[mic.errorKey]}
                </p>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                {!mic.active ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={cakeAllOut || mic.phase === 'requesting'}
                    onClick={() => void mic.start()}
                    data-testid="use-mic-btn"
                  >
                    <IconMic />
                    <span>{copy.useMic}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={mic.stop}
                  >
                    {copy.cancelMic}
                  </button>
                )}

                <button
                  type="button"
                  className="btn-primary"
                  disabled={cakeAllOut}
                  onClick={handleBlowOne}
                  data-testid="tap-blow-btn"
                >
                  <span>{copy.tapToBlow}</span>
                </button>
              </div>

              <div className="candle-row" role="group" aria-label={copy.candlesLeft}>
                {candlesLit.map((lit, i) => (
                  <button
                    key={i}
                    type="button"
                    className="candle-chip"
                    disabled={!lit}
                    aria-label={`${copy.tapCandleSr} ${i + 1}`}
                    onClick={() => handleTapSpecific(i)}
                  >
                    <IconFlame lit={lit} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </footer>
    </main>
  );
}
