import { useCallback, useEffect, useRef, useState } from 'react';
import { FORTUNES, STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { playChime, playStickRattle } from '@/audio/sfx';
import { Modal } from '@/ui/Modal';
import { SealStamp } from '@/ui/Ornaments';
import { IconArrowRight } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function Fortune() {
  const lang = useAppStore((s) => s.lang);
  const fortuneShaking = useAppStore((s) => s.fortuneShaking);
  const fortuneTapNonce = useAppStore((s) => s.fortuneTapNonce);
  const currentFortuneId = useAppStore((s) => s.currentFortuneId);
  const seenCount = useAppStore((s) => s.fortuneDeck.seenCount);
  const startFortuneShake = useAppStore((s) => s.startFortuneShake);
  const completeFortuneDraw = useAppStore((s) => s.completeFortuneDraw);
  const goToScene = useAppStore((s) => s.goToScene);
  const announce = useAppStore((s) => s.announce);
  const copy = STRINGS[lang].fortune;

  const [cardOpen, setCardOpen] = useState(false);
  const timerRef = useRef<number>(0);
  const lastNonceRef = useRef<number>(fortuneTapNonce);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const currentFortune =
    currentFortuneId !== null ? FORTUNES[currentFortuneId] ?? null : null;

  const handleDraw = useCallback(() => {
    if (useAppStore.getState().fortuneShaking) return;
    setCardOpen(false);
    playStickRattle();
    startFortuneShake();
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const drawnIdx = completeFortuneDraw();
      const item = FORTUNES[drawnIdx];
      playChime(1.06);
      setCardOpen(true);
      if (item) {
        const curLang = useAppStore.getState().lang;
        announce(`${item.titleZh}: ${curLang === 'zh' ? item.zh : item.en}`);
      }
    }, 840);
  }, [startFortuneShake, completeFortuneDraw, announce]);

  // Allow tapping the 3D bamboo cylinder directly to draw a fortune
  useEffect(() => {
    if (fortuneTapNonce !== lastNonceRef.current) {
      lastNonceRef.current = fortuneTapNonce;
      handleDraw();
    }
  }, [fortuneTapNonce, handleDraw]);

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <p className="scene-subtitle">{copy.title}</p>
        <JourneyTrail scene="fortune" lang={lang} />
      </header>

      <footer className="scene-footer interactive">
        <div className="lacquer-bar" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={fortuneShaking}
              onClick={handleDraw}
              data-testid="shake-fortune-btn"
            >
              {fortuneShaking
                ? copy.shaking
                : currentFortuneId !== null
                  ? copy.drawAgain
                  : copy.shakeCta}
            </button>
            {currentFortuneId !== null && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => goToScene('cake')}
                data-testid="fortune-continue-btn"
              >
                <span>{copy.cta}</span>
                <IconArrowRight />
              </button>
            )}
          </div>
          {seenCount > 0 && (
            <p className="progress-text" style={{ margin: '10px 0 0', fontSize: '0.88rem' }}>
              {seenCount} / {FORTUNES.length} {copy.seenLabel}
            </p>
          )}
        </div>
      </footer>

      {cardOpen && currentFortune && (
        <Modal
          titleId="fortune-card-title"
          closeLabel={STRINGS[lang].close}
          onClose={() => setCardOpen(false)}
          className="fortune-slip"
        >
          <div style={{ textAlign: 'center', paddingTop: '6px' }}>
            <span className="fortune-grade-pill">{copy.gradeLabel}</span>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <h2
                id="fortune-card-title"
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display-zh)',
                  fontSize: 'clamp(2.1rem, 8.2vw, 2.8rem)',
                  fontWeight: 400,
                  color: 'var(--crimson)',
                  letterSpacing: '0.14em',
                }}
              >
                {currentFortune.titleZh}
              </h2>
              <SealStamp char="吉" />
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '1.18rem', color: 'var(--ink)', lineHeight: 1.58 }}>
              {lang === 'zh' ? currentFortune.zh : currentFortune.en}
            </p>
            {lang === 'en' && (
              <p className="fortune-sub-echo zh-body">{currentFortune.zh}</p>
            )}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn-paper-secondary" onClick={handleDraw}>
                {copy.drawAgain}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setCardOpen(false);
                  goToScene('cake');
                }}
              >
                <span>{copy.cta}</span>
                <IconArrowRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
