import { useCallback, useEffect, useRef, useState } from 'react';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { playNoodleLift, playChime } from '@/audio/sfx';
import { IconArrowRight } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function Noodles() {
  const lang = useAppStore((s) => s.lang);
  const progress = useAppStore((s) => s.noodleProgress);
  const complete = useAppStore((s) => s.noodleComplete);
  const setNoodleProgress = useAppStore((s) => s.setNoodleProgress);
  const goToScene = useAppStore((s) => s.goToScene);
  const announce = useAppStore((s) => s.announce);
  const copy = STRINGS[lang].noodles;

  const [holding, setHolding] = useState(false);
  const timerRef = useRef(0);
  const lastRef = useRef(0);
  const soundedRef = useRef(false);

  const stopHold = useCallback(() => {
    setHolding(false);
    window.clearInterval(timerRef.current);
    timerRef.current = 0;
  }, []);

  const startHold = useCallback(() => {
    if (complete || timerRef.current !== 0) return;
    setHolding(true);
    if (!soundedRef.current) {
      soundedRef.current = true;
      playNoodleLift();
    }
    lastRef.current = performance.now();

    timerRef.current = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.016, (now - lastRef.current) / 1000));
      lastRef.current = now;
      const cur = useAppStore.getState().noodleProgress;
      const next = Math.min(1, cur + dt * 0.62);
      setNoodleProgress(next);
      if (next >= 1) {
        playChime(1.12);
        announce(copy.complete);
        stopHold();
      }
    }, 40);
  }, [complete, setNoodleProgress, announce, copy.complete, stopHold]);

  useEffect(() => {
    return () => {
      window.clearInterval(timerRef.current);
    };
  }, []);

  const pct = Math.round(progress * 100);

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <p className="scene-subtitle">{copy.title}</p>
        <JourneyTrail scene="noodles" lang={lang} />
      </header>

      <footer className="scene-footer interactive">
        <div className="lacquer-bar" style={{ width: '100%' }}>
          {complete && (
            <p style={{ margin: '0 0 10px', fontSize: '1rem', lineHeight: 1.5, color: 'var(--ivory)' }}>
              {copy.complete}
            </p>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', marginBottom: '12px' }}>
            <div
              className="meter-track"
              role="progressbar"
              aria-label={copy.progressSr}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              style={{ margin: 0 }}
            >
              <div className="meter-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="progress-text" style={{ minWidth: '38px', fontSize: '0.86rem' }}>
              {pct}%
            </span>
          </div>

          {!complete ? (
            <button
              type="button"
              className={`btn-primary btn-hold ${holding ? 'holding' : ''}`}
              style={{ touchAction: 'none', userSelect: 'none' }}
              onPointerDown={(e) => {
                e.preventDefault();
                startHold();
              }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  startHold();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  stopHold();
                }
              }}
              data-testid="lift-noodle-btn"
            >
              {holding ? copy.holding : copy.holdPrompt}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => goToScene('fortune')}
              data-testid="noodles-continue-btn"
            >
              <span>{copy.cta}</span>
              <IconArrowRight />
            </button>
          )}
        </div>
      </footer>
    </main>
  );
}
