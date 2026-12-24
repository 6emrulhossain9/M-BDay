import { useEffect, useRef } from 'react';
import { getDisplayName } from '@/config';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { audioEngine } from '@/audio/engine';
import { musicPlayer } from '@/audio/music';
import { playEnvelopeOpen } from '@/audio/sfx';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function Envelope() {
  const lang = useAppStore((s) => s.lang);
  const envelopeOpened = useAppStore((s) => s.envelopeOpened);
  const setEnvelopeOpened = useAppStore((s) => s.setEnvelopeOpened);
  const setTransitionLocked = useAppStore((s) => s.setTransitionLocked);
  const goToScene = useAppStore((s) => s.goToScene);
  const copy = STRINGS[lang].envelope;
  const timerRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleOpen = () => {
    if (envelopeOpened) return;
    audioEngine.unlock();
    playEnvelopeOpen();
    musicPlayer.start();
    setEnvelopeOpened(true);
    setTransitionLocked(true);

    timerRef.current = window.setTimeout(() => {
      setTransitionLocked(false);
      goToScene('scroll');
    }, 1050);
  };

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <p className="scene-subtitle">
          {copy.forPrefix} {getDisplayName()}
        </p>
        <JourneyTrail scene="envelope" lang={lang} />
      </header>

      <div className="scene-footer interactive">
        <p className="micro-hint">{copy.tapScrollHint}</p>
        <button
          type="button"
          className="btn-primary"
          disabled={envelopeOpened}
          onClick={handleOpen}
          data-testid="open-envelope-btn"
        >
          <span>{envelopeOpened ? copy.opening : copy.tapToOpen}</span>
          {!envelopeOpened && lang === 'en' && (
            <span className="zh-body" style={{ fontSize: '0.92rem', opacity: 0.92 }}>
              / 点击打开
            </span>
          )}
        </button>
      </div>
    </main>
  );
}
